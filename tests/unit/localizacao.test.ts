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
import {
  atualizarMinhaLocalizacao,
  pararCompartilhamento,
  minhaLocalizacaoAtual,
  listarLocalizacoesVisiveis,
} from "@/lib/actions/localizacao";

function mockSessao(
  contaId = 1,
  papel: "usuario" | "admin" = "usuario"
) {
  vi.mocked(auth).mockResolvedValue({
    user: { contaId, papel, email: "a@example.com" },
  } as never);
}

describe("atualizarMinhaLocalizacao (RN-MAPA-001)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejeita se a permissão 'mapa' não está habilitada", async () => {
    mockSessao(1, "usuario");
    vi.mocked(db.query).mockResolvedValueOnce([
      { habilitada: false } as never,
    ]);

    const resultado = await atualizarMinhaLocalizacao(-23.55, -46.63);

    expect(resultado.sucesso).toBe(false);
    expect(db.execute).not.toHaveBeenCalled();
  });

  it("rejeita coordenadas fora do intervalo válido", async () => {
    mockSessao(1, "admin"); // admin: bypass de permissão (RN-PERM-006)

    const resultado = await atualizarMinhaLocalizacao(200, -46.63);

    expect(resultado.sucesso).toBe(false);
    expect(db.execute).not.toHaveBeenCalled();
  });

  it("grava a localização sempre com o contaId da sessão, nunca de input externo", async () => {
    mockSessao(42, "admin");
    vi.mocked(db.execute).mockResolvedValueOnce({
      affectedRows: 1,
      insertId: 0,
    } as never);

    const resultado = await atualizarMinhaLocalizacao(-23.55, -46.63, 15);

    expect(resultado.sucesso).toBe(true);
    expect(db.execute).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO localizacoes"),
      [42, -23.55, -46.63, 15]
    );
  });
});

describe("pararCompartilhamento (RN-MAPA-001 — apaga a posição, não só marca inativa)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("apaga a linha da própria conta", async () => {
    mockSessao(7, "usuario");
    vi.mocked(db.execute).mockResolvedValueOnce({
      affectedRows: 1,
      insertId: 0,
    } as never);

    const resultado = await pararCompartilhamento();

    expect(resultado.sucesso).toBe(true);
    expect(db.execute).toHaveBeenCalledWith(
      "DELETE FROM localizacoes WHERE conta_id = ?",
      [7]
    );
  });
});

describe("minhaLocalizacaoAtual", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reflete 'não compartilhando' quando não há linha no banco", async () => {
    mockSessao(1);
    vi.mocked(db.query).mockResolvedValueOnce([]);

    const resultado = await minhaLocalizacaoAtual();

    expect(resultado.compartilhando).toBe(false);
    expect(resultado.latitude).toBeNull();
  });

  it("reflete 'compartilhando' com os dados reais quando existe linha", async () => {
    mockSessao(1);
    vi.mocked(db.query).mockResolvedValueOnce([
      {
        latitude: -23.55,
        longitude: -46.63,
        atualizado_em: "2026-12-26T10:00:00.000Z",
      } as never,
    ]);

    const resultado = await minhaLocalizacaoAtual();

    expect(resultado.compartilhando).toBe(true);
    expect(resultado.latitude).toBe(-23.55);
  });
});

describe("listarLocalizacoesVisiveis (autorização por objeto — só vínculo ativo como observer)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("retorna vazio sem permissão 'mapa'", async () => {
    mockSessao(1, "usuario");
    vi.mocked(db.query).mockResolvedValueOnce([
      { habilitada: false } as never,
    ]);

    const resultado = await listarLocalizacoesVisiveis();

    expect(resultado).toEqual([]);
  });

  it("consulta sempre filtrando por observer_conta_id = contaId da sessão e vínculo ativo", async () => {
    mockSessao(9, "admin");
    vi.mocked(db.query).mockResolvedValueOnce([
      {
        contaId: 2,
        email: "b@example.com",
        nome: "Bruno",
        latitude: -23.5,
        longitude: -46.6,
        atualizadoEm: "2026-12-26T10:00:00.000Z",
      } as never,
    ]);

    const resultado = await listarLocalizacoesVisiveis();

    expect(resultado).toHaveLength(1);
    expect(db.query).toHaveBeenCalledWith(
      expect.stringContaining("v.observer_conta_id = ? AND v.ativo = true"),
      [9]
    );
  });
});
