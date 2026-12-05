import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { completeGoogleProfile } from "@/lib/googleProfile";
import { authOptions } from "@/lib/auth";

const keys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const mobileGoogle = CredentialsProvider({
  id: "mobile-google",
  name: "Google on mobile",
  credentials: { idToken: { type: "text" }, chooseUsername: { type: "text" }, username: { type: "text" } },
  async authorize(credentials) {
    if (!credentials?.idToken || !process.env.GOOGLE_CLIENT_ID) return null;
    const verified = await jwtVerify(credentials.idToken, keys, {
        audience: process.env.GOOGLE_CLIENT_ID,
        issuer: ["accounts.google.com", "https://accounts.google.com"],
        algorithms: ["RS256"],
        requiredClaims: ["exp", "sub", "email"],
    }).catch(() => null);
    const payload = verified?.payload;
    if (payload?.email_verified !== true || typeof payload.email !== "string" || !payload.sub) return null;
    const email = payload.email;
    const name = typeof payload.name === "string" ? payload.name : null;
    const image = typeof payload.picture === "string" ? payload.picture : null;
    const error = await completeGoogleProfile(email, name, image, credentials.username);
    if (error) throw new Error(error);
    return { id: payload.sub, email, name, image };
  },
});
const handler = NextAuth({ ...authOptions, providers: [...authOptions.providers, mobileGoogle] });
export { handler as GET, handler as POST };

