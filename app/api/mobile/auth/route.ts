import { obterOuCriarConta } from "@/lib/auth/contas";
import { validarGoogleIdToken } from "@/lib/auth/googleIdToken";
import { assinarTokenMobile } from "@/lib/auth/mobileSession";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (typeof body.idToken !== "string") {
      return Response.json({ erro: "Credenciais inválidas." }, { status: 400 });
    }
    const identity = await validarGoogleIdToken(body.idToken);
    if (!identity) return Response.json({ erro: "Login Google inválido." }, { status: 401 });
    const conta = await obterOuCriarConta({
      googleSub: identity.sub,
      email: identity.email,
      emailVerificado: identity.emailVerified,
    });
    const token = await assinarTokenMobile({ contaId: conta.id, googleSub: conta.google_sub, papel: conta.papel });
    return Response.json({ token, contaId: conta.id, papel: conta.papel });
  } catch (error) {
    console.error("Falha ao autenticar app mobile:", error);
    return Response.json({ erro: "Não foi possível concluir o login." }, { status: 500 });
  }
}
