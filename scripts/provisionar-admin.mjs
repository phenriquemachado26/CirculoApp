#!/usr/bin/env node

/**
 * Script de provisionamento do administrador inicial.
 * RN-AUTH-007: Nunca automático — requer invocação manual.
 *
 * Uso:
 *   node scripts/provisionar-admin.mjs --email=usuario@example.com
 *   node scripts/provisionar-admin.mjs --email=usuario@example.com --confirmar
 *
 * Requer variáveis de ambiente:
 *   MYSQL_HOST, MYSQL_PORT, MYSQL_DATABASE, MYSQL_USER, MYSQL_PASSWORD
 */

import mysql from "mysql2/promise";

// Parse argumentos
const args = process.argv.slice(2);
let email = "";
let confirmar = false;

for (const arg of args) {
  if (arg.startsWith("--email=")) {
    email = arg.substring("--email=".length);
  } else if (arg === "--confirmar") {
    confirmar = true;
  }
}

if (!email) {
  console.error("Erro: --email é obrigatório");
  console.error("Uso: node scripts/provisionar-admin.mjs --email=usuario@example.com");
  process.exit(1);
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
if (!EMAIL_REGEX.test(email)) {
  console.error(`Erro: "${email}" não parece um email válido.`);
  process.exit(1);
}

// Validações de ambiente
const requiredEnvs = [
  "MYSQL_HOST",
  "MYSQL_PORT",
  "MYSQL_DATABASE",
  "MYSQL_USER",
  "MYSQL_PASSWORD",
];

for (const envVar of requiredEnvs) {
  if (!process.env[envVar]) {
    console.error(`Erro: variável de ambiente ${envVar} não definida`);
    process.exit(1);
  }
}

async function main() {
  const pool = await mysql.createPool({
    host: process.env.MYSQL_HOST,
    port: parseInt(process.env.MYSQL_PORT, 10),
    database: process.env.MYSQL_DATABASE,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    waitForConnections: true,
    connectionLimit: 1,
  });

  try {
    // Buscar conta por email
    const [contas] = await pool.query(
      "SELECT id, email, papel FROM contas WHERE email = ?",
      [email]
    );

    if (contas.length === 0) {
      console.error(`Erro: nenhuma conta encontrada com email ${email}`);
      console.error("A conta deve ter feito login pelo menos uma vez antes.");
      process.exit(1);
    }

    const conta = contas[0];

    // Se já é admin, avisar
    if (conta.papel === "admin") {
      console.log(`✓ ${email} já é administrador.`);
      if (!confirmar) {
        console.log("Para re-provisionar, use: --confirmar");
        process.exit(0);
      }
    }

    // Promover para admin
    console.log(`Promovendo ${email} a administrador...`);

    await pool.query("UPDATE contas SET papel = 'admin' WHERE id = ?", [
      conta.id,
    ]);

    // RN-PERM-007: admin tem as três permissões persistidas como habilitadas,
    // não só liberadas em runtime (mesma lógica de `garantirPermissoesAdmin`
    // em lib/auth/contas.ts, replicada aqui para efeito imediato).
    for (const funcionalidade of ["perfil", "vinculos", "mapa"]) {
      await pool.query(
        `INSERT INTO permissoes (conta_id, funcionalidade, habilitada)
         VALUES (?, ?, true)
         ON DUPLICATE KEY UPDATE habilitada = true`,
        [conta.id, funcionalidade]
      );
    }

    // Registrar auditoria
    await pool.query(
      `INSERT INTO auditoria (ator_id, ator_tipo, acao, alvo_id, resultado, mensagem)
       VALUES (NULL, 'sistema/script', 'provisionar_admin', ?, 'sucesso', ?)`,
      [conta.id, `Promovido via script provisionar-admin`]
    );

    console.log(`✓ ${email} foi promovido a administrador.`);
    process.exit(0);
  } catch (err) {
    console.error("Erro ao provisionar admin:", err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();
