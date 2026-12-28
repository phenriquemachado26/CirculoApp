import { obterSessaoMobile } from "@/lib/auth/mobileSession";
import { obterPerfilPorConta, atualizarPerfilPorConta } from "@/lib/actions/perfil";
import { verificarPermissao } from "@/lib/auth/permissoes";

export async function GET(request: Request) {
  const session = await obterSessaoMobile(request);
  if (!session) return Response.json({ erro: "Não autenticado." }, { status: 401 });
  if (!(await verificarPermissao(session.contaId, "perfil", session.papel))) {
    return Response.json({ erro: "Funcionalidade ainda não habilitada para sua conta." }, { status: 403 });
  }
  const perfil = await obterPerfilPorConta(session.contaId);
  return Response.json({ perfil });
}

export async function PUT(request: Request) {
  const session = await obterSessaoMobile(request);
  if (!session) return Response.json({ erro: "Não autenticado." }, { status: 401 });
  if (!(await verificarPermissao(session.contaId, "perfil", session.papel))) {
    return Response.json({ erro: "Funcionalidade ainda não habilitada para sua conta." }, { status: 403 });
  }
  try {
    const body = await request.json();
    const result = await atualizarPerfilPorConta(session.contaId, {
      nomeExibicao: typeof body.nomeExibicao === "string" ? body.nomeExibicao : undefined,
      apelido: typeof body.apelido === "string" ? body.apelido : undefined,
      avatarSlug: typeof body.avatarSlug === "string" ? body.avatarSlug : undefined,
    });
    if (!result.sucesso) return Response.json(result, { status: 400 });
    return Response.json(result);
  } catch {
    return Response.json({ erro: "Dados inválidos." }, { status: 400 });
  }
}
