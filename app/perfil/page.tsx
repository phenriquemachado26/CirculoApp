import CardEmConstrucao from "@/components/CardEmConstrucao";

export default function PerfilPage() {
  return (
    <main className="flex flex-col min-h-screen">
      <section className="flex-1 flex flex-col items-center justify-center px-4 py-16">
        <div className="max-w-2xl w-full">
          <h1 className="text-3xl sm:text-4xl font-bold mb-8">Meu Perfil</h1>
          <CardEmConstrucao
            titulo="Editar Perfil"
            descricao="Configure suas informações pessoais, foto de perfil, nome de exibição e dados de contato. Suas informações são compartilhadas apenas com pessoas vinculadas que você autorizou."
            fase="Fase 2"
          />
        </div>
      </section>
    </main>
  );
}
