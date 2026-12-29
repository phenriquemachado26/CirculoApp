import { execute, query } from "@/lib/db";
import { verificarPermissao } from "@/lib/auth/permissoes";
import { obterSessaoMobile } from "@/lib/auth/mobileSession";

export async function GET(request: Request) {
  const session = await obterSessaoMobile(request);
  if (!session) return Response.json({ erro: "Não autenticado." }, { status: 401 });
  if (!(await verificarPermissao(session.contaId, "mapa", session.papel))) return Response.json({ erro: "Funcionalidade ainda não habilitada para sua conta." }, { status: 403 });
  const [minha, selfProfiles, visiveis] = await Promise.all([
    query<{ latitude: number; longitude: number; atualizadoEm: string }>("SELECT l.latitude, l.longitude, l.atualizado_em AS atualizadoEm FROM localizacoes l WHERE l.conta_id = ?", [session.contaId]),
    query<{ nome: string; avatarSlug: string | null }>("SELECT COALESCE(NULLIF(p.apelido, ''), NULLIF(p.nome_exibicao, ''), co.email) AS nome, p.avatar_slug AS avatarSlug FROM contas co LEFT JOIN perfis p ON p.conta_id = co.id WHERE co.id = ?", [session.contaId]),
    query<{ contaId: number; nome: string; avatarSlug: string | null; latitude: number; longitude: number; atualizadoEm: string }>(
      `SELECT co.id AS contaId, COALESCE(NULLIF(p.apelido, ''), NULLIF(p.nome_exibicao, ''), co.email) AS nome,
              p.avatar_slug AS avatarSlug,
              l.latitude, l.longitude, l.atualizado_em AS atualizadoEm
       FROM vinculos v JOIN localizacoes l ON l.conta_id = v.sharer_conta_id
       JOIN contas co ON co.id = v.sharer_conta_id LEFT JOIN perfis p ON p.conta_id = co.id
       WHERE v.observer_conta_id = ? AND v.ativo = true ORDER BY l.atualizado_em DESC`, [session.contaId])
  ]);
  const selfProfile = selfProfiles[0];
  return Response.json({ minha: minha[0] ? { ...minha[0], ...selfProfile } : null, visiveis });
}

export async function PUT(request: Request) {
  const session = await obterSessaoMobile(request);
  if (!session) return Response.json({ erro: "Não autenticado." }, { status: 401 });
  if (!(await verificarPermissao(session.contaId, "mapa", session.papel))) return Response.json({ erro: "Funcionalidade ainda não habilitada para sua conta." }, { status: 403 });
  try {
    const body = await request.json();
    const { latitude, longitude, precisao } = body;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180 || (precisao != null && (!Number.isFinite(precisao) || precisao < 0))) {
      return Response.json({ erro: "Coordenadas inválidas." }, { status: 400 });
    }
    await execute(`INSERT INTO localizacoes (conta_id, latitude, longitude, precisao) VALUES (?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE latitude = VALUES(latitude), longitude = VALUES(longitude), precisao = VALUES(precisao), atualizado_em = NOW()`,
      [session.contaId, latitude, longitude, precisao ?? null]);
    return Response.json({ sucesso: true });
  } catch {
    return Response.json({ erro: "Dados inválidos." }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const session = await obterSessaoMobile(request);
  if (!session) return Response.json({ erro: "Não autenticado." }, { status: 401 });
  await execute("DELETE FROM localizacoes WHERE conta_id = ?", [session.contaId]);
  return Response.json({ sucesso: true });
}
