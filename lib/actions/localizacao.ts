"use server";

import { auth } from "@/auth";
import { query, execute } from "@/lib/db";
import { verificarPermissao } from "@/lib/auth/permissoes";
import { revalidatePath } from "next/cache";

export interface LocalizacaoPessoa {
  contaId: number;
  email: string;
  nome: string;
  latitude: number;
  longitude: number;
  atualizadoEm: string;
}

export interface MinhaLocalizacao {
  compartilhando: boolean;
  latitude: number | null;
  longitude: number | null;
  atualizadoEm: string | null;
}

async function obterUsuarioAutenticado(): Promise<{
  contaId: number;
  papel: "usuario" | "admin";
}> {
  const session = await auth();
  if (!session || !session.user) {
    throw new Error("Não autenticado");
  }
  return { contaId: session.user.contaId, papel: session.user.papel };
}

async function exigirPermissaoMapa(usuario: {
  contaId: number;
  papel: "usuario" | "admin";
}): Promise<boolean> {
  return verificarPermissao(usuario.contaId, "mapa", usuario.papel);
}

function validarCoordenadas(latitude: number, longitude: number): boolean {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

/**
 * Liga/atualiza o compartilhamento da própria localização (RN-MAPA-001:
 * voluntário, iniciado pelo titular). `contaId` sempre vem da sessão do
 * servidor, nunca de input do cliente (RN-PERM-002).
 */
export async function atualizarMinhaLocalizacao(
  latitude: number,
  longitude: number,
  precisao?: number
): Promise<{ sucesso: boolean; mensagem: string }> {
  const usuario = await obterUsuarioAutenticado();

  if (!(await exigirPermissaoMapa(usuario))) {
    return {
      sucesso: false,
      mensagem: "Funcionalidade ainda não habilitada para sua conta.",
    };
  }

  if (!validarCoordenadas(latitude, longitude)) {
    return { sucesso: false, mensagem: "Coordenadas inválidas." };
  }

  await execute(
    `INSERT INTO localizacoes (conta_id, latitude, longitude, precisao)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       latitude = VALUES(latitude),
       longitude = VALUES(longitude),
       precisao = VALUES(precisao),
       atualizado_em = NOW()`,
    [usuario.contaId, latitude, longitude, precisao ?? null]
  );

  revalidatePath("/mapa", "layout");
  return { sucesso: true, mensagem: "Localização atualizada." };
}

/**
 * Para de compartilhar a própria localização (RN-MAPA-001: interrompe a
 * transmissão imediatamente). Decisão confirmada com o usuário: apaga a
 * posição salva, em vez de só marcar como inativa — quem observava deixa
 * de ver qualquer marcador, sem nenhum dado de posição anterior
 * sobrevivendo no banco.
 */
export async function pararCompartilhamento(): Promise<{
  sucesso: boolean;
  mensagem: string;
}> {
  const usuario = await obterUsuarioAutenticado();

  await execute("DELETE FROM localizacoes WHERE conta_id = ?", [
    usuario.contaId,
  ]);

  revalidatePath("/mapa", "layout");
  return { sucesso: true, mensagem: "Compartilhamento interrompido." };
}

/**
 * Estado atual do próprio compartilhamento — para a tela saber, ao
 * carregar, se já está ligado (reflete o banco, nunca assume "desligado").
 */
export async function minhaLocalizacaoAtual(): Promise<MinhaLocalizacao> {
  const usuario = await obterUsuarioAutenticado();

  const linhas = await query<{
    latitude: number;
    longitude: number;
    atualizado_em: string;
  }>(
    "SELECT latitude, longitude, atualizado_em FROM localizacoes WHERE conta_id = ?",
    [usuario.contaId]
  );

  if (linhas.length === 0) {
    return { compartilhando: false, latitude: null, longitude: null, atualizadoEm: null };
  }

  return {
    compartilhando: true,
    latitude: linhas[0].latitude,
    longitude: linhas[0].longitude,
    atualizadoEm: linhas[0].atualizado_em,
  };
}

/**
 * Localização de cada pessoa que compartilha comigo. Autorização por
 * objeto (não só por papel): só retorna uma posição se existir vínculo
 * ATIVO em que eu sou observer daquele sharer (RN-VINCULO-001/002) — nunca
 * uma consulta geral de todas as posições do sistema.
 */
export async function listarLocalizacoesVisiveis(): Promise<
  LocalizacaoPessoa[]
> {
  const usuario = await obterUsuarioAutenticado();
  if (!(await exigirPermissaoMapa(usuario))) {
    return [];
  }

  return query<LocalizacaoPessoa>(
    `SELECT co.id AS contaId, co.email,
            COALESCE(p.nome_exibicao, p.apelido, co.email) AS nome,
            l.latitude, l.longitude, l.atualizado_em AS atualizadoEm
     FROM vinculos v
     JOIN localizacoes l ON l.conta_id = v.sharer_conta_id
     JOIN contas co ON co.id = v.sharer_conta_id
     LEFT JOIN perfis p ON p.conta_id = co.id
     WHERE v.observer_conta_id = ? AND v.ativo = true
     ORDER BY l.atualizado_em DESC`,
    [usuario.contaId]
  );
}
