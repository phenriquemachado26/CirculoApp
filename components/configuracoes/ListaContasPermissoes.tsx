"use client";

import { useState, type ReactNode } from "react";
import { Search, ChevronDown, ChevronRight } from "lucide-react";

export interface ItemContaPermissoes {
  id: number;
  email: string;
  criadoEm: string;
  pendente: boolean;
  conteudo: ReactNode;
}

interface ListaContasPermissoesProps {
  itens: ItemContaPermissoes[];
}

/**
 * Busca por email + accordion (RN-PERM-010): com muitas contas, mostrar
 * todas expandidas de uma vez deixa a tela de Configurações impraticável de
 * rolar. Cada conta só mostra o grid de permissões quando expandida, e
 * expandir uma recolhe automaticamente a anterior.
 */
export default function ListaContasPermissoes({
  itens,
}: ListaContasPermissoesProps) {
  const [busca, setBusca] = useState("");
  const [expandidoId, setExpandidoId] = useState<number | null>(null);

  const itensFiltrados = itens.filter((item) =>
    item.email.toLowerCase().includes(busca.trim().toLowerCase())
  );

  return (
    <div>
      <div className="relative mb-6">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por email..."
          aria-label="Buscar conta por email"
          className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm focus:border-accent focus:outline-none"
        />
      </div>

      {itensFiltrados.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">
          Nenhuma conta encontrada para &quot;{busca}&quot;.
        </p>
      ) : (
        <div className="space-y-3">
          {itensFiltrados.map((item) => {
            const expandido = expandidoId === item.id;
            return (
              <div
                key={item.id}
                className="rounded-lg border border-border overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandidoId(expandido ? null : item.id)
                  }
                  aria-expanded={expandido}
                  className="flex w-full flex-wrap items-center gap-2 p-4 text-left hover:bg-muted/50"
                >
                  {expandido ? (
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  )}
                  <h3 className="font-semibold">{item.email}</h3>
                  {item.pendente && (
                    <span className="rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-medium text-yellow-800 dark:bg-yellow-950 dark:text-yellow-200">
                      Aguardando liberação
                    </span>
                  )}
                  <p className="text-sm text-muted-foreground">
                    ID: {item.id} • Criado em:{" "}
                    {new Date(item.criadoEm).toLocaleDateString("pt-BR")}
                  </p>
                </button>

                {expandido && (
                  <div className="border-t border-border p-4">
                    {item.conteudo}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
