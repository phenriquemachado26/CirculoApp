import { query } from "@/lib/db";
import { verificarPermissao } from "@/lib/auth/permissoes";
import { obterSessaoMobile } from "@/lib/auth/mobileSession";

const RETENCAO_HISTORICO_DIAS = 7;

export async function GET(request: Request) {
  const session = await obterSessaoMobile(request);
  if (!session) return Response.json({ erro: "Não autenticado." }, { status: 401 });
  if (!(await verificarPermissao(session.contaId, "mapa", session.papel))) return Response.json({ erro: "Funcionalidade ainda não habilitada para sua conta." }, { status: 403 });

  const url = new URL(request.url);
  const contaId = Number(url.searchParams.get("contaId"));
  const inicio = new Date(url.searchParams.get("inicio") ?? "");
  const fim = new Date(url.searchParams.get("fim") ?? "");
  const agora = Date.now();
  if (!Number.isSafeInteger(contaId) || contaId < 1 || !Number.isFinite(inicio.getTime()) || !Number.isFinite(fim.getTime()) || inicio >= fim || inicio.getTime() < agora - RETENCAO_HISTORICO_DIAS * 86_400_000 || fim.getTime() > agora + 60_000) {
    return Response.json({ erro: "Selecione uma pessoa e um período dos últimos sete dias." }, { status: 400 });
  }

  const pessoas = await query<{ contaId: number; nome: string; avatarSlug: string | null }>(
    `SELECT co.id AS contaId, COALESCE(NULLIF(p.apelido, ''), NULLIF(p.nome_exibicao, ''), co.email) AS nome, p.avatar_slug AS avatarSlug
     FROM vinculos v JOIN contas co ON co.id = v.sharer_conta_id LEFT JOIN perfis p ON p.conta_id = co.id
     WHERE v.observer_conta_id = ? AND v.sharer_conta_id = ? AND v.ativo = true LIMIT 1`,
    [session.contaId, contaId],
  );
  const pessoa = pessoas[0];
  if (!pessoa) return Response.json({ erro: "Pessoa não encontrada entre os compartilhamentos ativos." }, { status: 404 });

  const linhasPontos = await query<{ latitude: number | string; longitude: number | string; precisao: number | string | null; registradoEm: string }>(
    `SELECT latitude, longitude, precisao, registrado_em AS registradoEm
     FROM localizacao_historico
     WHERE conta_id = ? AND registrado_em >= ? AND registrado_em <= ?
     ORDER BY registrado_em ASC LIMIT 5000`,
    [contaId, inicio, fim],
  );
  const pontos = linhasPontos.map((ponto) => ({
    ...ponto,
    latitude: Number(ponto.latitude),
    longitude: Number(ponto.longitude),
    precisao: ponto.precisao == null ? null : Number(ponto.precisao),
  }));
  return Response.json({ pessoa, pontos });
}
