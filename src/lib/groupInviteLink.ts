import { createHmac, timingSafeEqual } from "node:crypto";

export function groupInviteToken(groupId: number) {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("Group invite links require NEXTAUTH_SECRET.");
  const signature = createHmac("sha256", secret)
    .update(`trackit:join-group:${groupId}`)
    .digest("base64url");
  return `${groupId}.${signature}`;
}

export function invitedGroupId(token: string) {
  const match = /^([1-9]\d{0,9})\.[A-Za-z0-9_-]{43}$/.exec(token);
  if (!match) return null;
  const id = Number(match[1]);
  return timingSafeEqual(Buffer.from(token), Buffer.from(groupInviteToken(id))) ? id : null;
}
