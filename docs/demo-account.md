# Demo account

A shared Professional account exists so reviewers can open a preview deployment without creating their own workspace. It is a development-only account; see the environment note below before assuming it works anywhere else.

## Credentials

| Field | Value |
| --- | --- |
| Email | `demo.professional+clerk_test@nourishdemo.dev` |
| Password | `Nourish-Demo-Pro-2026!` |
| Clerk user id | `user_3JUfR63ec79RfLj8suN0eYIUhmk` |
| Account type | Professional, role Dietitian |
| Workspace | Demo Practice, slug `demo-practice` |

The workspace has no clients, so `/pro/demo-practice` shows the empty caseload state. Inviting a client from this account changes what every later reviewer sees, so leave the caseload empty unless the review needs otherwise.

## Signing in

Open the preview link, enter the email and password, and continue. Clerk asks for an email verification code on each new device or browser profile. The address uses Clerk's `+clerk_test` subaddress, so no mail is ever delivered and the fixed code `424242` is accepted. Nothing needs to be read from a real inbox.

After sign-in the account routes straight to its workspace. Onboarding and practice setup are already complete and do not run again.

## Development environment only

Preview deployments run against the development Clerk instance `wired-drum-4049` and the development Convex deployment `youthful-weasel-728`, the same pair `.env.local` points at. The demo user exists only in that Clerk instance and its profile and workspace rows exist only in that Convex deployment.

Production uses a separate Clerk instance and a separate Convex deployment, and neither carries this user. These credentials will not sign in on production, and the `424242` code is a development-instance behaviour that production rejects. Do not create this account on production to make the document accurate; use a real account there instead.

The `+clerk_test` subaddress is also what keeps the account safe to share here. It cannot receive mail, so it cannot be used to reset a password or receive a real verification link.
