import mysql from 'mysql2/promise';

declare global {
  var mysqlPool: mysql.Pool | undefined;
}

export const getPool = () => {
  if (!global.mysqlPool) {
    const uri = process.env.DATABASE_URL;
    if (!uri) {
      throw new Error('DATABASE_URL is not defined in environment variables');
    }
    global.mysqlPool = mysql.createPool({
      uri,
      waitForConnections: true,
      connectionLimit: 5,
      queueLimit: 0,
      charset: 'utf8mb4',
    });
  }
  return global.mysqlPool;
};

export async function query<T = any>(sql: string, params: any[] = []): Promise<T> {
  const pool = getPool();
  const [rows] = await pool.execute(sql, params);
  return rows as T;
}