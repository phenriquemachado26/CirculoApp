import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import { auth } from "@/auth";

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

  return (
    <html lang="pt-BR" className={inter.variable}>
      <body className="font-sans">
        <Header temSessao={!!session} />
        {children}
      </body>
    </html>
  );
}
