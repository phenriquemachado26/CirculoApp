import { execute, query } from "@/lib/db";

export interface Conta {
  id: number;
  google_sub: string;
  email: string;
  email_verificado: boolean;
  papel: "usuario" | "admin";
  estado: string;
  criado_em: string;
  atualizado_em: string;
}

const FUNCIONALIDADES_PADRAO = ["perfil", "vinculos", "mapa"] as const;

/**
 * RN-PERM-007: Garante que as três permissões de uma conta admin estejam
 * persistidas como habilitadas no banco — não apenas liberadas em runtime
 * pelo bypass de `verificarPermissao`. Idempotente via a chave única
 * `uq_conta_funcionalidade`.
 */
async function garantirPermissoesAdmin(contaId: number): Promise<void> {
  for (const funcionalidade of FUNCIONALIDADES_PADRAO) {
    await execute(
      `INSERT INTO permissoes (conta_id, funcionalidade, habilitada)
       VALUES (?, ?, true)
       ON DUPLICATE KEY UPDATE habilitada = true`,
      [contaId, funcionalidade]
    );
  }
}

/**
 * Resolve convites de vínculo que ainda não tinham conta associada ao
 * email do destinatário — roda em todo login, idempotente (RN-VINCULO-004:
 * convite por email funciona mesmo antes de a conta existir).
 */
async function resolverConvitesPendentes(
  contaId: number,
  email: string
): Promise<void> {
  await execute(
    `UPDATE convites
     SET destinatario_conta_id = ?
     WHERE LOWER(destinatario_email) = LOWER(?) AND destinatario_conta_id IS NULL`,
    [contaId, email]
  );
}

/**
 * Obtém ou cria uma conta de forma idempotente.
 *
 * RN-AUTH-004: Se email_verificado for falso, lança erro sem tocar no banco.
 * RN-AUTH-002: Primeiro login cria conta com papel "usuario" e 3 permissões desligadas.
 * RN-AUTH-003: Login repetido nunca sobrescreve papel nem permissões.
 */
export async function obterOuCriarConta({
  googleSub,
  email,
  emailVerificado,
}: {
  googleSub: string;
  email: string;
  emailVerificado: boolean;
}): Promise<Conta> {
  // RN-AUTH-004: Rejeitar email não verificado
  if (!emailVerificado) {
    throw new Error("Email não verificado pelo provedor. Login rejeitado.");
  }

  // Buscar conta existente por google_sub
  const contas = await query<Conta>(
    "SELECT * FROM contas WHERE google_sub = ?",
    [googleSub]
  );

  if (contas.length > 0) {
    // RN-AUTH-003: Login repetido, retornar existente
    const conta = contas[0];
    // RN-PERM-007: Para admin, persistir as três permissões como habilitadas
    // (não só bypass em runtime) — autocurativo a cada login.
    if (conta.papel === "admin") {
      await garantirPermissoesAdmin(conta.id);
    }
    await resolverConvitesPendentes(conta.id, conta.email);
    return conta;
  }

  // Primeira vez: criar conta idempotentemente
  // Usar INSERT ... ON DUPLICATE KEY UPDATE para evitar race condition
  try {
    await execute(
      `INSERT INTO contas (google_sub, email, email_verificado, papel, estado)
       VALUES (?, ?, ?, 'usuario', 'ativo')
       ON DUPLICATE KEY UPDATE
         email = VALUES(email),
         email_verificado = VALUES(email_verificado)`,
      [googleSub, email, true]
    );
  } catch (err: any) {
    // Se ainda assim houver erro de duplicate, buscar novamente (race condition)
    if (err.code === "ER_DUP_ENTRY") {
      const contas2 = await query<Conta>(
        "SELECT * FROM contas WHERE google_sub = ?",
        [googleSub]
      );
      if (contas2.length > 0) {
        return contas2[0];
      }
    }
    throw err;
  }

  // Buscar a conta criada
  const contasCriadas = await query<Conta>(
    "SELECT * FROM contas WHERE google_sub = ?",
    [googleSub]
  );

  if (contasCriadas.length === 0) {
    throw new Error("Falha ao criar conta");
  }

  const contaCriada = contasCriadas[0];

  // Inserir as três permissões desligadas por padrão
  // RN-AUTH-002: Primeira vez vira "usuario" com 3 perms = false
  for (const funcionalidade of FUNCIONALIDADES_PADRAO) {
    try {
      await execute(
        `INSERT INTO permissoes (conta_id, funcionalidade, habilitada)
         VALUES (?, ?, false)
         ON DUPLICATE KEY UPDATE
           funcionalidade = VALUES(funcionalidade)`,
        [contaCriada.id, funcionalidade]
      );
    } catch (err) {
      // Se falhar, é ok (já existem)
      console.error(`Erro ao inserir permissão ${funcionalidade}:`, err);
    }
  }

  await resolverConvitesPendentes(contaCriada.id, contaCriada.email);

  return contaCriada;
}
