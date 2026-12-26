"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X, MapPin, LogOut } from "lucide-react";
import { obterAvatar } from "@/lib/perfil/avatares";
import { sairAction } from "@/lib/actions/auth";
import Sidebar from "@/components/Sidebar";

interface HeaderProps {
  nome: string;
  email: string;
  papel: "usuario" | "admin";
  avatarSlug: string | null;
  convitesPendentes: number;
  permissoes: { perfil: boolean; vinculos: boolean; mapa: boolean };
}

export default function Header({
  nome,
  email,
  papel,
  avatarSlug,
  convitesPendentes,
  permissoes,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const avatar = obterAvatar(avatarSlug);
  const AvatarIcone = avatar?.icone;
  const papelLabel = papel === "admin" ? "Administrador" : "Usuário";

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 flex h-16 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((open) => !open)}
            className="rounded-lg p-2 hover:bg-muted md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <Link
            href="/visao-geral"
            className="flex items-center gap-2 font-semibold text-lg"
          >
            <MapPin className="h-6 w-6 text-accent" />
            <span className="hidden sm:inline">CírculoApp</span>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 text-right sm:flex">
            <div className="leading-tight">
              <p className="text-sm font-medium">{nome}</p>
              <p className="text-xs text-muted-foreground">
                {email} · {papelLabel}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/10">
              {AvatarIcone ? (
                <AvatarIcone className="h-5 w-5 text-accent" aria-hidden="true" />
              ) : (
                <span className="text-sm font-semibold text-accent">
                  {nome.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
          </div>

          <form action={sairAction}>
            <button
              type="submit"
              aria-label="Sair da conta"
              title="Sair da conta"
              className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden md:inline">Sair</span>
            </button>
          </form>
        </div>
      </header>

      <Sidebar
        mobileOpen={mobileOpen}
        onNavigate={() => setMobileOpen(false)}
        convitesPendentes={convitesPendentes}
        permissoes={permissoes}
        isAdmin={papel === "admin"}
      />
    </>
  );
}
