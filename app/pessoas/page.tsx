import AvisoAguardandoLiberacao from "@/components/AvisoAguardandoLiberacao";
import RequerLogin from "@/components/RequerLogin";
import ConviteForm from "@/components/pessoas/ConviteForm";
import { auth } from "@/auth";
import { verificarPermissao } from "@/lib/auth/permissoes";
import {
  listarConvitesRecebidos,
  listarConvitesEnviados,
  listarVinculos,
  listarBloqueados,
  responderConvite,
  solicitarNovamente,
  revogarVinculo,
  bloquearConta,
  desbloquear,
  type ConviteRecebido,
  type ConviteEnviado,
  type VinculoPessoa,
  type BloqueioItem,
} from "@/lib/actions/vinculos";
import { Check, X, RefreshCw, UserX, ShieldOff, Eye, EyeOff } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function PessoasPage() {
  const session = await auth();

  // RN-AUTH-008: sem sessão, exige login antes de qualquer conteúdo.
  if (!session || !session.user) {
    return <RequerLogin funcionalidade="Pessoas Vinculadas" />;
  }

  // Se autenticado, verificar permissão (RN-PERM-006: admin liberado na própria conta)
  const temPermissao = await verificarPermissao(
    session.user.contaId,
    "vinculos",
    session.user.papel
  );

  if (!temPermissao) {
    // RN-PERM-005: Mostrar aviso de aguardando liberação
    return <AvisoAguardandoLiberacao funcionalidade="Pessoas Vinculadas" />;
  }

  const [convitesRecebidos, convitesEnviados, vinculos, bloqueados] =
    await Promise.all([
      listarConvitesRecebidos(),
      listarConvitesEnviados(),
      listarVinculos(),
      listarBloqueados(),
    ]);

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-3xl font-bold mb-8">Pessoas Vinculadas</h1>

        <div className="mb-8 rounded-lg border border-border bg-card p-6">
          <h2 className="text-xl font-semibold mb-1">Convidar alguém</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Digite o email da pessoa. Se ela aceitar, você passa a ver a
            localização dela — e poderá autorizar que ela veja a sua também.
          </p>
          <ConviteForm />
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <SecaoConvitesRecebidos convites={convitesRecebidos} />
          <SecaoConvitesEnviados convites={convitesEnviados} />
          <SecaoVinculos
            titulo="Quem me vê"
            descricao="Pessoas autorizadas a ver sua localização. Você pode parar de compartilhar a qualquer momento."
            pessoas={vinculos.meVeem}
            permitirRevogar
          />
          <SecaoVinculos
            titulo="Quem eu vejo"
            descricao="Pessoas que autorizaram você a ver a localização delas."
            pessoas={vinculos.vejo}
            permitirRevogar={false}
          />
        </div>

        <div className="mt-8">
          <SecaoBloqueados bloqueados={bloqueados} />
        </div>
      </div>
    </div>
  );
}

