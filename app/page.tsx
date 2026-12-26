import Link from "next/link";
import { MapPin, LogOut } from "lucide-react";
import { auth, signOut, signIn } from "@/auth";

export default async function Home() {
  const session = await auth();
  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="flex-1 flex flex-col items-center justify-center px-4 py-16 sm:py-24">
        <div className="text-center max-w-2xl mx-auto space-y-8">
          {/* Logo e Título */}
          <div className="space-y-4">
            <div className="flex justify-center">
              <div className="rounded-lg bg-accent/10 p-4">
                <MapPin className="h-12 w-12 text-accent" />
              </div>
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
              CírculoApp
            </h1>
            <p className="text-xl sm:text-2xl text-accent font-semibold">
              Conectando pessoas, aproximando famílias
            </p>
          </div>

          {/* Descrição */}
          <div className="space-y-4 text-muted-foreground">
            <p className="text-base sm:text-lg leading-relaxed">
              CírculoApp é uma aplicação de compartilhamento voluntário de
              localização entre pessoas de confiança, com consentimento mútuo.
            </p>
            <p className="text-base sm:text-lg leading-relaxed font-semibold text-foreground">
              Não é um serviço de emergência. É uma forma segura e privada de
              manter seus entes queridos próximos.
            </p>
          </div>

          {/* Autenticação */}
          <div className="pt-4">
            {session && session.user ? (
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-accent/10 border border-accent/30">
                  <p className="text-sm text-muted-foreground mb-2">
                    Conectado como:
                  </p>
                  <p className="font-semibold text-foreground">
                    {session.user.email}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Papel: <span className="font-medium">{session.user.papel}</span>
                  </p>
                </div>
                <form
                  action={async () => {
                    "use server";
                    await signOut();
                  }}
                >
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-destructive/80 hover:bg-destructive text-white px-8 py-3 font-semibold transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    Sair
                  </button>
                </form>
              </div>
            ) : (
              <form
                action={async () => {
                  "use server";
                  await signIn("google");
                }}
              >
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-lg bg-accent text-white px-8 py-3 font-semibold hover:bg-accent/90 transition-colors"
                >
                  Entrar com Google
                </button>
              </form>
            )}
          </div>

          {/* Links Demonstrativos */}
          <div className="pt-8 border-t border-border">
            <p className="text-sm text-muted-foreground mb-6">
              Navegue pela demonstração (nenhuma funcionalidade real nesta
              fase):
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Link
                href="/mapa"
                className="inline-flex items-center justify-center rounded-lg border border-border bg-card hover:bg-muted px-6 py-3 font-medium transition-colors"
              >
                Ver Mapa
              </Link>
              <Link
                href="/pessoas"
                className="inline-flex items-center justify-center rounded-lg border border-border bg-card hover:bg-muted px-6 py-3 font-medium transition-colors"
              >
                Pessoas Vinculadas
              </Link>
              <Link
                href="/perfil"
                className="inline-flex items-center justify-center rounded-lg border border-border bg-card hover:bg-muted px-6 py-3 font-medium transition-colors"
              >
                Meu Perfil
              </Link>
              <Link
                href="/configuracoes"
                className="inline-flex items-center justify-center rounded-lg border border-border bg-card hover:bg-muted px-6 py-3 font-medium transition-colors"
              >
                Configurações
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 px-4 text-center text-sm text-muted-foreground">
        <p>
          © 2024–2025 CírculoApp. Privacidade e segurança são prioridades.
        </p>
      </footer>
    </div>
  );
}
