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
  enviarConvite,
  responderConvite,
  solicitarNovamente,
  revogarVinculo,
  bloquearConta,
  desbloquear,
  listarVinculos,
  listarConvitesRecebidos,
  contarConvitesPendentes,
} from "@/lib/actions/vinculos";

function mockSessaoAdmin(contaId = 1, email = "a@example.com") {
  vi.mocked(auth).mockResolvedValue({
    user: { contaId, papel: "admin", email },
  } as never);
}

describe("enviarConvite (RN-VINCULO-004)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejeita email inválido sem tocar no banco", async () => {
    mockSessaoAdmin();
    const mockQuery = vi.spyOn(db, "query");
    const mockExecute = vi.spyOn(db, "execute");

    const resultado = await enviarConvite("nao-e-email");

    expect(resultado.sucesso).toBe(false);
    expect(mockQuery).not.toHaveBeenCalled();
    expect(mockExecute).not.toHaveBeenCalled();
  });

  it("rejeita convite para o próprio email sem tocar no banco", async () => {
    mockSessaoAdmin(1, "eu@example.com");
    const mockQuery = vi.spyOn(db, "query");

    const resultado = await enviarConvite("eu@example.com");

    expect(resultado.sucesso).toBe(false);
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("cria convite mesmo quando o email ainda não tem conta (destinatario_conta_id null)", async () => {
    mockSessaoAdmin();
    const mockQuery = vi.spyOn(db, "query");
    const mockExecute = vi.spyOn(db, "execute");
    mockQuery
      .mockResolvedValueOnce([]) // SELECT contas WHERE email = ? -> não encontrado
      .mockResolvedValueOnce([]) // SELECT bloqueios -> sentinela 0, nunca bate
      .mockResolvedValueOnce([]); // SELECT vinculos -> sentinela 0, nunca bate
    mockExecute.mockResolvedValueOnce({ affectedRows: 1, insertId: 1 } as never);

    const resultado = await enviarConvite("b@example.com");

    expect(resultado.sucesso).toBe(true);
    expect(mockExecute).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO convites"),
      [1, "b@example.com", null]
    );
  });

  it("não persiste nada quando há bloqueio entre as contas (anti-enumeração)", async () => {
    mockSessaoAdmin();
    const mockQuery = vi.spyOn(db, "query");
    const mockExecute = vi.spyOn(db, "execute");
    mockQuery
      .mockResolvedValueOnce([{ id: 2 }] as never) // SELECT contas -> encontrado, id 2
      .mockResolvedValueOnce([{ id: 99 }] as never); // SELECT bloqueios -> existe

    const resultado = await enviarConvite("b@example.com");

    // Aparenta sucesso normal (nunca revela o bloqueio), mas não grava nada.
    expect(resultado.sucesso).toBe(true);
    expect(mockExecute).not.toHaveBeenCalled();
  });

  it("devolve a mesma mensagem e o mesmo número de operações de banco, exista ou não a conta/vínculo (RN-VINCULO-004)", async () => {
    const mockQuery = vi.spyOn(db, "query");
    const mockExecute = vi.spyOn(db, "execute");

    async function enviar(destinoContaId: number | null, vinculoJaExiste: boolean) {
      mockSessaoAdmin();
      mockQuery.mockReset();
      mockExecute.mockReset();
      mockQuery
        .mockResolvedValueOnce(destinoContaId ? [{ id: destinoContaId }] : []) // contas
        .mockResolvedValueOnce([]) // bloqueios -> nunca existe neste teste
        .mockResolvedValueOnce(vinculoJaExiste ? [{ id: 1 }] : []); // vinculos
      mockExecute.mockResolvedValueOnce({ affectedRows: 1, insertId: 1 } as never);
      const resultado = await enviarConvite("b@example.com");
      return { resultado, chamadasQuery: mockQuery.mock.calls.length, chamadasExecute: mockExecute.mock.calls.length };
    }

    const semConta = await enviar(null, false);
    const comContaSemVinculo = await enviar(2, false);
    const comContaEVinculoAtivo = await enviar(2, true);

    expect(semConta.resultado.mensagem).toBe("Convite enviado.");
    expect(comContaSemVinculo.resultado.mensagem).toBe("Convite enviado.");
    expect(comContaEVinculoAtivo.resultado.mensagem).toBe("Convite enviado.");

    expect(semConta.chamadasQuery).toBe(comContaSemVinculo.chamadasQuery);
    expect(comContaSemVinculo.chamadasQuery).toBe(comContaEVinculoAtivo.chamadasQuery);
    expect(semConta.chamadasExecute).toBe(comContaEVinculoAtivo.chamadasExecute);
  });
});

