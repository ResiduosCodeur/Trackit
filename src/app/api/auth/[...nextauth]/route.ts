import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { authOptions } from "@/lib/auth";

const keys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const mobileGoogle = CredentialsProvider({
  id: "mobile-google",
  name: "Google on mobile",
  credentials: { idToken: { type: "text" } },
  async authorize(credentials) {
    if (!credentials?.idToken || !process.env.GOOGLE_CLIENT_ID) return null;
    try {
      const { payload } = await jwtVerify(credentials.idToken, keys, {
        audience: process.env.GOOGLE_CLIENT_ID,
        issuer: ["accounts.google.com", "https://accounts.google.com"],
        algorithms: ["RS256"],
        requiredClaims: ["exp", "sub", "email"],
      });
      if (payload.email_verified !== true || typeof payload.email !== "string" || !payload.sub) return null;
      return { id: payload.sub, email: payload.email,
        name: typeof payload.name === "string" ? payload.name : null,
        image: typeof payload.picture === "string" ? payload.picture : null };
    } catch {
      return null;
    }
  },
});
const handler = NextAuth({ ...authOptions, providers: [...authOptions.providers, mobileGoogle] });
export { handler as GET, handler as POST };

