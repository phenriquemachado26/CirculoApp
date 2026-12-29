import "server-only";
import mysql from "mysql2/promise";

let pool: mysql.Pool | null = null;

export async function getPool(): Promise<mysql.Pool> {
  if (pool) {
    return pool;
  }

  if (
    !process.env.MYSQL_HOST ||
    !process.env.MYSQL_PORT ||
    !process.env.MYSQL_DATABASE ||
    !process.env.MYSQL_USER ||
    !process.env.MYSQL_PASSWORD
  ) {
    throw new Error(
      "Missing required database environment variables: MYSQL_HOST, MYSQL_PORT, MYSQL_DATABASE, MYSQL_USER, MYSQL_PASSWORD"
    );
  }

  pool = await mysql.createPool({
    host: process.env.MYSQL_HOST,
    port: parseInt(process.env.MYSQL_PORT, 10),
    database: process.env.MYSQL_DATABASE,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    // Persist and decode timestamp instants consistently regardless of the
    // host's local timezone; screens format them in the user's local timezone.
    timezone: "Z",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });

  return pool;
}

export async function query<T = any>(
  sql: string,
  values?: any[]
): Promise<T[]> {
  const pool = await getPool();
  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.query<any>(sql, values);
    return rows as T[];
  } finally {
    connection.release();
  }
}

export async function execute(
  sql: string,
  values?: any[]
): Promise<{ affectedRows: number; insertId: number }> {
  const pool = await getPool();
  const connection = await pool.getConnection();
  try {
    const [result] = await connection.execute(sql, values);
    const result_any = result as any;
    return {
      affectedRows: result_any.affectedRows || 0,
      insertId: result_any.insertId || 0,
    };
  } finally {
    connection.release();
  }
}
