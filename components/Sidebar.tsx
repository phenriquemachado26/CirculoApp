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
}

const ITENS = [
  { href: "/visao-geral", rotulo: "Visão Geral", icone: LayoutDashboard },
  { href: "/mapa", rotulo: "Mapa", icone: MapPin },
  { href: "/pessoas", rotulo: "Pessoas", icone: Users },
  { href: "/perfil", rotulo: "Perfil", icone: UserRound },
  { href: "/configuracoes", rotulo: "Configurações", icone: Settings },
];

export default function Sidebar({ mobileOpen, onNavigate }: SidebarProps) {
  const pathname = usePathname();

  const conteudo = (
    <nav className="flex flex-col gap-1 p-3">
      {ITENS.map(({ href, rotulo, icone: Icone }) => {
        const ativo = pathname === href;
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
            {rotulo}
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
