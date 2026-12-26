import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ListaContasPermissoes, {
  type ItemContaPermissoes,
} from "@/components/configuracoes/ListaContasPermissoes";

function montarItens(): ItemContaPermissoes[] {
  return [
    {
      id: 1,
      email: "ana@example.com",
      criadoEm: "2026-01-01T00:00:00.000Z",
      pendente: false,
      conteudo: <p>Permissões de ana</p>,
    },
    {
      id: 2,
      email: "bruno@example.com",
      criadoEm: "2026-01-02T00:00:00.000Z",
      pendente: true,
      conteudo: <p>Permissões de bruno</p>,
    },
  ];
}

describe("ListaContasPermissoes (RN-PERM-010 — busca e accordion)", () => {
  it("não mostra o conteúdo de permissões de nenhuma conta por padrão", () => {
    render(<ListaContasPermissoes itens={montarItens()} />);
    expect(screen.queryByText("Permissões de ana")).not.toBeInTheDocument();
    expect(screen.queryByText("Permissões de bruno")).not.toBeInTheDocument();
  });

  it("expande o conteúdo ao clicar no email e recolhe ao clicar de novo", () => {
    render(<ListaContasPermissoes itens={montarItens()} />);
    fireEvent.click(screen.getByText("ana@example.com"));
    expect(screen.getByText("Permissões de ana")).toBeInTheDocument();

    fireEvent.click(screen.getByText("ana@example.com"));
    expect(screen.queryByText("Permissões de ana")).not.toBeInTheDocument();
  });

  it("expandir uma conta recolhe automaticamente a que estava aberta", () => {
    render(<ListaContasPermissoes itens={montarItens()} />);
    fireEvent.click(screen.getByText("ana@example.com"));
    expect(screen.getByText("Permissões de ana")).toBeInTheDocument();

    fireEvent.click(screen.getByText("bruno@example.com"));
    expect(screen.queryByText("Permissões de ana")).not.toBeInTheDocument();
    expect(screen.getByText("Permissões de bruno")).toBeInTheDocument();
  });

  it("filtra por email ao digitar na busca", () => {
    render(<ListaContasPermissoes itens={montarItens()} />);
    fireEvent.change(screen.getByLabelText("Buscar conta por email"), {
      target: { value: "bruno" },
    });
    expect(screen.queryByText("ana@example.com")).not.toBeInTheDocument();
    expect(screen.getByText("bruno@example.com")).toBeInTheDocument();
  });

  it("mostra mensagem de nenhum resultado quando a busca não encontra nada", () => {
    render(<ListaContasPermissoes itens={montarItens()} />);
    fireEvent.change(screen.getByLabelText("Buscar conta por email"), {
      target: { value: "inexistente" },
    });
    expect(
      screen.getByText('Nenhuma conta encontrada para "inexistente".')
    ).toBeInTheDocument();
  });
});
