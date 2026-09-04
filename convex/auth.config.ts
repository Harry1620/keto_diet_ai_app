export default {
  providers: [
    {
      domain: process.env.CLERK_JWT_ISSUER_DOMAIN ?? "https://replace-me.clerk.accounts.dev",
      applicationID: "convex",
    },
  ],
};
