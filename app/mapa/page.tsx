import CardEmConstrucao from "@/components/CardEmConstrucao";

export default function MapaPage() {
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
