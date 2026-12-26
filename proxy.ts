import NextAuth from "next-auth";
import authConfig from "@/auth.config";

/**
 * Middleware de autenticação.
 *
 * Instância própria, separada de `@/auth`: o middleware roda em Edge runtime,
 * que não suporta os módulos Node.js (mysql2) usados pelos callbacks reais de
 * `auth.ts`. Por isso usa só `authConfig` (edge-safe, sem banco) — nunca
 * reaproveitar `@/auth` aqui (ver docs/Memoria.md, incidente de instâncias
 * duplicadas do NextAuth).
 *
 * Nota: Visitantes anônimos não são bloqueados aqui.
 * Cada página verifica a sessão independentemente via auth() (a instância
 * completa, com banco, em `@/auth`).
 * Este middleware existe como ponto de extensão futuro para proteção mais granular.
 */
const { auth } = NextAuth(authConfig);

export default auth(() => {
  // Passa para a próxima requisição (nenhuma rejeição aqui)
  return undefined;
});

// Protege todas as rotas (middleware passthrough)
export const config = {
  matcher: ["/((?!api|_next/static|_next/image|icon.svg|favicon.ico).*)"],
};
