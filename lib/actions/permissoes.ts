"use server";

import { auth } from "@/auth";
import { query, execute } from "@/lib/db";
import { Funcionalidade } from "@/lib/auth/permissoes";

interface ContaComPermissoes {
  id: number;
  email: string;
  papel: "usuario" | "admin";
  criado_em: string;
  permissoes: Array<{
    id: number;
    funcionalidade: Funcionalidade;
    habilitada: boolean;
  }>;
}

/**
 * Lista contas com pelo menos uma permissão desligada.
 * RN-PERM-002: Checagem de admin no servidor.
 * Acesso: só papel = admin.
 */
export async function listarContasPendentes(): Promise<
  ContaComPermissoes[]
> {
  const session = await auth();

  // Checar autenticação
  if (!session || !session.user) {
    throw new Error("Não autenticado");
  }

  // Checar permissão (admin)
  if (session.user.papel !== "admin") {
    throw new Error("Acesso negado: apenas administradores");
  }

  // Query: contas que têm pelo menos uma permissão desligada
  const contas = await query<any>(
    `SELECT DISTINCT c.id, c.email, c.papel, c.criado_em
     FROM contas c
     JOIN permissoes p ON c.id = p.conta_id
     WHERE p.habilitada = false
     ORDER BY c.criado_em DESC`,
    []
  );

  // Para cada conta, buscar suas permissões
  const contasComPerms: ContaComPermissoes[] = [];
  for (const conta of contas) {
    const permissoes = await query<any>(
      "SELECT id, funcionalidade, habilitada FROM permissoes WHERE conta_id = ?",
      [conta.id]
    );

    contasComPerms.push({
      id: conta.id,
      email: conta.email,
      papel: conta.papel,
      criado_em: conta.criado_em,
      permissoes: permissoes.map((p: any) => ({
        id: p.id,
        funcionalidade: p.funcionalidade,
        habilitada: p.habilitada,
      })),
    });
  }

  return contasComPerms;
}

/**
 * Atualiza uma permissão de uma conta.
 * RN-PERM-002: Checagem de admin no servidor.
 * RN-PERM-003: Revogação tem efeito imediato na próxima checagem.
 * Acesso: só papel = admin.
 */
export async function atualizarPermissao(
  contaId: number,
  funcionalidade: Funcionalidade,
  habilitada: boolean
): Promise<{ sucesso: boolean; mensagem: string }> {
  const session = await auth();

  // Checar autenticação
  if (!session || !session.user) {
    throw new Error("Não autenticado");
  }

  // Checar permissão (admin)
  if (session.user.papel !== "admin") {
    throw new Error("Acesso negado: apenas administradores");
  }

  // Validar funcionalidade contra enum
  const funcionalidadesValidas: Funcionalidade[] = ["perfil", "vinculos", "mapa"];
  if (!funcionalidadesValidas.includes(funcionalidade)) {
    throw new Error(`Funcionalidade inválida: ${funcionalidade}`);
  }

  try {
    // Atualizar permissão
    const resultado = await execute(
      `UPDATE permissoes
       SET habilitada = ?, responsavel_id = ?, atualizado_em = NOW()
       WHERE conta_id = ? AND funcionalidade = ?`,
      [habilitada, session.user.contaId, contaId, funcionalidade]
    );

    const afetou = resultado.affectedRows > 0;

    // Registrar em auditoria com o resultado REAL (não assumir sucesso
    // quando nenhuma linha foi afetada, ex.: contaId/funcionalidade sem
    // correspondência).
    await execute(
      `INSERT INTO auditoria (ator_id, ator_tipo, acao, alvo_id, resultado, mensagem)
       VALUES (?, 'usuario', 'atualizar_permissao', ?, ?, ?)`,
      [
        session.user.contaId,
        contaId,
        afetou ? "sucesso" : "erro",
        afetou
          ? `${funcionalidade}: ${habilitada ? "habilitada" : "desabilitada"}`
          : `${funcionalidade}: nenhuma linha afetada (conta/funcionalidade não encontrada)`,
      ]
    );

    return {
      sucesso: afetou,
      mensagem: afetou
        ? `Permissão ${funcionalidade} ${habilitada ? "habilitada" : "desabilitada"} com sucesso`
        : "Nenhuma permissão correspondente foi encontrada para atualizar.",
    };
  } catch (err: any) {
    // Log completo só no servidor — nunca repassar detalhe de SQL/driver ao cliente.
    console.error("Erro ao atualizar permissão:", err);

    // Registrar erro em auditoria
    await execute(
      `INSERT INTO auditoria (ator_id, ator_tipo, acao, alvo_id, resultado, mensagem)
       VALUES (?, 'usuario', 'atualizar_permissao', ?, 'erro', ?)`,
      [session.user.contaId, contaId, "Falha interna ao atualizar permissão"]
    ).catch(() => {
      // Falha silenciosa na auditoria de erro
    });

    throw new Error("Erro ao atualizar permissão. Tente novamente.");
  }
}

export interface EstatisticasSistema {
  totalContas: number;
  totalContasComPendencia: number;
  totalAdmins: number;
}

/**
 * Indicadores agregados do sistema, para o dashboard "Visão Geral".
 * Acesso: só papel = admin. Expõe apenas contagens (nunca dados individuais
 * de outras contas, como email ou localização).
 */
export async function obterEstatisticasSistema(): Promise<EstatisticasSistema> {
  const session = await auth();

  if (!session || !session.user) {
    throw new Error("Não autenticado");
  }

  if (session.user.papel !== "admin") {
    throw new Error("Acesso negado: apenas administradores");
  }

  const [{ total }] = await query<{ total: number }>(
    "SELECT COUNT(*) AS total FROM contas",
    []
  );

  const [{ total: totalPendencia }] = await query<{ total: number }>(
    `SELECT COUNT(DISTINCT conta_id) AS total
     FROM permissoes
     WHERE habilitada = false`,
    []
  );

  const [{ total: totalAdmins }] = await query<{ total: number }>(
    "SELECT COUNT(*) AS total FROM contas WHERE papel = 'admin'",
    []
  );

  return {
    totalContas: Number(total),
    totalContasComPendencia: Number(totalPendencia),
    totalAdmins: Number(totalAdmins),
  };
}
