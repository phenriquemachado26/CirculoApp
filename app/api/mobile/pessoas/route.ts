import { execute, query } from "@/lib/db";
import { verificarPermissao } from "@/lib/auth/permissoes";
import { obterSessaoMobile } from "@/lib/auth/mobileSession";

export async function GET(request: Request) {
  const session = await obterSessaoMobile(request);
  if (!session) return Response.json({ erro: "Não autenticado." }, { status: 401 });
  if (!(await verificarPermissao(session.contaId, "vinculos", session.papel))) return Response.json({ erro: "Funcionalidade ainda não habilitada para sua conta." }, { status: 403 });
  const [vejo, meVeem, recebidos, enviados] = await Promise.all([
    query("SELECT v.id AS vinculoId, co.id AS contaId, co.email, COALESCE(NULLIF(p.apelido, ''), NULLIF(p.nome_exibicao, ''), co.email) AS nome, p.avatar_slug AS avatarSlug FROM vinculos v JOIN contas co ON co.id = v.sharer_conta_id LEFT JOIN perfis p ON p.conta_id = co.id WHERE v.observer_conta_id = ? AND v.ativo = true ORDER BY v.criado_em DESC", [session.contaId]),
    query("SELECT v.id AS vinculoId, co.id AS contaId, co.email, COALESCE(NULLIF(p.apelido, ''), NULLIF(p.nome_exibicao, ''), co.email) AS nome, p.avatar_slug AS avatarSlug FROM vinculos v JOIN contas co ON co.id = v.observer_conta_id LEFT JOIN perfis p ON p.conta_id = co.id WHERE v.sharer_conta_id = ? AND v.ativo = true ORDER BY v.criado_em DESC", [session.contaId]),
    query("SELECT c.id, co.email AS solicitanteEmail, COALESCE(p.nome_exibicao, p.apelido, co.email) AS solicitanteNome, c.tipo, c.criado_em AS criadoEm FROM convites c JOIN contas co ON co.id = c.solicitante_conta_id LEFT JOIN perfis p ON p.conta_id = co.id WHERE c.destinatario_conta_id = ? AND c.status = 'pendente' ORDER BY c.criado_em DESC", [session.contaId]),
    query("SELECT id, destinatario_email AS destinatarioEmail, status, tipo, criado_em AS criadoEm FROM convites WHERE solicitante_conta_id = ? AND status <> 'aceito' ORDER BY criado_em DESC", [session.contaId]),
  ]);
  return Response.json({ vejo, meVeem, recebidos, enviados });
}

export async function POST(request: Request) {
  const session = await obterSessaoMobile(request);
  if (!session) return Response.json({ erro: "Não autenticado." }, { status: 401 });
  if (!(await verificarPermissao(session.contaId, "vinculos", session.papel))) return Response.json({ erro: "Funcionalidade ainda não habilitada para sua conta." }, { status: 403 });
  try {
    const body = await request.json();
    if (body.acao === "convidar" && typeof body.email === "string") {
      const email = body.email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ erro: "Email inválido." }, { status: 400 });
      const self = await query<{ email: string }>("SELECT email FROM contas WHERE id = ?", [session.contaId]);
      if (email === self[0]?.email.toLowerCase()) return Response.json({ erro: "Você não pode convidar seu próprio email." }, { status: 400 });
      const destinatario = await query<{ id: number }>("SELECT id FROM contas WHERE email = ?", [email]);
      const target = destinatario[0]?.id ?? null;
      const sentinel = target ?? 0;
      const blocks = await query<{ id: number }>("SELECT id FROM bloqueios WHERE (bloqueador_conta_id = ? AND bloqueado_conta_id = ?) OR (bloqueador_conta_id = ? AND bloqueado_conta_id = ?) LIMIT 1", [session.contaId, sentinel, sentinel, session.contaId]);
      await query<{ id: number }>("SELECT id FROM vinculos WHERE sharer_conta_id = ? AND observer_conta_id = ? AND ativo = true", [sentinel, session.contaId]);
      if (blocks.length) return Response.json({ sucesso: true });
      await execute(`INSERT INTO convites (solicitante_conta_id, destinatario_email, destinatario_conta_id, tipo, status)
        VALUES (?, ?, ?, 'convite', 'pendente') ON DUPLICATE KEY UPDATE destinatario_conta_id = VALUES(destinatario_conta_id), status = 'pendente', atualizado_em = NOW()`, [session.contaId, email, target]);
      return Response.json({ sucesso: true });
    }
    if (body.acao === "responder" && Number.isInteger(body.conviteId) && typeof body.aceitar === "boolean") {
      const rows = await query<{ id: number; solicitante_conta_id: number }>("SELECT id, solicitante_conta_id FROM convites WHERE id = ? AND destinatario_conta_id = ? AND status = 'pendente'", [body.conviteId, session.contaId]);
      const invite = rows[0];
      if (!invite) return Response.json({ erro: "Convite não encontrado." }, { status: 404 });
      if (!body.aceitar) {
        await execute("UPDATE convites SET status = 'recusado' WHERE id = ?", [invite.id]);
        return Response.json({ sucesso: true });
      }
      const blocks = await query<{ id: number }>("SELECT id FROM bloqueios WHERE (bloqueador_conta_id = ? AND bloqueado_conta_id = ?) OR (bloqueador_conta_id = ? AND bloqueado_conta_id = ?) LIMIT 1", [session.contaId, invite.solicitante_conta_id, invite.solicitante_conta_id, session.contaId]);
      if (blocks.length) return Response.json({ erro: "Convite não encontrado." }, { status: 404 });
      await execute("UPDATE convites SET status = 'aceito' WHERE id = ?", [invite.id]);
      await execute("INSERT INTO vinculos (sharer_conta_id, observer_conta_id, ativo) VALUES (?, ?, true) ON DUPLICATE KEY UPDATE ativo = true", [session.contaId, invite.solicitante_conta_id]);
      const reverse = await query<{ id: number }>("SELECT id FROM vinculos WHERE sharer_conta_id = ? AND observer_conta_id = ? AND ativo = true", [invite.solicitante_conta_id, session.contaId]);
      if (!reverse.length) {
        const sender = await query<{ email: string }>("SELECT email FROM contas WHERE id = ?", [invite.solicitante_conta_id]);
        if (sender[0]) await execute(`INSERT INTO convites (solicitante_conta_id, destinatario_email, destinatario_conta_id, tipo, status)
          VALUES (?, ?, ?, 'solicitacao_reciproca', 'pendente') ON DUPLICATE KEY UPDATE tipo = 'solicitacao_reciproca', status = 'pendente', atualizado_em = NOW()`, [session.contaId, sender[0].email, invite.solicitante_conta_id]);
      }
      return Response.json({ sucesso: true });
    }
    if (body.acao === "revogar" && Number.isInteger(body.vinculoId)) {
      await execute("UPDATE vinculos SET ativo = false WHERE id = ? AND sharer_conta_id = ? AND ativo = true", [body.vinculoId, session.contaId]);
      return Response.json({ sucesso: true });
    }
    return Response.json({ erro: "Ação inválida." }, { status: 400 });
  } catch {
    return Response.json({ erro: "Não foi possível processar a solicitação." }, { status: 400 });
  }
}
