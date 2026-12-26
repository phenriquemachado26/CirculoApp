import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import { auth } from "@/auth";
import { obterPerfil } from "@/lib/actions/perfil";
import { contarConvitesPendentes } from "@/lib/actions/vinculos";
import { listarPermissoes } from "@/lib/auth/permissoes";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "CírculoApp — Conectando pessoas, aproximando famílias",
  description:
    "Aplicação de compartilhamento voluntário de localização entre pessoas de confiança, com consentimento mútuo.",
  icons: {
    icon: "/icon.svg",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  const [perfil, convitesPendentes, permissoes] = session?.user
    ? await Promise.all([
        obterPerfil(),
        contarConvitesPendentes(),
        listarPermissoes(session.user.contaId),
      ])
    : [null, 0, []];
  // RN-PERM-009: o menu não exibe uma funcionalidade sem permissão habilitada
  // para a conta (admin já tem as três persistidas como true — RN-PERM-007).
  const permissoesMenu = {
    perfil: permissoes.some((p) => p.funcionalidade === "perfil" && p.habilitada),
    vinculos: permissoes.some((p) => p.funcionalidade === "vinculos" && p.habilitada),
    mapa: permissoes.some((p) => p.funcionalidade === "mapa" && p.habilitada),
  };

  return (
    <html lang="pt-BR" className={inter.variable}>
      <body className="font-sans">
        {session?.user ? (
          <>
            <Header
              nome={
                perfil?.nome_exibicao ||
                perfil?.apelido ||
                session.user.name ||
                session.user.email ||
                "Conta"
              }
              email={session.user.email ?? ""}
              papel={session.user.papel}
              avatarSlug={perfil?.avatar_slug ?? null}
              convitesPendentes={convitesPendentes}
              permissoes={permissoesMenu}
            />
            <main className="min-h-screen pt-16 md:pl-60">{children}</main>
          </>
        ) : (
          children
        )}
      </body>
    </html>
  );
}
