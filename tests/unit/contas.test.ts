import { describe, it, expect, beforeEach, vi } from "vitest";

vi.mock("@/lib/db", () => ({
  query: vi.fn(),
  execute: vi.fn(),
  getPool: vi.fn(),
}));

import * as db from "@/lib/db";
import { obterOuCriarConta } from "@/lib/auth/contas";

function contaMock(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 1,
    google_sub: "sub-123",
    email: "admin@example.com",
    email_verificado: true,
    papel: "usuario",
    estado: "ativo",
    criado_em: "2026-01-01",
    atualizado_em: "2026-01-01",
    ...overrides,
  };
}

describe("obterOuCriarConta — self-heal de permissões do admin (RN-PERM-007)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("deve persistir as três permissões como habilitadas quando a conta existente é admin", async () => {
    const mockQuery = vi.spyOn(db, "query");
    const mockExecute = vi.spyOn(db, "execute");
    mockQuery.mockResolvedValueOnce([contaMock({ papel: "admin" })] as never);
    mockExecute.mockResolvedValue({ affectedRows: 1 } as never);

    await obterOuCriarConta({
      googleSub: "sub-123",
      email: "admin@example.com",
      emailVerificado: true,
    });

    expect(mockExecute).toHaveBeenCalledTimes(3);
    for (const funcionalidade of ["perfil", "vinculos", "mapa"]) {
      expect(mockExecute).toHaveBeenCalledWith(
        expect.stringContaining("INSERT INTO permissoes"),
        [1, funcionalidade]
      );
    }
  });

  it("não deve tocar em permissoes quando a conta existente não é admin", async () => {
    const mockQuery = vi.spyOn(db, "query");
    const mockExecute = vi.spyOn(db, "execute");
    mockQuery.mockResolvedValueOnce([contaMock({ papel: "usuario" })] as never);

    await obterOuCriarConta({
      googleSub: "sub-123",
      email: "user@example.com",
      emailVerificado: true,
    });

    expect(mockExecute).not.toHaveBeenCalled();
  });

  it("deve rejeitar email não verificado sem consultar o banco (RN-AUTH-004)", async () => {
    const mockQuery = vi.spyOn(db, "query");

    await expect(
      obterOuCriarConta({
        googleSub: "sub-123",
        email: "user@example.com",
        emailVerificado: false,
      })
    ).rejects.toThrow(/não verificado/i);

    expect(mockQuery).not.toHaveBeenCalled();
  });
});
