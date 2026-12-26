"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MapPin } from "lucide-react";

interface HeaderProps {
  temSessao: boolean;
}

export default function Header({ temSessao }: HeaderProps) {
  const pathname = usePathname();

  // Tela de login (home, sem sessão) segue um layout próprio, sem
  // cabeçalho. Depois de autenticado, "/" só mostra o status da conta —
  // o cabeçalho volta a aparecer para dar acesso à navegação.
  if (pathname === "/" && !temSessao) {
    return null;
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between mx-auto px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold text-lg">
          <MapPin className="h-6 w-6 text-accent" />
          <span className="hidden sm:inline">CírculoApp</span>
        </Link>

        <nav className="flex items-center gap-4">
          <Link
            href="/mapa"
            className="text-sm font-medium transition-colors hover:text-accent text-muted-foreground"
          >
            Mapa
          </Link>
          <Link
            href="/pessoas"
            className="text-sm font-medium transition-colors hover:text-accent text-muted-foreground"
          >
            Pessoas
          </Link>
          <Link
            href="/perfil"
            className="text-sm font-medium transition-colors hover:text-accent text-muted-foreground"
          >
            Perfil
          </Link>
          <Link
            href="/configuracoes"
            className="text-sm font-medium transition-colors hover:text-accent text-muted-foreground"
          >
            Config
          </Link>
        </nav>
      </div>
    </header>
  );
}
