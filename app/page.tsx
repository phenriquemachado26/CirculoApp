import { MapPin, LogOut } from "lucide-react";
import { auth, signOut, signIn } from "@/auth";

export default async function Home() {
  const session = await auth();

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Painel de marca */}
      <section className="flex flex-col justify-between gap-12 bg-muted px-8 py-12 text-foreground sm:px-12 sm:py-16">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-accent p-2">
            <MapPin className="h-6 w-6 text-accent-foreground" />
          </div>
          <span className="text-xl font-bold">CírculoApp</span>
        </div>

        <div className="space-y-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-accent">
            Compartilhe com quem você confia
          </p>
          <h1 className="text-4xl font-bold leading-tight sm:text-5xl">
            Perto de quem <span className="text-accent">importa</span>, com
            consentimento.
          </h1>
          <p className="max-w-md text-base leading-relaxed text-foreground/70 sm:text-lg">
            Vínculos voluntários e diretos entre pessoas de confiança. Você
            decide quem vê sua localização, e por quanto tempo.
          </p>
        </div>

        <div className="space-y-1 text-xs text-foreground/50">
          <p>
            Não é um serviço de emergência. Compartilhamento 100% voluntário
            e consensual.
          </p>
          <p>© 2024–2025 CírculoApp. Privacidade e segurança são prioridades.</p>
        </div>
      </section>

      {/* Painel de autenticação */}
      <section className="flex flex-col items-center justify-center bg-background px-4 py-16 sm:py-24">
        <div className="w-full max-w-sm space-y-8">
          {session && session.user ? (
            <>
              <div>
                <h2 className="text-2xl font-bold">Bem-vindo(a) de volta!</h2>
                <p className="mt-1 text-muted-foreground">
                  Você está conectado ao seu Círculo.
                </p>
              </div>

              <div className="rounded-lg border border-accent/30 bg-accent/10 p-4">
                <p className="mb-2 text-sm text-muted-foreground">
                  Conectado como:
                </p>
                <p className="font-semibold text-foreground">
                  {session.user.email}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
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
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-destructive/80 px-6 py-3 font-semibold text-white transition-colors hover:bg-destructive"
                >
                  <LogOut className="h-4 w-4" />
                  Sair
                </button>
              </form>
            </>
          ) : (
            <>
              <div>
                <h2 className="text-2xl font-bold">Bem-vindo(a)!</h2>
                <p className="mt-1 text-muted-foreground">
                  Entre para acessar seu Círculo.
                </p>
              </div>

              <form
                action={async () => {
                  "use server";
                  await signIn("google");
                }}
              >
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-6 py-3 font-semibold text-white transition-colors hover:bg-accent/90"
                >
                  Entrar com Google
                </button>
              </form>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
