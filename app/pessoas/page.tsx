import CardEmConstrucao from "@/components/CardEmConstrucao";
import AvisoAguardandoLiberacao from "@/components/AvisoAguardandoLiberacao";
import { auth } from "@/auth";
import { verificarPermissao } from "@/lib/auth/permissoes";

export const dynamic = "force-dynamic";

export default async function PessoasPage() {
  const session = await auth();

  // Se não autenticado, mostra o shell demonstrativo (Fase 1)
  if (!session || !session.user) {
    return (
      <main className="flex flex-col min-h-screen">
        <section className="flex-1 flex flex-col items-center justify-center px-4 py-16">
          <div className="max-w-2xl w-full">
            <h1 className="text-3xl sm:text-4xl font-bold mb-8">
              Pessoas Vinculadas
            </h1>
            <CardEmConstrucao
              titulo="Gerenciar Vínculos"
              descricao="Visualize e gerencie sua rede de pessoas vinculadas. Convide novos membros, aceite convites e configure quem pode visualizar sua localização. Cada vínculo é direcional e requer consentimento mútuo."
              fase="Fase 2–4"
            />
          </div>
        </section>
      </main>
    );
  }

  // Se autenticado, verificar permissão
  const temPermissao = await verificarPermissao(session.user.contaId, "vinculos");

  if (!temPermissao) {
    // RN-PERM-005: Mostrar aviso de aguardando liberação
    return <AvisoAguardandoLiberacao funcionalidade="Pessoas Vinculadas" />;
  }

  // Permissão liberada: mostrar o shell (ainda em construção)
  return (
    <main className="flex flex-col min-h-screen">
      <section className="flex-1 flex flex-col items-center justify-center px-4 py-16">
        <div className="max-w-2xl w-full">
          <h1 className="text-3xl sm:text-4xl font-bold mb-8">
            Pessoas Vinculadas
          </h1>
          <CardEmConstrucao
            titulo="Gerenciar Vínculos"
            descricao="Visualize e gerencie sua rede de pessoas vinculadas. Convide novos membros, aceite convites e configure quem pode visualizar sua localização. Cada vínculo é direcional e requer consentimento mútuo."
            fase="Fase 2–4"
          />
        </div>
      </section>
    </main>
  );
}
