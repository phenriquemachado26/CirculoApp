import RequerLogin from "@/components/RequerLogin";
import AvisoAguardandoLiberacao from "@/components/AvisoAguardandoLiberacao";
import PerfilForm from "@/components/PerfilForm";
import { auth } from "@/auth";
import { verificarPermissao } from "@/lib/auth/permissoes";
import { obterPerfil } from "@/lib/actions/perfil";

export const dynamic = "force-dynamic";

export default async function PerfilPage() {
  const session = await auth();

  // RN-AUTH-008: sem sessão, exige login antes de qualquer conteúdo.
  if (!session || !session.user) {
    return <RequerLogin funcionalidade="Meu perfil" />;
  }

  // RN-PERM-006: admin tem a permissão liberada automaticamente para a
  // própria conta.
  const temPermissao = await verificarPermissao(
    session.user.contaId,
    "perfil",
    session.user.papel
  );

  if (!temPermissao) {
    // RN-PERM-005: Mostrar aviso de aguardando liberação
    return <AvisoAguardandoLiberacao funcionalidade="Meu Perfil" />;
  }

  const perfil = await obterPerfil();

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold mb-8">Meu Perfil</h1>
        <PerfilForm
            email={session.user.email ?? ""}
            valoresIniciais={{
              // Perfil ainda não existe (nunca foi salvo): usar o nome real
              // da conta Google como padrão. Se já existe e o campo está
              // vazio, foi uma escolha do usuário — não reimpor o nome.
              nomeExibicao: perfil
                ? perfil.nome_exibicao
                : session.user.name ?? null,
              apelido: perfil?.apelido ?? null,
              avatarSlug: perfil?.avatar_slug ?? null,
            }}
          />
      </div>
    </div>
  );
}
