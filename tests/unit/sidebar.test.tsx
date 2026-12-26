import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import Sidebar from "@/components/Sidebar";

vi.mock("next/navigation", () => ({
  usePathname: () => "/visao-geral",
}));

describe("Sidebar (RN-PERM-009 — menu não exibe funcionalidade sem permissão)", () => {
  it("mostra só Visão Geral quando nenhuma permissão está habilitada e a conta não é admin", () => {
    render(
      <Sidebar
        mobileOpen={false}
        onNavigate={() => {}}
        convitesPendentes={0}
        permissoes={{ perfil: false, vinculos: false, mapa: false }}
        isAdmin={false}
      />
    );

    expect(screen.getAllByText("Visão Geral").length).toBeGreaterThan(0);
    expect(screen.queryByText("Mapa")).not.toBeInTheDocument();
    expect(screen.queryByText("Pessoas")).not.toBeInTheDocument();
    expect(screen.queryByText("Perfil")).not.toBeInTheDocument();
    expect(screen.queryByText("Configurações")).not.toBeInTheDocument();
  });

  it("mostra cada item só quando a permissão correspondente está habilitada", () => {
    render(
      <Sidebar
        mobileOpen={false}
        onNavigate={() => {}}
        convitesPendentes={0}
        permissoes={{ perfil: true, vinculos: false, mapa: true }}
        isAdmin={false}
      />
    );

    expect(screen.getAllByText("Mapa").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Perfil").length).toBeGreaterThan(0);
    expect(screen.queryByText("Pessoas")).not.toBeInTheDocument();
    expect(screen.queryByText("Configurações")).not.toBeInTheDocument();
  });

  it("mostra Configurações só quando isAdmin é true, independentemente das permissões individuais", () => {
    render(
      <Sidebar
        mobileOpen={false}
        onNavigate={() => {}}
        convitesPendentes={0}
        permissoes={{ perfil: false, vinculos: false, mapa: false }}
        isAdmin={true}
      />
    );

    expect(screen.getAllByText("Configurações").length).toBeGreaterThan(0);
  });
});
