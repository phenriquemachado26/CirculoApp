"use server";

import { auth } from "@/auth";
import { query, execute } from "@/lib/db";
import { AVATAR_SLUGS } from "@/lib/perfil/avatares";

export interface Perfil {
  conta_id: number;
  nome_exibicao: string | null;
  apelido: string | null;
  avatar_slug: string | null;
  atualizado_em: string;
}

const NOME_EXIBICAO_MAX = 100;
const APELIDO_MAX = 50;

/**
 * Obtém o perfil da conta autenticada (nunca de outra conta — PBI 04: editar
 * perfil de outro usuário via API deve ser negado).
 */
export async function obterPerfil(): Promise<Perfil | null> {
  const session = await auth();
  if (!session || !session.user) {
    throw new Error("Não autenticado");
  }

  return obterPerfilPorConta(session.user.contaId);
}

export async function obterPerfilPorConta(contaId: number): Promise<Perfil | null> {
  const perfis = await query<Perfil>(
    "SELECT * FROM perfis WHERE conta_id = ?",
    [contaId]
  );

  return perfis[0] ?? null;
}

export interface AtualizarPerfilResultado {
  sucesso: boolean;
  erros?: Partial<Record<"nomeExibicao" | "apelido" | "avatarSlug", string>>;
  erroGeral?: string;
}

/**
 * Atualiza o perfil da conta autenticada.
 * RN-PERM-002: contaId sempre vem da sessão do servidor, nunca de input do
 * cliente — impossível editar perfil de outra conta por esta Server Action.
 * PBI 04: todos os campos são opcionais; salvar tudo vazio é um caso válido.
 */
export async function atualizarPerfil(dados: {
  nomeExibicao?: string;
  apelido?: string;
  avatarSlug?: string;
}): Promise<AtualizarPerfilResultado> {
  const session = await auth();
  if (!session || !session.user) {
    throw new Error("Não autenticado");
  }

  return atualizarPerfilPorConta(session.user.contaId, dados);
}

export async function atualizarPerfilPorConta(
  contaId: number,
  dados: { nomeExibicao?: string; apelido?: string; avatarSlug?: string }
): Promise<AtualizarPerfilResultado> {

  const nomeExibicao = dados.nomeExibicao?.trim() || null;
  const apelido = dados.apelido?.trim() || null;
  const avatarSlug = dados.avatarSlug?.trim() || null;

  const erros: AtualizarPerfilResultado["erros"] = {};

  if (nomeExibicao && nomeExibicao.length > NOME_EXIBICAO_MAX) {
    erros.nomeExibicao = `Nome de exibição deve ter no máximo ${NOME_EXIBICAO_MAX} caracteres.`;
  }

  if (apelido && apelido.length > APELIDO_MAX) {
    erros.apelido = `Apelido deve ter no máximo ${APELIDO_MAX} caracteres.`;
  }

  if (avatarSlug && !AVATAR_SLUGS.includes(avatarSlug)) {
    erros.avatarSlug = "Avatar inválido.";
  }

  if (Object.keys(erros).length > 0) {
    return { sucesso: false, erros };
  }

  try {
    await execute(
      `INSERT INTO perfis (conta_id, nome_exibicao, apelido, avatar_slug)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         nome_exibicao = VALUES(nome_exibicao),
         apelido = VALUES(apelido),
         avatar_slug = VALUES(avatar_slug)`,
      [contaId, nomeExibicao, apelido, avatarSlug]
    );

    return { sucesso: true };
  } catch (err) {
    // Log completo só no servidor — nunca repassar detalhe de SQL/driver ao cliente.
    console.error("Erro ao atualizar perfil:", err);
    return {
      sucesso: false,
      erroGeral: "Erro ao salvar perfil. Tente novamente.",
    };
  }
}
