import CardEmConstrucao from "@/components/CardEmConstrucao";

export default function ConfiguracoesPage() {
  return (
    <main className="flex flex-col min-h-screen">
      <section className="flex-1 flex flex-col items-center justify-center px-4 py-16">
        <div className="max-w-2xl w-full">
          <h1 className="text-3xl sm:text-4xl font-bold mb-8">Configurações</h1>
          <CardEmConstrucao
            titulo="Painel Administrativo"
            descricao="Gerencie permissões de usuários, visualize logs de auditoria e configure preferências globais do sistema. Esta página é acessível apenas para administradores."
            fase="Fase 2–3"
          />
        </div>
      </section>
    </main>
  );
}
