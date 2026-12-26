import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import { auth } from "@/auth";
import { obterPerfil } from "@/lib/actions/perfil";
import { contarConvitesPendentes } from "@/lib/actions/vinculos";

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
  const [perfil, convitesPendentes] = session?.user
    ? await Promise.all([obterPerfil(), contarConvitesPendentes()])
    : [null, 0];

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
