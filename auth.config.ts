import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

/**
 * Edge-safe configuration for NextAuth.js
 * This file is imported by middleware and must not use imports that require Node.js runtime.
 */
export default {
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
  ],
  pages: {
    signIn: "/",
    error: "/",
  },
  // Hostinger (Phusion Passenger) não está na lista de hosts auto-confiáveis
  // do NextAuth — sem isso, login em produção falha com "UntrustedHost".
  // Mesmo ajuste já usado em "Meu Amigo José", mesma hospedagem.
  trustHost: true,
} satisfies NextAuthConfig;