function SecaoConvitesRecebidos({ convites }: { convites: ConviteRecebido[] }) {
  return (
    <div className="rounded-lg border border-border bg-card p-6">
      <h2 className="text-xl font-semibold mb-4">Convites recebidos</h2>
      {convites.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum convite pendente.</p>
      ) : (
        <ul className="space-y-3">
          {convites.map((convite) => (
            <li
              key={convite.id}
              className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 p-3"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">{convite.solicitanteNome}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {convite.solicitanteEmail}
                  {convite.tipo === "solicitacao_reciproca" &&
                    " · quer ver sua localização de volta"}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <form
                  action={async () => {
                    "use server";
                    await responderConvite(convite.id, true);
                  }}
                >
                  <button
                    type="submit"
                    aria-label="Aceitar convite"
                    title="Aceitar"
                    className="inline-flex items-center justify-center rounded-lg bg-accent p-2 text-white hover:bg-accent/90"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                </form>
                <form
                  action={async () => {
                    "use server";
                    await responderConvite(convite.id, false);
                  }}
                >
                  <button
                    type="submit"
                    aria-label="Recusar convite"
                    title="Recusar"
                    className="inline-flex items-center justify-center rounded-lg bg-destructive/80 p-2 text-white hover:bg-destructive"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SecaoConvitesEnviados({ convites }: { convites: ConviteEnviado[] }) {
  return (
    <div className="rounded-lg border border-border bg-card p-6">
      <h2 className="text-xl font-semibold mb-4">Convites enviados</h2>
      {convites.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum convite enviado.</p>
      ) : (
        <ul className="space-y-3">
          {convites.map((convite) => (
            <li
              key={convite.id}
              className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 p-3"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">{convite.destinatarioEmail}</p>
                <p className="text-xs text-muted-foreground">
                  {convite.status === "pendente"
                    ? "Aguardando resposta"
                    : "Recusado"}
                </p>
              </div>
              {convite.status === "recusado" && (
                <form
                  action={async () => {
                    "use server";
                    await solicitarNovamente(convite.id);
                  }}
                >
                  <button
                    type="submit"
                    aria-label="Solicitar novamente"
                    title="Solicitar novamente"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Solicitar de novo
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SecaoVinculos({
  titulo,
  descricao,
  pessoas,
  permitirRevogar,
}: {
  titulo: string;
  descricao: string;
  pessoas: VinculoPessoa[];
  permitirRevogar: boolean;
}) {
  const Icone = permitirRevogar ? Eye : EyeOff;
  return (
    <div className="rounded-lg border border-border bg-card p-6">
      <h2 className="text-xl font-semibold mb-1">{titulo}</h2>
      <p className="mb-4 text-sm text-muted-foreground">{descricao}</p>
      {pessoas.length === 0 ? (
        <p className="text-sm text-muted-foreground">Ninguém por aqui ainda.</p>
      ) : (
        <ul className="space-y-3">
          {pessoas.map((pessoa) => (
            <li
              key={pessoa.vinculoId}
              className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 p-3"
            >
              <div className="flex min-w-0 items-center gap-2">
                <Icone className="h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                  <p className="truncate font-medium">{pessoa.nome}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {pessoa.email}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                {permitirRevogar && (
                  <form
                    action={async () => {
                      "use server";
                      await revogarVinculo(pessoa.vinculoId);
                    }}
                  >
                    <button
                      type="submit"
                      aria-label="Parar de compartilhar"
                      title="Parar de compartilhar"
                      className="inline-flex items-center justify-center rounded-lg border border-border p-2 hover:bg-muted"
                    >
                      <UserX className="h-4 w-4" />
                    </button>
                  </form>
                )}
                <form
                  action={async () => {
                    "use server";
                    await bloquearConta(pessoa.contaId);
                  }}
                >
                  <button
                    type="submit"
                    aria-label="Bloquear"
                    title="Bloquear"
                    className="inline-flex items-center justify-center rounded-lg border border-destructive/30 p-2 text-destructive hover:bg-destructive/10"
                  >
                    <ShieldOff className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SecaoBloqueados({ bloqueados }: { bloqueados: BloqueioItem[] }) {
  if (bloqueados.length === 0) {
    return null;
  }

  return (
    <div className="rounded-lg border border-border bg-card p-6">
      <h2 className="text-xl font-semibold mb-4">Contas bloqueadas</h2>
      <ul className="space-y-3">
        {bloqueados.map((bloqueio) => (
          <li
            key={bloqueio.bloqueioId}
            className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 p-3"
          >
            <div className="min-w-0">
              <p className="truncate font-medium">{bloqueio.nome}</p>
              <p className="truncate text-xs text-muted-foreground">
                {bloqueio.email}
              </p>
            </div>
            <form
              action={async () => {
                "use server";
                await desbloquear(bloqueio.bloqueioId);
              }}
            >
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
              >
                Desbloquear
              </button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
