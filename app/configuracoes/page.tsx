import { auth } from "@/auth";
import { listarTodasContas, atualizarPermissao } from "@/lib/actions/permissoes";
import { Funcionalidade } from "@/lib/auth/permissoes";
import RequerLogin from "@/components/RequerLogin";
import { AlertCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ConfiguracoesPage() {
  const session = await auth();

  // RN-AUTH-008: sem sessão, exige login antes de qualquer conteúdo.
  if (!session || !session.user) {
    return <RequerLogin funcionalidade="Configurações" />;
  }

  // Se autenticado mas não admin, mostra mensagem de acesso restrito
  if (session.user.papel !== "admin") {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center px-4 py-8 sm:px-6">
        <div className="max-w-2xl w-full">
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-8 text-center">
            <div className="flex justify-center mb-4">
              <div className="rounded-lg bg-destructive/15 p-4">
                <AlertCircle className="h-8 w-8 text-destructive" />
              </div>
            </div>
            <h2 className="text-2xl font-semibold mb-2 text-destructive">
              Acesso Restrito
            </h2>
            <p className="text-destructive/90">
              Apenas administradores podem acessar as configurações.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Admin: listar TODAS as contas (RN-PERM-008 — sem exceção, não só as
  // que ainda têm alguma permissão pendente).
  let contas: any[] = [];
  try {
    contas = await listarTodasContas();
  } catch (err) {
    console.error("Erro ao listar contas:", err);
  }

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto w-full">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Configurações</h1>
          <p className="text-muted-foreground">
            Gerencie permissões de usuários e visualize auditorias do sistema.
          </p>
        </div>

        {/* Painel de Permissões */}
        <div className="rounded-lg border border-border bg-card p-6 mb-8">
          <h2 className="text-2xl font-semibold mb-6">Gerenciar Permissões</h2>

          {contas.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              Nenhuma conta cadastrada ainda.
            </p>
          ) : (
            <div className="space-y-6">
              {contas.map((conta: any) => {
                const pendente = conta.permissoes?.some(
                  (p: any) => !p.habilitada
                );
                return (
                <div
                  key={conta.id}
                  className="border-t border-border pt-6 first:border-t-0 first:pt-0"
                >
                  <div className="mb-4 flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-lg">{conta.email}</h3>
                    {pendente && (
                      <span className="rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-medium text-yellow-800 dark:bg-yellow-950 dark:text-yellow-200">
                        Aguardando liberação
                      </span>
                    )}
                    <p className="text-sm text-muted-foreground">
                      ID: {conta.id} • Criado em:{" "}
                      {new Date(conta.criado_em).toLocaleDateString("pt-BR")}
                    </p>
                  </div>

                  {/* Permissões desta conta, organizadas em grid */}
                  <div className="grid gap-3 sm:grid-cols-3">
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
                );
              })}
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
    </div>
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
      className="flex flex-col gap-2 rounded-lg bg-muted/50 p-3"
    >
      <div>
        <label className="font-medium capitalize">{funcionalidade}</label>
        <p className="text-xs text-muted-foreground">
          Atualmente: {habilitada ? "habilitada" : "desabilitada"}
        </p>
      </div>

      <button
        type="submit"
        name="habilitada"
        value={(!habilitada).toString()}
        className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
          habilitada
            ? "bg-destructive/80 hover:bg-destructive text-white"
            : "bg-accent hover:bg-accent/90 text-white"
        }`}
      >
        {habilitada ? "Desabilitar" : "Habilitar"}
      </button>
    </form>
  );
}
