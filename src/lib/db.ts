import mysql from "mysql2/promise";

const poolCache = globalThis as typeof globalThis & { trackitPool?: mysql.Pool };

export const db = poolCache.trackitPool ??= mysql.createPool({
  connectionLimit: 4,
  maxIdle: 1,
  idleTimeout: 30_000,
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: true } : undefined,
});
