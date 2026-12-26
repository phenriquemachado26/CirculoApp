import { describe, it, expect, beforeEach, vi } from "vitest";
import { verificarPermissao } from "@/lib/auth/permissoes";

// Mock do banco de dados
vi.mock("@/lib/db", () => ({
  query: vi.fn(),
  execute: vi.fn(),
  getPool: vi.fn(),
}));

// Mock da sessão (NextAuth)
vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));

import * as db from "@/lib/db";
import { auth } from "@/auth";
import { obterPerfil, atualizarPerfil } from "@/lib/actions/perfil";

function mockSessao(contaId: number) {
  vi.mocked(auth).mockResolvedValue({
    user: { contaId, papel: "usuario", email: "user@example.com" },
  } as never);
}

describe("Permissões — bypass do admin (RN-PERM-006)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("deve liberar a permissão sem consultar o banco quando papel=admin", async () => {
    const mockQuery = vi.spyOn(db, "query");

    const hasPermission = await verificarPermissao(1, "mapa", "admin");

    expect(hasPermission).toBe(true);
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("deve continuar consultando o banco quando papel=usuario", async () => {
    const mockQuery = vi.spyOn(db, "query");
    mockQuery.mockResolvedValueOnce([]);

    const hasPermission = await verificarPermissao(1, "mapa", "usuario");

    expect(hasPermission).toBe(false);
    expect(mockQuery).toHaveBeenCalled();
  });
});

describe("Perfil — obterPerfil/atualizarPerfil (RN-PERFIL)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("obterPerfil deve rejeitar sem sessão", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);

    await expect(obterPerfil()).rejects.toThrow(/não autenticado/i);
  });

  it("atualizarPerfil deve rejeitar sem sessão", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);

    await expect(atualizarPerfil({ nomeExibicao: "Ana" })).rejects.toThrow(
      /não autenticado/i
    );
  });

  it("atualizarPerfil deve aceitar todos os campos vazios (RN-PERFIL-001)", async () => {
    mockSessao(1);
    const mockExecute = vi.spyOn(db, "execute");
    mockExecute.mockResolvedValueOnce({ affectedRows: 1 } as never);

    const resultado = await atualizarPerfil({});

    expect(resultado.sucesso).toBe(true);
    expect(mockExecute).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO perfis"),
      [1, null, null, null]
    );
  });

  it("atualizarPerfil deve rejeitar nomeExibicao acima de 100 caracteres", async () => {
    mockSessao(1);
    const mockExecute = vi.spyOn(db, "execute");

    const resultado = await atualizarPerfil({
      nomeExibicao: "a".repeat(101),
    });

    expect(resultado.sucesso).toBe(false);
    expect(resultado.erros?.nomeExibicao).toBeDefined();
    expect(mockExecute).not.toHaveBeenCalled();
  });

  it("atualizarPerfil deve rejeitar apelido acima de 50 caracteres", async () => {
    mockSessao(1);
    const mockExecute = vi.spyOn(db, "execute");

    const resultado = await atualizarPerfil({ apelido: "a".repeat(51) });

    expect(resultado.sucesso).toBe(false);
    expect(resultado.erros?.apelido).toBeDefined();
    expect(mockExecute).not.toHaveBeenCalled();
  });

  it("atualizarPerfil deve rejeitar avatarSlug fora do catálogo (RN-PERFIL-004)", async () => {
    mockSessao(1);
    const mockExecute = vi.spyOn(db, "execute");

    const resultado = await atualizarPerfil({ avatarSlug: "AV99" });

    expect(resultado.sucesso).toBe(false);
    expect(resultado.erros?.avatarSlug).toBeDefined();
    expect(mockExecute).not.toHaveBeenCalled();
  });

  it("atualizarPerfil deve usar sempre o contaId da sessão, nunca de input (RN-PERFIL-005)", async () => {
    mockSessao(42);
    const mockExecute = vi.spyOn(db, "execute");
    mockExecute.mockResolvedValueOnce({ affectedRows: 1 } as never);

    await atualizarPerfil({ nomeExibicao: "Ana", avatarSlug: "AV01" });

    expect(mockExecute).toHaveBeenCalledWith(expect.any(String), [
      42,
      "Ana",
      null,
      "AV01",
    ]);
  });

  it("atualizarPerfil deve retornar erroGeral genérico se o banco falhar, sem vazar detalhe", async () => {
    mockSessao(1);
    const mockExecute = vi.spyOn(db, "execute");
    mockExecute.mockRejectedValueOnce(new Error("ER_DUP_ENTRY detalhe interno"));

    const resultado = await atualizarPerfil({ nomeExibicao: "Ana" });

    expect(resultado.sucesso).toBe(false);
    expect(resultado.erroGeral).toBeDefined();
    expect(resultado.erroGeral).not.toMatch(/ER_DUP_ENTRY/);
  });
});
