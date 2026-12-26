import { LogIn } from "lucide-react";
import { signIn } from "@/auth";

interface RequerLoginProps {
  funcionalidade: string; // ex: "O Mapa", "Pessoas vinculadas", "Meu perfil"
}

/**
 * RN-AUTH-008: acesso a Mapa/Pessoas/Perfil/Configurações exige autenticação
 * antes de qualquer conteúdo — visitante anônimo vê este prompt, não mais um
 * shell demonstrativo (RN-PERM-004, revogada).
 */
export default function RequerLogin({ funcionalidade }: RequerLoginProps) {
  return (
    <main className="flex flex-col min-h-screen">
      <section className="flex-1 flex flex-col items-center justify-center px-4 py-16">
        <div className="max-w-2xl w-full">
          <div className="rounded-lg border border-border bg-card p-8 text-center">
            <div className="flex justify-center mb-4">
              <div className="rounded-lg bg-accent/10 p-4">
                <LogIn className="h-8 w-8 text-accent" />
              </div>
            </div>
            <h2 className="text-2xl font-semibold mb-2">
              Faça login para continuar
            </h2>
            <p className="text-muted-foreground mb-6">
              {funcionalidade} exige que você esteja autenticado com sua
              conta Google.
            </p>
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
          </div>
        </div>
      </section>
    </main>
  );
}
