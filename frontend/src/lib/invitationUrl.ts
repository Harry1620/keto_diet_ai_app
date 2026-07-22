const INVITATION_PATH_PATTERN = /^\/(?:invite|team-invite)\/[A-Za-z0-9_-]+$/;

export function getInvitationUrl(
  acceptancePath: string,
  frontendOrigin = window.location.origin,
): string {
  if (!INVITATION_PATH_PATTERN.test(acceptancePath)) {
    throw new Error('The invitation link returned by the server is invalid');
  }

  const origin = new URL(frontendOrigin).origin;
  return new URL(acceptancePath, `${origin}/`).toString();
}
