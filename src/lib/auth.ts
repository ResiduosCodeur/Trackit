import { AuthOptions } from "next-auth";
import type { RowDataPacket } from "mysql2";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { db } from "./db";
import { verifyPassword } from "./password";

interface UserAccount extends RowDataPacket {
  id: number;
  username: string;
  email: string;
  image: string | null;
  password_hash: string | null;
}

export const authOptions: AuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Email or username and password",
      credentials: {
        email: { label: "Email or username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const identifier = credentials?.email?.trim().replace(/^@/, "");
        const password = credentials?.password;

        if (!identifier || !password) {
          return null;
        }

        const isEmail = identifier.includes("@");
        const [users] = await db.query<UserAccount[]>(
          `SELECT id, username, email, image, password_hash FROM users
           WHERE ${isEmail ? "email" : "username"} = ? LIMIT 1`,
          [isEmail ? identifier.toLowerCase() : identifier],
        );
        const user = users[0];

        if (!user?.password_hash) {
          return null;
        }

        const isValidPassword = await verifyPassword(password, user.password_hash);

        if (!isValidPassword) {
          return null;
        }

        return {
          id: user.id.toString(),
          name: user.username,
          email: user.email,
          image: user.image,
        };
      },
    }),
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],

  callbacks: {
    async signIn({ user }) {
      return Boolean(user.email);
    },
    async redirect({ url, baseUrl }) {
      const destination = new URL(url, baseUrl);
      if (destination.origin === new URL(baseUrl).origin &&
          /^\/join\/[1-9]\d{0,9}\.[A-Za-z0-9_-]{43}$/.test(destination.pathname)) {
        return destination.origin + destination.pathname;
      }
      return `${baseUrl}/dashboard`;
    },
  },

  secret: process.env.NEXTAUTH_SECRET,
};
