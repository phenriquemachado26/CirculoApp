import { query } from "@/lib/db";

export type Funcionalidade = "perfil" | "vinculos" | "mapa";

export interface Permissao {
  id: number;
  conta_id: number;
  funcionalidade: Funcionalidade;
  habilitada: boolean;
  responsavel_id: number | null;
  atualizado_em: string;
}

/**
 * Verifica se uma conta tem uma permissão específica habilitada.
 * RN-PERM-002: Autorização sempre consultada no servidor.
 */
export async function verificarPermissao(
  contaId: number,
  funcionalidade: Funcionalidade
): Promise<boolean> {
  const permissoes = await query<Permissao>(
    "SELECT habilitada FROM permissoes WHERE conta_id = ? AND funcionalidade = ?",
    [contaId, funcionalidade]
  );

  if (permissoes.length === 0) {
    return false;
  }

  return permissoes[0].habilitada;
}

/**
 * Lista todas as permissões de uma conta.
 */
export async function listarPermissoes(
  contaId: number
): Promise<Permissao[]> {
  return query<Permissao>(
    "SELECT * FROM permissoes WHERE conta_id = ? ORDER BY funcionalidade",
    [contaId]
  );
}
