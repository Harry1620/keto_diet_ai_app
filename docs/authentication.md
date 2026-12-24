# Authentication

## Interface

Authentication pages use the existing Nourish paper, emerald and Manrope theme. Sign-in, signup, profile and workspace setup use one full-screen paper background with a centered form and faint food photography fading into the outer edge. Smaller screens prioritize the form. Account setup has a progress indicator, compact role selection and a contextual description. Clerk's stable classes are styled only inside the authentication shell, preserving its verification and recovery flows. The shared brand link is rendered directly to avoid nested anchors.

Styling uses Tailwind utilities in the shared shell and form controls. `src/components/features/auth-appearance.ts` supplies Tailwind classes through Clerk's appearance API; no authentication CSS file is needed. The image and its generation prompt are stored in `public/images/`. Browser and visual testing are left to the project owner as requested.

## User types and professional roles

Profiles store `type` as `personal`, `professional`, or `client`. Only Professional profiles have a `role`, currently `dietitian` or `coach`. Professional roles describe the user's work; they do not grant workspace permissions. The separate `workspaceMembers.role` controls those.

Account type is fixed after the first profile save. Returning to onboarding restores the saved profile and displays the type as read-only. The save mutation reads the type from the stored user record and only accepts one during first setup, so a direct request cannot change it. Profile details and professional role can still be updated within the original account type.

Onboarding and client invitation forms use React Hook Form with Zod resolvers, field errors, and submission state. Conditional role and invitation fields unregister when hidden. The server independently validates the same profile and email schemas. Changing an invitation code clears the previous preview and consent.

Google and email/password use Clerk's SignUp and SignIn components. Clerk handles email verification, forgotten passwords, session management, and sign-out. Provider settings control the available sign-in methods.

`/onboarding` saves name, age, gender, language preference, and Personal, Professional, or Client context in Convex. Language is a saved preference; screen translations are not implemented.

Personal users continue to `/personal`. Professionals name their practice at `/professional-setup`, which provisions a Convex workspace owned by that account and redirects to it. Workspaces are Convex records: the app does not use Clerk Organizations, so no Clerk dashboard feature has to be enabled for setup to work. The workspace slug comes from the practice name and gains a numeric suffix when a slug is already taken. Clients enter an invitation code, check the professional name, and consent before connecting. Professional workspaces include a form that generates a single-use, email-bound code with a seven-day expiry. The professional shares the code manually; no email is sent by the app.

`/account` routes returning users by their selected type. Protected layout checks enforce profile completion, `workspaceMembers` membership, and active client relationships. Selecting a type or professional role does not grant access to another workspace or client. Existing wellness dashboards still display sample data.

## Clerk user synchronization

`POST /api/webhooks/clerk` verifies the Svix signature with Clerk's `verifyWebhook`, then forwards the event to `api.webhooks.clerk.applyClerkEvent`. That mutation is public, so it re-checks `CLERK_WEBHOOK_SIGNING_SECRET`, which must therefore be set on the Convex deployment as well as on Vercel. Register the endpoint in the Clerk dashboard and subscribe it to `user.created`, `user.updated`, and `user.deleted`.

Each event is recorded in `webhookEvents` keyed by the `svix-id` delivery header before it is applied, so a Clerk retry of a processed delivery is dropped instead of replayed. `user.created` inserts a `users` record with no profile, which leaves `accounts.current` returning null and the account routed to `/onboarding`. `user.updated` refreshes the email and avatar but never the display name, because onboarding stores the name the person chose. `user.deleted` sets `status` to `deleted` and keeps the row, so workspace and relationship records continue to resolve while access stops. Applied events append an `auditEvents` entry carrying only the event type and ids.

A payload that cannot be read, or an account with no primary email address, is stored as `failed` and answered with 422, since redelivering it cannot change the outcome. An unreachable Convex returns 500 so Clerk retries. Without the signing secret or `NEXT_PUBLIC_CONVEX_URL` the route returns 503 and writes nothing.

Profile creation does not depend on this webhook: `accounts.saveProfile` still inserts a record when onboarding runs before the event arrives, and patches the existing row when it arrives first.

## Development configuration

The existing Clerk development instance enables Google, passwords, and signup email verification. A `convex` JWT template was added during setup. Its claims must include:

