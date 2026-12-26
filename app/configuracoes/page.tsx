import { auth } from "@/auth";
import { listarContasPendentes, atualizarPermissao } from "@/lib/actions/permissoes";
import { Funcionalidade } from "@/lib/auth/permissoes";
import { AlertCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ConfiguracoesPage() {
  const session = await auth();

  // Se não autenticado, mostra mensagem de acesso restrito
  if (!session || !session.user) {
    return (
      <main className="flex flex-col min-h-screen">
        <section className="flex-1 flex flex-col items-center justify-center px-4 py-16">
          <div className="max-w-2xl w-full">
            <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-950 dark:border-red-800 p-8 text-center">
              <div className="flex justify-center mb-4">
                <div className="rounded-lg bg-red-100 dark:bg-red-900 p-4">
                  <AlertCircle className="h-8 w-8 text-red-600 dark:text-red-400" />
                </div>
              </div>
              <h2 className="text-2xl font-semibold mb-2 text-red-900 dark:text-red-100">
                Acesso Restrito
              </h2>
              <p className="text-red-800 dark:text-red-200">
                Apenas administradores podem acessar as configurações.
              </p>
            </div>
          </div>
        </section>
      </main>
    );
  }

  // Se autenticado mas não admin, mostra mensagem de acesso restrito
  if (session.user.papel !== "admin") {
    return (
      <main className="flex flex-col min-h-screen">
        <section className="flex-1 flex flex-col items-center justify-center px-4 py-16">
          <div className="max-w-2xl w-full">
            <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-950 dark:border-red-800 p-8 text-center">
              <div className="flex justify-center mb-4">
                <div className="rounded-lg bg-red-100 dark:bg-red-900 p-4">
                  <AlertCircle className="h-8 w-8 text-red-600 dark:text-red-400" />
                </div>
              </div>
              <h2 className="text-2xl font-semibold mb-2 text-red-900 dark:text-red-100">
                Acesso Restrito
              </h2>
              <p className="text-red-800 dark:text-red-200">
                Apenas administradores podem acessar as configurações.
              </p>
            </div>
          </div>
        </section>
      </main>
    );
  }

  // Admin: listar contas com permissões pendentes
  let contasPendentes: any[] = [];
  try {
    contasPendentes = await listarContasPendentes();
  } catch (err) {
    console.error("Erro ao listar contas pendentes:", err);
  }

  return (
    <main className="flex flex-col min-h-screen bg-background">
      <section className="flex-1 flex flex-col px-4 py-16">
        <div className="max-w-4xl mx-auto w-full">
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-2">Configurações</h1>
            <p className="text-muted-foreground">
              Gerencie permissões de usuários e visualize auditorias do sistema.
            </p>
          </div>

          {/* Painel de Permissões */}
          <div className="rounded-lg border border-border bg-card p-6 mb-8">
            <h2 className="text-2xl font-semibold mb-6">Gerenciar Permissões</h2>

            {contasPendentes.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                Nenhuma conta com permissões pendentes.
              </p>
            ) : (
              <div className="space-y-6">
                {contasPendentes.map((conta: any) => (
                  <div
                    key={conta.id}
                    className="border-t border-border pt-6 first:border-t-0 first:pt-0"
                  >
                    <div className="mb-4">
                      <h3 className="font-semibold text-lg">{conta.email}</h3>
                      <p className="text-sm text-muted-foreground">
                        ID: {conta.id} • Criado em:{" "}
                        {new Date(conta.criado_em).toLocaleDateString("pt-BR")}
                      </p>
                    </div>

                    {/* Permissões desta conta */}
                    <div className="space-y-3">
                      {conta.permissoes && conta.permissoes.map((perm: any) => (
                        <PermissaoToggle
                          key={perm.id}
                          contaId={conta.id}
                          funcionalidade={perm.funcionalidade}
                          habilitada={perm.habilitada}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Nota sobre auditoria */}
          <div className="rounded-lg border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
            <p>
              Todas as mudanças de permissão são registradas em auditoria. Use
              `scripts/provisionar-admin.mjs` para promover um usuário a
              administrador.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

/**
 * Componente interno para toggle de permissão.
 * Chama Server Action para atualizar e revalidar.
 */
function PermissaoToggle({
  contaId,
  funcionalidade,
  habilitada,
}: {
  contaId: number;
  funcionalidade: Funcionalidade;
  habilitada: boolean;
}) {
  return (
    <form
      action={async (formData) => {
        "use server";
        const novoEstado = formData.get("habilitada") === "true";
        await atualizarPermissao(
          contaId,
          funcionalidade as Funcionalidade,
          novoEstado
        );
      }}
      className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
    >
      <div>
        <label className="font-medium capitalize">{funcionalidade}</label>
        <p className="text-xs text-muted-foreground">
          Atualmente: {habilitada ? "habilitada" : "desabilitada"}
        </p>
      </div>

      <div className="flex gap-2">
        <button
          type="submit"
          name="habilitada"
          value={(!habilitada).toString()}
          className={`px-4 py-2 rounded-lg font-medium transition-colors text-sm ${
            habilitada
              ? "bg-red-500 hover:bg-red-600 text-white"
              : "bg-green-500 hover:bg-green-600 text-white"
          }`}
        >
          {habilitada ? "Desabilitar" : "Habilitar"}
        </button>
      </div>
    </form>
  );
}
