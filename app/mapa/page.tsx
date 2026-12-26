import CardEmConstrucao from "@/components/CardEmConstrucao";
import AvisoAguardandoLiberacao from "@/components/AvisoAguardandoLiberacao";
import { auth } from "@/auth";
import { verificarPermissao } from "@/lib/auth/permissoes";

export const dynamic = "force-dynamic";

export default async function MapaPage() {
  const session = await auth();

  // Se não autenticado, mostra o shell demonstrativo (Fase 1)
  if (!session || !session.user) {
    return (
      <main className="flex flex-col min-h-screen">
        <section className="flex-1 flex flex-col items-center justify-center px-4 py-16">
          <div className="max-w-2xl w-full">
            <h1 className="text-3xl sm:text-4xl font-bold mb-8">Mapa</h1>
            <CardEmConstrucao
              titulo="Mapa de Localização"
              descricao="Visualize a localização em tempo real de pessoas vinculadas no seu círculo de confiança. Esta funcionalidade será desenvolvida com o suporte a mapas interativos e atualizações em tempo real."
              fase="Fase 5"
            />
          </div>
        </section>
      </main>
    );
  }

  // Se autenticado, verificar permissão
  const temPermissao = await verificarPermissao(session.user.contaId, "mapa");

  if (!temPermissao) {
    // RN-PERM-005: Mostrar aviso de aguardando liberação
    return <AvisoAguardandoLiberacao funcionalidade="Mapa" />;
  }

  // Permissão liberada: mostrar o shell (ainda em construção, dado real vem na Fase 5)
  return (
    <main className="flex flex-col min-h-screen">
      <section className="flex-1 flex flex-col items-center justify-center px-4 py-16">
        <div className="max-w-2xl w-full">
          <h1 className="text-3xl sm:text-4xl font-bold mb-8">Mapa</h1>
          <CardEmConstrucao
            titulo="Mapa de Localização"
            descricao="Visualize a localização em tempo real de pessoas vinculadas no seu círculo de confiança. Esta funcionalidade será desenvolvida com o suporte a mapas interativos e atualizações em tempo real."
            fase="Fase 5"
          />
        </div>
      </section>
    </main>
  );
}
