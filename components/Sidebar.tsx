"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  MapPin,
  Users,
  UserRound,
  Settings,
} from "lucide-react";

interface SidebarProps {
  mobileOpen: boolean;
  onNavigate: () => void;
  convitesPendentes: number;
  permissoes: { perfil: boolean; vinculos: boolean; mapa: boolean };
  isAdmin: boolean;
}

const ITENS = [
  { href: "/visao-geral", rotulo: "Visão Geral", icone: LayoutDashboard, requer: null },
  { href: "/mapa", rotulo: "Mapa", icone: MapPin, requer: "mapa" as const },
  { href: "/pessoas", rotulo: "Pessoas", icone: Users, requer: "vinculos" as const },
  { href: "/perfil", rotulo: "Perfil", icone: UserRound, requer: "perfil" as const },
  { href: "/configuracoes", rotulo: "Configurações", icone: Settings, requer: "admin" as const },
];

export default function Sidebar({
  mobileOpen,
  onNavigate,
  convitesPendentes,
  permissoes,
  isAdmin,
}: SidebarProps) {
  const pathname = usePathname();

  // RN-PERM-009: não exibir no menu uma funcionalidade sem permissão
  // habilitada para a conta — a tela ainda existiria via URL direta
  // (mostrando "aguardando liberação", RN-PERM-005), mas não precisa
  // aparecer como opção de navegação.
  const itensVisiveis = ITENS.filter(({ requer }) => {
    if (requer === null) return true;
    if (requer === "admin") return isAdmin;
    return permissoes[requer];
  });

  const conteudo = (
    <nav className="flex flex-col gap-1 p-3">
      {itensVisiveis.map(({ href, rotulo, icone: Icone }) => {
        const ativo = pathname === href;
        const badge = href === "/pessoas" && convitesPendentes > 0;
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={ativo ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              ativo
                ? "bg-accent/10 text-accent"
                : "text-foreground/80 hover:bg-muted hover:text-foreground"
            }`}
          >
            <Icone className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="flex-1">{rotulo}</span>
            {badge && (
              <span
                aria-label={`${convitesPendentes} convites pendentes`}
                className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-semibold text-white"
              >
                {convitesPendentes}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop: coluna fixa sempre visível */}
      <aside className="fixed inset-y-0 left-0 top-16 z-40 hidden w-60 border-r border-border bg-card md:block">
        {conteudo}
      </aside>

      {/* Mobile: overlay + painel deslizante */}
      {mobileOpen && (
        <div className="fixed inset-0 top-16 z-40 md:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={onNavigate}
            className="absolute inset-0 bg-background/80 backdrop-blur-sm"
          />
          <aside className="relative z-10 h-full w-64 border-r border-border bg-card shadow-lg">
            {conteudo}
          </aside>
        </div>
      )}
    </>
  );
}
