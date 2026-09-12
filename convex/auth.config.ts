const domain = process.env.CLERK_JWT_ISSUER_DOMAIN;
if (!domain)
  throw new Error(
    "Set CLERK_JWT_ISSUER_DOMAIN on the Convex deployment before enabling authentication.",
  );

export default {
  providers: [
    {
      domain,
      applicationID: "convex",
    },
  ],
};