describe("responderConvite (RN-VINCULO-001/005)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("retorna erro quando o convite não pertence à conta autenticada", async () => {
    mockSessaoAdmin();
    const mockQuery = vi.spyOn(db, "query");
    mockQuery.mockResolvedValueOnce([]); // convite não encontrado para esta conta

    const resultado = await responderConvite(1, true);

    expect(resultado.sucesso).toBe(false);
  });

  it("aceitar cria o vínculo e a solicitação recíproca quando ainda não existe vínculo reverso", async () => {
    mockSessaoAdmin(1, "b@example.com");
    const mockQuery = vi.spyOn(db, "query");
    const mockExecute = vi.spyOn(db, "execute");

    mockQuery
      .mockResolvedValueOnce([
        { id: 1, solicitante_conta_id: 2, destinatario_conta_id: 1, status: "pendente" },
      ] as never) // SELECT convites
      .mockResolvedValueOnce([] as never) // existeBloqueioEntre -> sem bloqueio
      .mockResolvedValueOnce([] as never) // SELECT vinculo reverso -> não existe
      .mockResolvedValueOnce([{ email: "a@example.com" }] as never); // SELECT email do solicitante
    mockExecute.mockResolvedValue({ affectedRows: 1, insertId: 1 } as never);

    const resultado = await responderConvite(1, true);

    expect(resultado.sucesso).toBe(true);
    expect(mockExecute).toHaveBeenCalledTimes(3); // update status, insert vinculo, insert convite recíproco
    expect(mockExecute).toHaveBeenNthCalledWith(
      3,
      expect.stringContaining("solicitacao_reciproca"),
      [1, "a@example.com", 2]
    );
  });

  it("aceitar NÃO cria solicitação recíproca quando já existe vínculo ativo na direção inversa", async () => {
    mockSessaoAdmin(1, "b@example.com");
    const mockQuery = vi.spyOn(db, "query");
    const mockExecute = vi.spyOn(db, "execute");

    mockQuery
      .mockResolvedValueOnce([
        { id: 1, solicitante_conta_id: 2, destinatario_conta_id: 1, status: "pendente" },
      ] as never)
      .mockResolvedValueOnce([] as never) // sem bloqueio
      .mockResolvedValueOnce([{ id: 10 }] as never); // já existe vínculo reverso ativo
    mockExecute.mockResolvedValue({ affectedRows: 1, insertId: 1 } as never);

    const resultado = await responderConvite(1, true);

    expect(resultado.sucesso).toBe(true);
    expect(mockExecute).toHaveBeenCalledTimes(2); // só update status + insert vinculo
  });

  it("recusar só atualiza o status, sem criar vínculo", async () => {
    mockSessaoAdmin();
    const mockQuery = vi.spyOn(db, "query");
    const mockExecute = vi.spyOn(db, "execute");
    mockQuery.mockResolvedValueOnce([
      { id: 1, solicitante_conta_id: 2, destinatario_conta_id: 1, status: "pendente" },
    ] as never);
    mockExecute.mockResolvedValueOnce({ affectedRows: 1, insertId: 0 } as never);

    const resultado = await responderConvite(1, false);

    expect(resultado.sucesso).toBe(true);
    expect(mockExecute).toHaveBeenCalledTimes(1);
    expect(mockExecute).toHaveBeenCalledWith(
      expect.stringContaining("status = 'recusado'"),
      [1]
    );
  });
});

describe("revogarVinculo (RN-MAPA-001)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("só revoga quando a conta autenticada é quem compartilha (sharer)", async () => {
    mockSessaoAdmin(1);
    const mockExecute = vi.spyOn(db, "execute");
    mockExecute.mockResolvedValueOnce({ affectedRows: 0, insertId: 0 } as never);

    const resultado = await revogarVinculo(5);

    expect(resultado.sucesso).toBe(false);
    expect(mockExecute).toHaveBeenCalledWith(expect.any(String), [5, 1]);
  });
});

describe("bloquearConta (RN-VINCULO-006)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejeita bloquear a própria conta sem consultar o banco", async () => {
    mockSessaoAdmin(1);
    const mockQuery = vi.spyOn(db, "query");

    const resultado = await bloquearConta(1);

    expect(resultado.sucesso).toBe(false);
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("rejeita bloquear conta sem nenhuma relação prévia (convite ou vínculo)", async () => {
    mockSessaoAdmin(1);
    const mockQuery = vi.spyOn(db, "query");
    const mockExecute = vi.spyOn(db, "execute");
    mockQuery.mockResolvedValueOnce([]); // sem relação

    const resultado = await bloquearConta(99);

    expect(resultado.sucesso).toBe(false);
    expect(mockExecute).not.toHaveBeenCalled();
  });
});

describe("Permissão vinculos — gates nas listagens", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("listarConvitesRecebidos retorna vazio, sem lançar, quando a permissão não está habilitada", async () => {
    vi.mocked(auth).mockResolvedValue({
      user: { contaId: 1, papel: "usuario", email: "a@example.com" },
    } as never);
    const mockQuery = vi.spyOn(db, "query");
    mockQuery.mockResolvedValueOnce([]); // verificarPermissao -> sem linha -> false

    const resultado = await listarConvitesRecebidos();

    expect(resultado).toEqual([]);
  });
});

