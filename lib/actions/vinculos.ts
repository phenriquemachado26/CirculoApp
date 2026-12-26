"use server";

import { auth } from "@/auth";
import { query, execute } from "@/lib/db";
import { verificarPermissao } from "@/lib/auth/permissoes";
import { revalidatePath } from "next/cache";

/**
 * Sem isto, um clique em aceitar/recusar/bloquear/revogar parece "sem
 * efeito": a mutação acontece no banco, mas a página só reflete a mudança
 * num reload manual, porque o Server Action por si só não garante que o
 * Router Cache do cliente descarte a versão antiga de `/pessoas` nem do
 * badge de convites pendentes (compartilhado pelo layout raiz).
 */
function revalidarTelasDeVinculos(): void {
  revalidatePath("/pessoas", "layout");
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type ConviteStatus = "pendente" | "aceito" | "recusado";
export type ConviteTipo = "convite" | "solicitacao_reciproca";

interface ConviteRow {
  id: number;
  solicitante_conta_id: number;
  destinatario_email: string;
  destinatario_conta_id: number | null;
  tipo: ConviteTipo;
  status: ConviteStatus;
}

export interface ConviteRecebido {
  id: number;
  solicitanteEmail: string;
  solicitanteNome: string;
  tipo: ConviteTipo;
  criadoEm: string;
}

export interface ConviteEnviado {
  id: number;
  destinatarioEmail: string;
  status: ConviteStatus;
  tipo: ConviteTipo;
  criadoEm: string;
}

export interface VinculoPessoa {
  vinculoId: number;
  contaId: number;
  email: string;
  nome: string;
  criadoEm: string;
}

export interface BloqueioItem {
  bloqueioId: number;
  contaId: number;
  email: string;
  nome: string;
}

/**
 * RN-PERM-002: toda Server Action deriva o ator da sessão do servidor.
 */
async function obterUsuarioAutenticado(): Promise<{
  contaId: number;
  papel: "usuario" | "admin";
  email: string;
}> {
  const session = await auth();
  if (!session || !session.user) {
    throw new Error("Não autenticado");
  }
  return {
    contaId: session.user.contaId,
    papel: session.user.papel,
    email: session.user.email ?? "",
  };
}

async function exigirPermissaoVinculos(usuario: {
  contaId: number;
  papel: "usuario" | "admin";
}): Promise<boolean> {
  return verificarPermissao(usuario.contaId, "vinculos", usuario.papel);
}

async function existeBloqueioEntre(
  contaIdA: number,
  contaIdB: number
): Promise<boolean> {
  const bloqueios = await query<{ id: number }>(
    `SELECT id FROM bloqueios
     WHERE (bloqueador_conta_id = ? AND bloqueado_conta_id = ?)
        OR (bloqueador_conta_id = ? AND bloqueado_conta_id = ?)
     LIMIT 1`,
    [contaIdA, contaIdB, contaIdB, contaIdA]
  );
  return bloqueios.length > 0;
}

/**
 * Envia um convite de vínculo por email.
 * RN-VINCULO-004: nunca revela se o email já tem conta — a mensagem de
 * sucesso é sempre a mesma, e um bloqueio existente também falha em
 * silêncio (sucesso aparente), para não vazar o estado de bloqueio.
 */
export async function enviarConvite(
  emailBruto: string
): Promise<{ sucesso: boolean; mensagem: string }> {
  const usuario = await obterUsuarioAutenticado();

  if (!(await exigirPermissaoVinculos(usuario))) {
    return {
      sucesso: false,
      mensagem: "Funcionalidade ainda não habilitada para sua conta.",
    };
  }

  const email = emailBruto.trim().toLowerCase();

  if (!EMAIL_REGEX.test(email)) {
    return { sucesso: false, mensagem: "Email inválido." };
  }

  // RN-VINCULO-004: convite para o próprio email é rejeitado
  if (email === usuario.email.toLowerCase()) {
    return {
      sucesso: false,
      mensagem: "Você não pode convidar seu próprio email.",
    };
  }

  const destinatarios = await query<{ id: number }>(
    "SELECT id FROM contas WHERE email = ?",
    [email]
  );
  const destinatarioContaId = destinatarios[0]?.id ?? null;
  // Sentinela que nunca corresponde a uma conta real (IDs começam em 1):
  // as duas consultas abaixo sempre rodam, com a mesma forma, exista ou não
  // a conta de destino — nem o número de operações de banco nem a mensagem
  // final podem variar conforme o email corresponde a uma conta existente
  // (RN-VINCULO-004).
  const idParaChecagem = destinatarioContaId ?? 0;

  if (await existeBloqueioEntre(usuario.contaId, idParaChecagem)) {
    // Nunca revelar que existe um bloqueio — aparenta sucesso normal.
    return { sucesso: true, mensagem: "Convite enviado." };
  }

  // O resultado desta consulta não altera a resposta: se as contas já têm
  // vínculo, isso já é visível em "Quem eu vejo" (listarVinculos) — misturar
  // esse fato na resposta do convite abriria o mesmo vazamento que
  // RN-VINCULO-004 proíbe.
  await query<{ id: number }>(
    "SELECT id FROM vinculos WHERE sharer_conta_id = ? AND observer_conta_id = ? AND ativo = true",
    [idParaChecagem, usuario.contaId]
  );

  await execute(
    `INSERT INTO convites (solicitante_conta_id, destinatario_email, destinatario_conta_id, tipo, status)
     VALUES (?, ?, ?, 'convite', 'pendente')
     ON DUPLICATE KEY UPDATE
       destinatario_conta_id = VALUES(destinatario_conta_id),
       status = 'pendente',
       atualizado_em = NOW()`,
    [usuario.contaId, email, destinatarioContaId]
  );

  revalidarTelasDeVinculos();
  return { sucesso: true, mensagem: "Convite enviado." };
}

/**
 * Convites pendentes recebidos pela conta autenticada (eu sou o destinatário).
 */
export async function listarConvitesRecebidos(): Promise<ConviteRecebido[]> {
  const usuario = await obterUsuarioAutenticado();
  if (!(await exigirPermissaoVinculos(usuario))) {
    return [];
  }

  return query<ConviteRecebido>(
    `SELECT c.id, co.email AS solicitanteEmail,
            COALESCE(p.nome_exibicao, p.apelido, co.email) AS solicitanteNome,
            c.tipo, c.criado_em AS criadoEm
     FROM convites c
     JOIN contas co ON co.id = c.solicitante_conta_id
     LEFT JOIN perfis p ON p.conta_id = co.id
     WHERE c.destinatario_conta_id = ? AND c.status = 'pendente'
     ORDER BY c.criado_em DESC`,
    [usuario.contaId]
  );
}

/**
 * Convites enviados pela conta autenticada, ainda não aceitos (pendentes ou
 * recusados — uma vez aceito, a relação passa a aparecer em `listarVinculos`).
 */
export async function listarConvitesEnviados(): Promise<ConviteEnviado[]> {
  const usuario = await obterUsuarioAutenticado();
  if (!(await exigirPermissaoVinculos(usuario))) {
    return [];
  }

  return query<ConviteEnviado>(
    `SELECT id, destinatario_email AS destinatarioEmail, status, tipo,
            criado_em AS criadoEm
     FROM convites
     WHERE solicitante_conta_id = ? AND status <> 'aceito'
     ORDER BY criado_em DESC`,
    [usuario.contaId]
  );
}

/**
 * Aceita ou recusa um convite recebido.
 * RN-VINCULO-005: aceitar cria o vínculo (eu passo a compartilhar com quem
 * convidou) e, se ainda não houver vínculo na direção inversa, gera
 * automaticamente uma solicitação recíproca para quem convidou.
 */
export async function responderConvite(
  conviteId: number,
  aceitar: boolean
): Promise<{ sucesso: boolean; mensagem: string }> {
  const usuario = await obterUsuarioAutenticado();
  if (!(await exigirPermissaoVinculos(usuario))) {
    return {
      sucesso: false,
      mensagem: "Funcionalidade ainda não habilitada para sua conta.",
    };
  }

  const convites = await query<ConviteRow>(
    "SELECT * FROM convites WHERE id = ? AND destinatario_conta_id = ? AND status = 'pendente'",
    [conviteId, usuario.contaId]
  );
  if (convites.length === 0) {
    return { sucesso: false, mensagem: "Convite não encontrado." };
  }
  const convite = convites[0];

  if (!aceitar) {
    await execute("UPDATE convites SET status = 'recusado' WHERE id = ?", [
      conviteId,
    ]);
    revalidarTelasDeVinculos();
    return { sucesso: true, mensagem: "Convite recusado." };
  }

  if (await existeBloqueioEntre(usuario.contaId, convite.solicitante_conta_id)) {
    return { sucesso: false, mensagem: "Convite não encontrado." };
  }

  await execute("UPDATE convites SET status = 'aceito' WHERE id = ?", [
    conviteId,
  ]);

  // Eu (destinatário) passo a compartilhar com quem convidou.
  await execute(
    `INSERT INTO vinculos (sharer_conta_id, observer_conta_id, ativo)
     VALUES (?, ?, true)
     ON DUPLICATE KEY UPDATE ativo = true`,
    [usuario.contaId, convite.solicitante_conta_id]
  );

  const vinculoReverso = await query<{ id: number }>(
    "SELECT id FROM vinculos WHERE sharer_conta_id = ? AND observer_conta_id = ? AND ativo = true",
    [convite.solicitante_conta_id, usuario.contaId]
  );

  if (vinculoReverso.length === 0) {
    const solicitanteConta = await query<{ email: string }>(
      "SELECT email FROM contas WHERE id = ?",
      [convite.solicitante_conta_id]
    );
    const solicitanteEmail = solicitanteConta[0]?.email;

    if (solicitanteEmail) {
      await execute(
        `INSERT INTO convites (solicitante_conta_id, destinatario_email, destinatario_conta_id, tipo, status)
         VALUES (?, ?, ?, 'solicitacao_reciproca', 'pendente')
         ON DUPLICATE KEY UPDATE
           tipo = 'solicitacao_reciproca',
           status = 'pendente',
           atualizado_em = NOW()`,
        [usuario.contaId, solicitanteEmail, convite.solicitante_conta_id]
      );
    }
  }

  revalidarTelasDeVinculos();
  return { sucesso: true, mensagem: "Convite aceito. Vocês agora têm um vínculo." };
}

/**
 * Reenvia (volta para "pendente") um convite que eu mesmo enviei e foi
 * recusado — serve tanto para o convite original por email quanto para a
 * solicitação recíproca automática (RN-VINCULO-005).
 */
export async function solicitarNovamente(
  conviteId: number
): Promise<{ sucesso: boolean; mensagem: string }> {
  const usuario = await obterUsuarioAutenticado();
  if (!(await exigirPermissaoVinculos(usuario))) {
    return {
      sucesso: false,
      mensagem: "Funcionalidade ainda não habilitada para sua conta.",
    };
  }

  const convites = await query<ConviteRow>(
    "SELECT * FROM convites WHERE id = ? AND solicitante_conta_id = ?",
    [conviteId, usuario.contaId]
  );
  if (convites.length === 0) {
    return { sucesso: false, mensagem: "Convite não encontrado." };
  }
  const convite = convites[0];

  if (convite.status === "aceito") {
    return { sucesso: true, mensagem: "Vocês já têm esse vínculo." };
  }

  if (
    convite.destinatario_conta_id &&
    (await existeBloqueioEntre(usuario.contaId, convite.destinatario_conta_id))
  ) {
    // Anti-enumeração: aparenta sucesso normal mesmo bloqueado.
    return { sucesso: true, mensagem: "Convite reenviado." };
  }

  await execute(
    "UPDATE convites SET status = 'pendente', atualizado_em = NOW() WHERE id = ?",
    [conviteId]
  );

  revalidarTelasDeVinculos();
  return { sucesso: true, mensagem: "Convite reenviado." };
}

/**
 * Lista os vínculos ativos da conta autenticada, nas duas direções.
 */
export async function listarVinculos(): Promise<{
  vejo: VinculoPessoa[];
  meVeem: VinculoPessoa[];
}> {
  const usuario = await obterUsuarioAutenticado();
  if (!(await exigirPermissaoVinculos(usuario))) {
    return { vejo: [], meVeem: [] };
  }

  const [vejo, meVeem] = await Promise.all([
    query<VinculoPessoa>(
      `SELECT v.id AS vinculoId, co.id AS contaId, co.email,
              COALESCE(p.nome_exibicao, p.apelido, co.email) AS nome,
              v.criado_em AS criadoEm
       FROM vinculos v
       JOIN contas co ON co.id = v.sharer_conta_id
       LEFT JOIN perfis p ON p.conta_id = co.id
       WHERE v.observer_conta_id = ? AND v.ativo = true
       ORDER BY v.criado_em DESC`,
      [usuario.contaId]
    ),
    query<VinculoPessoa>(
      `SELECT v.id AS vinculoId, co.id AS contaId, co.email,
              COALESCE(p.nome_exibicao, p.apelido, co.email) AS nome,
              v.criado_em AS criadoEm
       FROM vinculos v
       JOIN contas co ON co.id = v.observer_conta_id
       LEFT JOIN perfis p ON p.conta_id = co.id
       WHERE v.sharer_conta_id = ? AND v.ativo = true
       ORDER BY v.criado_em DESC`,
      [usuario.contaId]
    ),
  ]);

  return { vejo, meVeem };
}

/**
 * Para de compartilhar minha localização com alguém (RN-MAPA-001: revogação
 * explícita pelo titular, efeito imediato). Só quem compartilha pode revogar
 * o próprio compartilhamento.
 */
export async function revogarVinculo(
  vinculoId: number
): Promise<{ sucesso: boolean; mensagem: string }> {
  const usuario = await obterUsuarioAutenticado();
  if (!(await exigirPermissaoVinculos(usuario))) {
    return {
      sucesso: false,
      mensagem: "Funcionalidade ainda não habilitada para sua conta.",
    };
  }

  const resultado = await execute(
    "UPDATE vinculos SET ativo = false WHERE id = ? AND sharer_conta_id = ? AND ativo = true",
    [vinculoId, usuario.contaId]
  );

  if (resultado.affectedRows > 0) {
    revalidarTelasDeVinculos();
    return { sucesso: true, mensagem: "Compartilhamento interrompido." };
  }
  return { sucesso: false, mensagem: "Vínculo não encontrado." };
}

/**
 * Bloqueia uma conta com quem já existe convite ou vínculo. Desativa
 * imediatamente qualquer vínculo nos dois sentidos e recusa convites
 * pendentes entre as duas contas (RN-VINCULO-006).
 */
export async function bloquearConta(
  contaId: number
): Promise<{ sucesso: boolean; mensagem: string }> {
  const usuario = await obterUsuarioAutenticado();
  if (!(await exigirPermissaoVinculos(usuario))) {
    return {
      sucesso: false,
      mensagem: "Funcionalidade ainda não habilitada para sua conta.",
    };
  }

  if (contaId === usuario.contaId) {
    return { sucesso: false, mensagem: "Você não pode bloquear sua própria conta." };
  }

  const relacoes = await query<{ existe: number }>(
    `SELECT 1 AS existe FROM convites
     WHERE (solicitante_conta_id = ? AND destinatario_conta_id = ?)
        OR (solicitante_conta_id = ? AND destinatario_conta_id = ?)
     UNION
     SELECT 1 AS existe FROM vinculos
     WHERE (sharer_conta_id = ? AND observer_conta_id = ?)
        OR (sharer_conta_id = ? AND observer_conta_id = ?)
     LIMIT 1`,
    [
      usuario.contaId,
      contaId,
      contaId,
      usuario.contaId,
      usuario.contaId,
      contaId,
      contaId,
      usuario.contaId,
    ]
  );
  if (relacoes.length === 0) {
    return { sucesso: false, mensagem: "Conta não encontrada." };
  }

  await execute(
    `INSERT INTO bloqueios (bloqueador_conta_id, bloqueado_conta_id)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE criado_em = criado_em`,
    [usuario.contaId, contaId]
  );

  await execute(
    `UPDATE vinculos SET ativo = false
     WHERE (sharer_conta_id = ? AND observer_conta_id = ?)
        OR (sharer_conta_id = ? AND observer_conta_id = ?)`,
    [usuario.contaId, contaId, contaId, usuario.contaId]
  );

  await execute(
    `UPDATE convites SET status = 'recusado'
     WHERE status = 'pendente'
       AND ((solicitante_conta_id = ? AND destinatario_conta_id = ?)
         OR (solicitante_conta_id = ? AND destinatario_conta_id = ?))`,
    [usuario.contaId, contaId, contaId, usuario.contaId]
  );

  revalidarTelasDeVinculos();
  return { sucesso: true, mensagem: "Conta bloqueada." };
}

/**
 * Remove um bloqueio criado pela própria conta.
 */
export async function desbloquear(
  bloqueioId: number
): Promise<{ sucesso: boolean; mensagem: string }> {
  const usuario = await obterUsuarioAutenticado();
  if (!(await exigirPermissaoVinculos(usuario))) {
    return {
      sucesso: false,
      mensagem: "Funcionalidade ainda não habilitada para sua conta.",
    };
  }

  const resultado = await execute(
    "DELETE FROM bloqueios WHERE id = ? AND bloqueador_conta_id = ?",
    [bloqueioId, usuario.contaId]
  );

  if (resultado.affectedRows > 0) {
    revalidarTelasDeVinculos();
    return { sucesso: true, mensagem: "Conta desbloqueada." };
  }
  return { sucesso: false, mensagem: "Bloqueio não encontrado." };
}

/**
 * Lista as contas bloqueadas pela conta autenticada.
 */
export async function listarBloqueados(): Promise<BloqueioItem[]> {
  const usuario = await obterUsuarioAutenticado();
  if (!(await exigirPermissaoVinculos(usuario))) {
    return [];
  }

  return query<BloqueioItem>(
    `SELECT b.id AS bloqueioId, co.id AS contaId, co.email,
            COALESCE(p.nome_exibicao, p.apelido, co.email) AS nome
     FROM bloqueios b
     JOIN contas co ON co.id = b.bloqueado_conta_id
     LEFT JOIN perfis p ON p.conta_id = co.id
     WHERE b.bloqueador_conta_id = ?
     ORDER BY b.criado_em DESC`,
    [usuario.contaId]
  );
}

/**
 * Contagem de convites pendentes recebidos — usada no badge da Sidebar e no
 * indicador da Visão Geral. Não checa a permissão "vinculos" propositalmente
 * (é só um indicador sobre a própria conta, não expõe dado de terceiros);
 * quem chama decide se mostra o badge com base na permissão da conta.
 */
export async function contarConvitesPendentes(): Promise<number> {
  const session = await auth();
  if (!session || !session.user) {
    return 0;
  }

  const resultado = await query<{ total: number }>(
    "SELECT COUNT(*) AS total FROM convites WHERE destinatario_conta_id = ? AND status = 'pendente'",
    [session.user.contaId]
  );

  return Number(resultado[0]?.total ?? 0);
}
