import Link from "next/link";
import RequerLogin from "@/components/RequerLogin";
import { auth } from "@/auth";
import { listarPermissoes, type Funcionalidade } from "@/lib/auth/permissoes";
import { obterPerfil } from "@/lib/actions/perfil";
import { obterResumoConta } from "@/lib/actions/dashboard";
import { obterEstatisticasSistema } from "@/lib/actions/permissoes";
import { listarVinculos, contarConvitesPendentes } from "@/lib/actions/vinculos";
import {
  CheckCircle2,
  Clock,
  Users2,
  ShieldCheck,
  Hourglass,
  Eye,
  EyeOff,
  Mail,
} from "lucide-react";

export const dynamic = "force-dynamic";

const ROTULOS_FUNCIONALIDADE: Record<Funcionalidade, string> = {
  perfil: "Meu Perfil",
  vinculos: "Pessoas Vinculadas",
  mapa: "Mapa",
};

export default async function VisaoGeralPage() {
  const session = await auth();

  // RN-AUTH-008: sem sessão, exige login antes de qualquer conteúdo.
  if (!session || !session.user) {
    return <RequerLogin funcionalidade="Visão Geral" />;
  }

  const [conta, permissoes, perfil, vinculos, convitesPendentes] =
    await Promise.all([
      obterResumoConta(),
      listarPermissoes(session.user.contaId),
      obterPerfil(),
      listarVinculos(),
      contarConvitesPendentes(),
    ]);

  const perfilPreenchido = Boolean(
    perfil?.nome_exibicao || perfil?.apelido || perfil?.avatar_slug
  );

  const estatisticas =
    session.user.papel === "admin" ? await obterEstatisticasSistema() : null;

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Visão Geral</h1>
          <p className="text-muted-foreground">
            Indicadores reais da sua conta no CírculoApp.
          </p>
        </div>

        {/* Conta */}
        <div className="rounded-lg border border-border bg-card p-6">
          <h2 className="text-xl font-semibold mb-4">Conta</h2>
          <dl className="grid gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-sm text-muted-foreground">Email</dt>
              <dd className="font-medium">{conta.email}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Papel</dt>
              <dd className="font-medium">
                {conta.papel === "admin" ? "Administrador" : "Usuário"}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Conta criada em</dt>
              <dd className="font-medium">
                {new Date(conta.criadoEm).toLocaleDateString("pt-BR")}
              </dd>
            </div>
          </dl>
        </div>

        {/* Permissões */}
        <div className="rounded-lg border border-border bg-card p-6">
          <h2 className="text-xl font-semibold mb-4">Funcionalidades</h2>
          <div className="space-y-3">
            {permissoes.map((p) => (
              <div
                key={p.funcionalidade}
                className="flex items-center justify-between rounded-lg bg-muted/50 p-3"
              >
                <span className="font-medium">
                  {ROTULOS_FUNCIONALIDADE[p.funcionalidade]}
                </span>
                {p.habilitada ? (
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-accent">
                    <CheckCircle2 className="h-4 w-4" />
                    Habilitada
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    Aguardando liberação
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Perfil */}
        <div className="rounded-lg border border-border bg-card p-6">
          <h2 className="text-xl font-semibold mb-4">Perfil</h2>
          <div className="flex items-center gap-2">
            {perfilPreenchido ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-accent" />
                <span>Seu perfil já tem dados preenchidos.</span>
              </>
            ) : (
              <>
                <Clock className="h-5 w-5 text-muted-foreground" />
                <span className="text-muted-foreground">
                  Você ainda não preencheu nome de exibição, apelido ou avatar.
                </span>
              </>
            )}
          </div>
        </div>

        {/* Vínculos */}
        <div className="rounded-lg border border-border bg-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Pessoas Vinculadas</h2>
            <Link
              href="/pessoas"
              className="text-sm font-medium text-accent hover:underline"
            >
              Ver tudo
            </Link>
          </div>
          <dl className="grid gap-4 sm:grid-cols-3">
            <div className="flex items-center gap-3">
              <Mail className="h-6 w-6 text-accent" />
              <div>
                <dt className="text-sm text-muted-foreground">
                  Convites pendentes
                </dt>
                <dd className="text-lg font-semibold">{convitesPendentes}</dd>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Eye className="h-6 w-6 text-accent" />
              <div>
                <dt className="text-sm text-muted-foreground">Quem me vê</dt>
                <dd className="text-lg font-semibold">
                  {vinculos.meVeem.length}
                </dd>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <EyeOff className="h-6 w-6 text-accent" />
              <div>
                <dt className="text-sm text-muted-foreground">Quem eu vejo</dt>
                <dd className="text-lg font-semibold">{vinculos.vejo.length}</dd>
              </div>
            </div>
          </dl>
        </div>

        {/* Indicadores do sistema (admin) */}
        {estatisticas && (
          <div className="rounded-lg border border-border bg-card p-6">
            <h2 className="text-xl font-semibold mb-4">Sistema (admin)</h2>
            <dl className="grid gap-4 sm:grid-cols-3">
              <div className="flex items-center gap-3">
                <Users2 className="h-6 w-6 text-accent" />
                <div>
                  <dt className="text-sm text-muted-foreground">Contas no sistema</dt>
                  <dd className="text-lg font-semibold">{estatisticas.totalContas}</dd>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Hourglass className="h-6 w-6 text-accent" />
                <div>
                  <dt className="text-sm text-muted-foreground">
                    Com permissão pendente
                  </dt>
                  <dd className="text-lg font-semibold">
                    {estatisticas.totalContasComPendencia}
                  </dd>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-6 w-6 text-accent" />
                <div>
                  <dt className="text-sm text-muted-foreground">Administradores</dt>
                  <dd className="text-lg font-semibold">{estatisticas.totalAdmins}</dd>
                </div>
              </div>
            </dl>
          </div>
        )}
      </div>
    </div>
  );
}