```json
{
  "aud": "convex",
  "name": "{{user.full_name}}",
  "email": "{{user.primary_email_address}}",
  "email_verified": "{{user.email_verified}}"
}
```

Set `CLERK_JWT_ISSUER_DOMAIN` on the Convex deployment to the matching Clerk Frontend API URL. Local credentials stay in `.env.local`. Synchronize backend changes using `pnpm exec convex dev --once` against the development deployment. Production needs matching Clerk and Convex settings and Google's production OAuth configuration.

Vercel builds run `pnpm build:vercel`. With `CONVEX_DEPLOY_KEY` set in Vercel, the build pushes Convex functions to that key's deployment before `next build`, so the site never runs against stale backend functions. Without the key, the build skips Convex and functions must be pushed manually. The browser reads blood report PDFs and sends only their text, because Convex Node actions reject arguments over 5 MiB.

## Preview deployments

The key decides which deployment a build writes to, so the Preview scope in Vercel holds a preview deploy key rather than the development one. With a preview key, `convex deploy` creates or reuses a Convex deployment named `preview/<branch>` and `--cmd-url-env-var-name NEXT_PUBLIC_CONVEX_URL` hands its URL to `next build`. A branch therefore gets its own backend and its own data, and a schema change on one branch cannot break another.

Variables that name a specific deployment must not reach a preview build. `CONVEX_DEPLOYMENT` and `NEXT_PUBLIC_CONVEX_URL` belong to Development scope alone; left on Preview they point the app at the development deployment the build no longer wrote to. Clerk stays shared: previews use the same development Clerk instance as local work, so Clerk variables can stay on all pre-production environments.

A new preview deployment starts with no environment variables of its own. `convex/auth.config.ts` throws without `CLERK_JWT_ISSUER_DOMAIN`, so that variable and `CLERK_WEBHOOK_SIGNING_SECRET` are set as default environment variables in the Convex project settings, which apply to each deployment as it is created.

Its tables also start empty, so `--preview-run seed:demoRoster` writes the accounts in `docs/demo-account.md` after the functions are pushed. The flag is ignored on a production deploy. A throw inside the seed fails the build after the deployment already exists, so fix the function and redeploy rather than expecting a clean slate.

Clerk webhooks point at one fixed URL and do not reach a preview's `.convex.site` domain. Identity rows a preview needs must come from the seed, not from a webhook.

## Production Frontend API proxy

The production deployment runs on a Vercel domain, so Clerk cannot issue `clerk.<domain>` DNS records for it and serves the Frontend API through this app instead. `clerkMiddleware()` in `src/proxy.ts` enables `frontendApiProxy` whenever `NEXT_PUBLIC_CLERK_PROXY_URL` is set, forwarding `/__clerk/*` to Clerk with the secret key and client IP headers. The matcher includes `/__clerk/(.*)` so those requests reach the middleware.

Development keeps the variable unset and talks to the Clerk development Frontend API directly.

Production values:

- Vercel: `NEXT_PUBLIC_CLERK_PROXY_URL=https://<production-domain>/__clerk`, plus the live `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, and `CLERK_WEBHOOK_SIGNING_SECRET`.
- Convex production: `CLERK_JWT_ISSUER_DOMAIN=https://<production-domain>/__clerk`, matching the `iss` claim of the proxied session token.
- Clerk: register the proxy on the production domain so Clerk accepts requests from it.

After deploying, `https://<production-domain>/__clerk/.well-known/jwks.json` must return Clerk's JWKS. Convex reads that URL through `convex/auth.config.ts`, so a 404 there means authenticated queries will fail.

## Manual testing

1. Open `/sign-up`. Try email/password, verify the email, and complete a Personal profile. Sign out and sign back in. Check the forgot-password option in Clerk's sign-in flow.
2. Repeat using Google and confirm it reaches the same profile form.
3. Create a Professional profile and workspace. Generate a code for a second account's email.
4. Sign in as that Client, paste the code, check the professional name, consent, and complete setup. A different email, expired code, and reused code must fail.
5. Signed-out visits to `/personal`, `/onboarding`, and professional/client URLs must require sign-in. A signed-in account must not open another professional's workspace or another client's portal.

The project owner is testing browser flows. Real Google sign-in, email delivery, and password reset have not been exercised during implementation.
