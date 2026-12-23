type GetToken = (options: { template?: "convex"; skipCache?: boolean }) => Promise<string | null>;

// ConvexProviderWithClerk skips the "convex" JWT template when the default session
// token already has aud "convex". That token has no email or email_verified claims,
// so convex/accounts.ts rejects it. Always ask for the template, as the server does.
export function withConvexTemplate(getToken: GetToken): GetToken {
  return ({ skipCache }) => getToken({ template: "convex", skipCache });
}
