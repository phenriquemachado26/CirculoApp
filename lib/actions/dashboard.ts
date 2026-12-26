"use server";

import { auth } from "@/auth";
import { query } from "@/lib/db";

export interface ContaResumo {
  email: string;
  papel: "usuario" | "admin";
  criadoEm: string;
}

/**
 * Dados reais e mínimos da própria conta autenticada, usados no dashboard
 * "Visão Geral" — nunca dados de outra conta (contaId sempre vem da sessão).
 */
export async function obterResumoConta(): Promise<ContaResumo> {
  const session = await auth();
  if (!session || !session.user) {
    throw new Error("Não autenticado");
  }

  const contas = await query<{ email: string; papel: "usuario" | "admin"; criado_em: string }>(
    "SELECT email, papel, criado_em FROM contas WHERE id = ?",
    [session.user.contaId]
  );

  if (contas.length === 0) {
    throw new Error("Conta não encontrada");
  }

  return {
    email: contas[0].email,
    papel: contas[0].papel,
    criadoEm: contas[0].criado_em,
  };
}
