"use server";

import { Session } from "next-auth";
import { obterOuCriarConta } from "@/lib/auth/contas";

/**
 * Callback signIn:
 * RN-AUTH-004: Rejeitar email não verificado.
 *
 * Apenas valida — não toca no banco. A criação/obtenção idempotente da conta
 * (RN-AUTH-002/003) acontece uma única vez, em jwtCallback, para evitar duas
 * consultas redundantes ao banco no mesmo login.
 */
export async function signInCallback({ profile, account }: any) {
  if (!profile || !account) {
    return false;
  }

  if (!profile.email_verified) {
    console.error("Sign-in rejeitado: email não verificado pelo provedor.");
    return false;
  }

  return true;
}

/**
 * Callback JWT:
 * No primeiro login, adiciona contaId e papel ao token.
 * Nunca adiciona permissões individuais (ADR-007).
 *
 * Se obterOuCriarConta falhar aqui (ex.: banco indisponível), o erro é
 * relançado propositalmente: deixar o token seguir sem contaId/papel faria o
 * NextAuth estabelecer uma sessão "autenticada" porém sem identidade de
 * conta, levando `undefined` a cair em verificarPermissao/Server Actions e no
 * bind parameter do mysql2 (já ocorreu como bug crítico nesta fase). Lançar o
 * erro força o NextAuth a tratar o login como falho, sem sessão parcial.
 */
export async function jwtCallback({ token, profile, account }: any) {
  if (profile && account) {
    const googleSub = profile.sub || "";

    const { id, papel } = await obterOuCriarConta({
      googleSub,
      email: profile.email || "",
      emailVerificado: profile.email_verified || false,
    });

    token.contaId = id;
    token.googleSub = googleSub;
    token.papel = papel;
  }

  return token;
}

/**
 * Callback session:
 * Expõe contaId e papel na sessão.
 * Nunca expõe permissões individuais (ADR-007).
 */
export async function sessionCallback({
  session,
  token,
}: any): Promise<Session> {
  if (token) {
    session.user = session.user || {};
    session.user.contaId = token.contaId as number;
    session.user.papel = token.papel as "usuario" | "admin";
  }

  return session;
}
