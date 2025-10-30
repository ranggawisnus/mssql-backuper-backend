import dotenv from "dotenv";
dotenv.config();

export const dbConfig = {
  user: process.env.MSSQL_USER,
  password: process.env.MSSQL_PASS,
  server: process.env.MSSQL_HOST,
  database: process.env.MSSQL_DATABASE,
  port: parseInt(process.env.MSSQL_PORT || "1433"),
  options: {
    encrypt: true,
    trustServerCertificate: true,
    enableArithAbort: true,
  },
};

export const paths = {
  backupDir: process.env.BACKUP_DIR || "/data/backups",
  exportDir: process.env.EXPORT_DIR || "/data/exports",
  tempDir: "/data/temp_exports",
};

export const settings = {
  excelBatchSize: 1_000_000,
};
