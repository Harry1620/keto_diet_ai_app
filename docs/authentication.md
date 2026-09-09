# Authentication

## Interface

Authentication pages use the existing Nourish paper, emerald and Manrope theme. Sign-in, signup, profile and workspace setup use one full-screen paper background with a centered form and faint food photography fading into the outer edge. Smaller screens prioritize the form. Account setup has a progress indicator, compact role selection and a contextual description. Clerk's stable classes are styled only inside the authentication shell, preserving its verification, recovery and organization flows. The shared brand link is rendered directly to avoid nested anchors.

Styling lives in `src/components/shells/auth-shell.css`. The image and its generation prompt are stored in `public/images/`. Browser and visual testing are left to the project owner as requested.

## Account roles

Professional profiles require a professional role: Dietitian or Coach. This describes the user's work; both follow the same workspace setup and access rules. Earlier Trainer profiles choose a professional role through onboarding when they next enter `/account`.

Google and email/password use Clerk's SignUp and SignIn components. Clerk handles email verification, forgotten passwords, session management, and sign-out. Provider settings control the available sign-in methods.

`/onboarding` saves name, age, gender, language preference, and Personal, Professional, or Client context in Convex. Language is a saved preference; screen translations are not implemented.

Personal users continue to `/personal`. Professionals create or select a Clerk organization they own at `/professional-setup`, then provision its Convex workspace. Clients enter an invitation code, check the professional name, and consent before connecting. Professional workspaces include a form that generates a single-use, email-bound code with a seven-day expiry. The professional shares the code manually; no email is sent by the app.

`/account` routes returning users to their selected context. Protected layout checks enforce profile completion, organization membership, and active client relationships. Selecting a role does not grant access to another workspace or client. Existing wellness dashboards still display sample data.

## Development configuration

The existing Clerk development instance enables Google, passwords, and signup email verification. A `convex` JWT template was added during setup. Its claims must include:

```json
{
  "aud": "convex",
  "name": "{{user.full_name}}",
  "email": "{{user.primary_email_address}}",
  "email_verified": "{{user.email_verified}}",
  "org_id": "{{org.id}}",
  "org_role": "{{org.role}}"
}
```

Set `CLERK_JWT_ISSUER_DOMAIN` on the Convex deployment to the matching Clerk Frontend API URL. Local credentials stay in `.env.local`. Synchronize backend changes using `pnpm exec convex dev --once` against the development deployment. Production needs matching Clerk and Convex settings and Google's production OAuth configuration.

## Manual testing

1. Open `/sign-up`. Try email/password, verify the email, and complete a Personal profile. Sign out and sign back in. Check the forgot-password option in Clerk's sign-in flow.
2. Repeat using Google and confirm it reaches the same profile form.
3. Create a Professional profile and workspace. Generate a code for a second account's email.
4. Sign in as that Client, paste the code, check the professional name, consent, and complete setup. A different email, expired code, and reused code must fail.
5. Signed-out visits to `/personal`, `/onboarding`, and professional/client URLs must require sign-in. A signed-in account must not open another professional's workspace or another client's portal.

The project owner is testing browser flows. Real Google sign-in, email delivery, and password reset have not been exercised during implementation.