describe("contarConvitesPendentes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("retorna 0 sem sessão, sem consultar o banco", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    const mockQuery = vi.spyOn(db, "query");

    const total = await contarConvitesPendentes();

    expect(total).toBe(0);
    expect(mockQuery).not.toHaveBeenCalled();
  });
});

describe("solicitarNovamente", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejeita quando o convite não foi enviado pela própria conta", async () => {
    mockSessaoAdmin(1);
    const mockQuery = vi.spyOn(db, "query");
    mockQuery.mockResolvedValueOnce([]);

    const resultado = await solicitarNovamente(1);

    expect(resultado.sucesso).toBe(false);
  });

  it("não persiste nada quando há bloqueio entre as contas (anti-enumeração)", async () => {
    mockSessaoAdmin(1);
    const mockQuery = vi.spyOn(db, "query");
    const mockExecute = vi.spyOn(db, "execute");

    mockQuery
      .mockResolvedValueOnce([
        {
          id: 1,
          solicitante_conta_id: 1,
          destinatario_email: "b@example.com",
          destinatario_conta_id: 2,
          status: "recusado",
        },
      ] as never) // SELECT convites
      .mockResolvedValueOnce([{ id: 99 }] as never); // existeBloqueioEntre -> existe

    const resultado = await solicitarNovamente(1);

    // Aparenta sucesso normal (nunca revela o bloqueio), mas não grava nada.
    expect(resultado.sucesso).toBe(true);
    expect(mockExecute).not.toHaveBeenCalled();
  });
});

describe("listarVinculos (RN-VINCULO-001 — direcionalidade)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("'vejo' vem da query filtrada por observer_conta_id e 'meVeem' por sharer_conta_id", async () => {
    mockSessaoAdmin(1);
    const mockQuery = vi.spyOn(db, "query");

    mockQuery.mockImplementation(async (sql: string) => {
      if (sql.includes("observer_conta_id = ?")) {
        return [{ vinculoId: 10, contaId: 2, email: "quem-eu-vejo@example.com" }] as never;
      }
      if (sql.includes("sharer_conta_id = ?")) {
        return [{ vinculoId: 20, contaId: 3, email: "quem-me-ve@example.com" }] as never;
      }
      throw new Error("Query inesperada em listarVinculos: " + sql);
    });

    const resultado = await listarVinculos();

    expect(resultado.vejo).toEqual([
      { vinculoId: 10, contaId: 2, email: "quem-eu-vejo@example.com" },
    ]);
    expect(resultado.meVeem).toEqual([
      { vinculoId: 20, contaId: 3, email: "quem-me-ve@example.com" },
    ]);
  });
});

describe("bloquearConta — caminho feliz (RN-VINCULO-006)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("com relação prévia, cria o bloqueio, desativa vínculos nos dois sentidos e recusa convites pendentes", async () => {
    mockSessaoAdmin(1);
    const mockQuery = vi.spyOn(db, "query");
    const mockExecute = vi.spyOn(db, "execute");
    mockQuery.mockResolvedValueOnce([{ existe: 1 }] as never); // relação prévia encontrada
    mockExecute.mockResolvedValue({ affectedRows: 1, insertId: 1 } as never);

    const resultado = await bloquearConta(2);

    expect(resultado.sucesso).toBe(true);
    expect(mockExecute).toHaveBeenCalledTimes(3);
    expect(mockExecute).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining("INSERT INTO bloqueios"),
      [1, 2]
    );
    expect(mockExecute).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining("UPDATE vinculos SET ativo = false"),
      [1, 2, 2, 1]
    );
    expect(mockExecute).toHaveBeenNthCalledWith(
      3,
      expect.stringContaining("UPDATE convites SET status = 'recusado'"),
      [1, 2, 2, 1]
    );
  });
});

describe("desbloquear (RN-VINCULO-006)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("remove o bloqueio quando pertence à própria conta", async () => {
    mockSessaoAdmin(1);
    const mockExecute = vi.spyOn(db, "execute");
    mockExecute.mockResolvedValueOnce({ affectedRows: 1, insertId: 0 } as never);

    const resultado = await desbloquear(5);

    expect(resultado.sucesso).toBe(true);
    expect(mockExecute).toHaveBeenCalledWith(expect.any(String), [5, 1]);
  });

  it("não remove bloqueio de outra conta (ownership)", async () => {
    mockSessaoAdmin(1);
    const mockExecute = vi.spyOn(db, "execute");
    mockExecute.mockResolvedValueOnce({ affectedRows: 0, insertId: 0 } as never);

    const resultado = await desbloquear(5);

    expect(resultado.sucesso).toBe(false);
  });
});
