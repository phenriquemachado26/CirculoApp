import { describe, it, expect, beforeEach, vi } from "vitest";
import { obterOuCriarConta, Conta } from "@/lib/auth/contas";
import { verificarPermissao } from "@/lib/auth/permissoes";
import NotFound from "@/app/not-found";
import { render, screen } from "@testing-library/react";

// Mock do banco de dados
vi.mock("@/lib/db", () => ({
  query: vi.fn(),
  execute: vi.fn(),
  getPool: vi.fn(),
}));

import * as db from "@/lib/db";

describe("Autenticação — obterOuCriarConta", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should reject unverified email (RN-AUTH-004)", async () => {
    // Mock: email não verificado
    expect(
      obterOuCriarConta({
        googleSub: "google-123",
        email: "user@example.com",
        emailVerificado: false,
      })
    ).rejects.toThrow(/não verificado/i);
  });

  it("should create account on first login (RN-AUTH-002)", async () => {
    // Mock: nenhuma conta existente
    const mockQuery = vi.spyOn(db, "query");
    const mockExecute = vi.spyOn(db, "execute");

    mockQuery.mockResolvedValueOnce([]); // Primeira query: nenhuma conta
    mockExecute.mockResolvedValueOnce({ affectedRows: 1, insertId: 1 }); // Insert conta
    mockQuery.mockResolvedValueOnce([
      {
        id: 1,
        google_sub: "google-123",
        email: "user@example.com",
        email_verificado: true,
        papel: "usuario",
        estado: "ativo",
        criado_em: new Date().toISOString(),
        atualizado_em: new Date().toISOString(),
      } as Conta,
    ]); // Busca conta criada

    // Para inserir 3 permissões
    for (let i = 0; i < 3; i++) {
      mockExecute.mockResolvedValueOnce({ affectedRows: 1, insertId: i + 1 });
    }

    const conta = await obterOuCriarConta({
      googleSub: "google-123",
      email: "user@example.com",
      emailVerificado: true,
    });

    expect(conta.papel).toBe("usuario");
    expect(conta.email).toBe("user@example.com");
  });

  it("should return existing account on second login (RN-AUTH-003)", async () => {
    const mockQuery = vi.spyOn(db, "query");

    // Mock: conta já existente
    mockQuery.mockResolvedValueOnce([
      {
        id: 1,
        google_sub: "google-123",
        email: "user@example.com",
        email_verificado: true,
        papel: "admin", // Papel não muda
        estado: "ativo",
        criado_em: new Date().toISOString(),
        atualizado_em: new Date().toISOString(),
      } as Conta,
    ]);

    const conta = await obterOuCriarConta({
      googleSub: "google-123",
      email: "user@example.com",
      emailVerificado: true,
    });

    // O papel não deve ter sido resetado
    expect(conta.papel).toBe("admin");
  });
});

describe("Permissões — verificarPermissao", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return false if permission not found", async () => {
    const mockQuery = vi.spyOn(db, "query");
    mockQuery.mockResolvedValueOnce([]); // Nenhuma permissão encontrada

    const hasPermission = await verificarPermissao(1, "mapa");
    expect(hasPermission).toBe(false);
  });

  it("should return permission status (RN-PERM-002)", async () => {
    const mockQuery = vi.spyOn(db, "query");
    mockQuery.mockResolvedValueOnce([
      { id: 1, conta_id: 1, funcionalidade: "mapa", habilitada: true },
    ]);

    const hasPermission = await verificarPermissao(1, "mapa");
    expect(hasPermission).toBe(true);
  });
});

describe("404 Page", () => {
  it("should render 404 heading", () => {
    render(<NotFound />);
    const heading = screen.getByText("404");
    expect(heading).toBeInTheDocument();
  });

  it("should have link back to home", () => {
    render(<NotFound />);
    const link = screen.getByRole("link", {
      name: /Voltar para Home/i,
    });
    expect(link).toHaveAttribute("href", "/");
  });
});
