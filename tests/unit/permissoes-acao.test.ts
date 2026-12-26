import { describe, it, expect, beforeEach, vi } from "vitest";

vi.mock("@/lib/db", () => ({
  query: vi.fn(),
  execute: vi.fn(),
  getPool: vi.fn(),
}));

vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import * as db from "@/lib/db";
import { auth } from "@/auth";
import { obterEstatisticasSistema, listarTodasContas } from "@/lib/actions/permissoes";

function mockSessao(papel: "usuario" | "admin") {
  vi.mocked(auth).mockResolvedValue({
    user: { contaId: 1, papel, email: "admin@example.com" },
  } as never);
}

describe("obterEstatisticasSistema (dashboard Visão Geral)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("deve rejeitar sem sessão", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);

    await expect(obterEstatisticasSistema()).rejects.toThrow(/não autenticado/i);
  });

  it("deve rejeitar quando papel não é admin", async () => {
    mockSessao("usuario");

    await expect(obterEstatisticasSistema()).rejects.toThrow(/acesso negado/i);
  });

  it("deve retornar as contagens agregadas para admin", async () => {
    mockSessao("admin");
    const mockQuery = vi.spyOn(db, "query");
    mockQuery
      .mockResolvedValueOnce([{ total: 10 }] as never)
      .mockResolvedValueOnce([{ total: 3 }] as never)
      .mockResolvedValueOnce([{ total: 2 }] as never);

    const resultado = await obterEstatisticasSistema();

    expect(resultado).toEqual({
      totalContas: 10,
      totalContasComPendencia: 3,
      totalAdmins: 2,
    });
  });
});

describe("listarTodasContas (RN-PERM-008 — admin gerencia qualquer conta, sem exceção)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("deve rejeitar quando papel não é admin", async () => {
    mockSessao("usuario");

    await expect(listarTodasContas()).rejects.toThrow(/acesso negado/i);
  });

  it("deve retornar contas mesmo quando todas as permissões já estão habilitadas", async () => {
    mockSessao("admin");
    const mockQuery = vi.spyOn(db, "query");
    mockQuery
      .mockResolvedValueOnce([
        { id: 2, email: "ja-aprovado@example.com", papel: "usuario", criado_em: "2026-01-01" },
      ] as never) // SELECT contas (sem filtro de pendência)
      .mockResolvedValueOnce([
        { id: 1, funcionalidade: "perfil", habilitada: true },
        { id: 2, funcionalidade: "vinculos", habilitada: true },
        { id: 3, funcionalidade: "mapa", habilitada: true },
      ] as never);

    const resultado = await listarTodasContas();

    expect(resultado).toHaveLength(1);
    expect(resultado[0].email).toBe("ja-aprovado@example.com");
    expect(resultado[0].permissoes.every((p) => p.habilitada)).toBe(true);
  });
});
