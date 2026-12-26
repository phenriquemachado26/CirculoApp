import NextAuth from "next-auth";
import authConfig from "@/auth.config";
import { signInCallback, jwtCallback, sessionCallback } from "@/lib/auth/callbacks";

declare module "next-auth" {
  interface Session {
    user: {
      contaId: number;
      papel: "usuario" | "admin";
      email?: string;
      name?: string;
      image?: string;
    };
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },
  jwt: {
    maxAge: 7 * 24 * 60 * 60,
  },
  callbacks: {
    signIn: signInCallback,
    jwt: jwtCallback,
    session: sessionCallback,
  },
});
