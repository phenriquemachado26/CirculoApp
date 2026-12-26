import AvisoAguardandoLiberacao from "@/components/AvisoAguardandoLiberacao";
import RequerLogin from "@/components/RequerLogin";
import CompartilharLocalizacao from "@/components/mapa/CompartilharLocalizacao";
import MapaVinculosClient from "@/components/mapa/MapaVinculosClient";
import { auth } from "@/auth";
import { verificarPermissao } from "@/lib/auth/permissoes";
import {
  minhaLocalizacaoAtual,
  listarLocalizacoesVisiveis,
} from "@/lib/actions/localizacao";

export const dynamic = "force-dynamic";

export default async function MapaPage() {
  const session = await auth();

  // RN-AUTH-008: sem sessão, exige login antes de qualquer conteúdo.
  if (!session || !session.user) {
    return <RequerLogin funcionalidade="Mapa" />;
  }

  // Se autenticado, verificar permissão (RN-PERM-006: admin liberado na própria conta)
  const temPermissao = await verificarPermissao(
    session.user.contaId,
    "mapa",
    session.user.papel
  );

  if (!temPermissao) {
    // RN-PERM-005: Mostrar aviso de aguardando liberação
    return <AvisoAguardandoLiberacao funcionalidade="Mapa" />;
  }

  const [minhaLocalizacao, pessoasVisiveis] = await Promise.all([
    minhaLocalizacaoAtual(),
    listarLocalizacoesVisiveis(),
  ]);

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Mapa</h1>
          <p className="text-muted-foreground">
            Compartilhamento voluntário de localização com quem tem vínculo
            ativo com você — só a última posição conhecida, sem histórico de
            trajetos.
          </p>
        </div>

        <CompartilharLocalizacao
          compartilhandoInicial={minhaLocalizacao.compartilhando}
          atualizadoEmInicial={minhaLocalizacao.atualizadoEm}
        />

        <MapaVinculosClient pessoasIniciais={pessoasVisiveis} />
      </div>
    </div>
  );
}
