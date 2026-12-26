import CardEmConstrucao from "@/components/CardEmConstrucao";

export default function PessoasPage() {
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
