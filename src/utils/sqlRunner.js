import sql from "mssql";
import { dbConfig } from "../config/config";

export async function queryDatabase(query) {
  const pool = await sql.connect(dbConfig);
  const result = await pool.request().query(query);
  await pool.close();
  return result.recordset;
}
