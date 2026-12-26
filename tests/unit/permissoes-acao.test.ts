import { describe, it, expect, beforeEach, vi } from "vitest";

vi.mock("@/lib/db", () => ({
  query: vi.fn(),
  execute: vi.fn(),
  getPool: vi.fn(),
}));

vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));

import * as db from "@/lib/db";
import { auth } from "@/auth";
import { obterEstatisticasSistema } from "@/lib/actions/permissoes";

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
