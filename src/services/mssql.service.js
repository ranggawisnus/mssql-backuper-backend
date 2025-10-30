import sql from "mssql";
import path from "path";
import { dbConfig } from "../config.js";

export const extractMSSQLBackup = async (bakPath) => {
  // contoh pseudo code:
  const conn = await sql.connect({
    ...dbConfig,
  });

  const CONTAINER_BACKUP_DIR =
    process.env.SQL_BACKUP_DIR || "/var/opt/mssql/backups";
  const filename = path.basename(bakPath);
  const restoreDiskPath = `${CONTAINER_BACKUP_DIR}/${filename}`;
  const databaseName = filename.replace(/\.[^.]*$/, "");

  // 1) Get logical file names from the backup
  const fileList = await conn
    .request()
    .query(`RESTORE FILELISTONLY FROM DISK = '${restoreDiskPath}'`);

  const records = fileList.recordset || [];
  const dataFile = records.find((r) => r.Type === "D") || records[0];
  const logFile = records.find((r) => r.Type === "L");

  if (!dataFile) {
    await conn.close();
    throw new Error(
      "Could not determine LogicalName for data file from backup."
    );
  }

  const logicalData = dataFile.LogicalName;
  const logicalLog = (logFile && logFile.LogicalName) || `${databaseName}_log`;

  // 2) Restore database using MOVE with discovered logical names
  const dataTarget = `/var/opt/mssql/data/${databaseName}.mdf`;
  const logTarget = `/var/opt/mssql/data/${databaseName}_1.ldf`;

  await conn
    .request()
    .query(
      `RESTORE DATABASE [${databaseName}]\n` +
        `FROM DISK = '${restoreDiskPath}'\n` +
        `WITH MOVE '${logicalData}' TO '${dataTarget}',\n` +
        `     MOVE '${logicalLog}' TO '${logTarget}',\n` +
        `     REPLACE;`
    );

  // 3) Switch context to the restored DB and read all base tables
  await conn.request().query(`USE [${databaseName}]`);

  const tables = await conn
    .request()
    .query(
      "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE='BASE TABLE'"
    );

  const result = {};
  for (const row of tables.recordset) {
    const data = await conn
      .request()
      .query(`SELECT * FROM [${row.TABLE_NAME}]`);
    result[row.TABLE_NAME] = data.recordset;
  }

  await conn.close();
  return result;
};
