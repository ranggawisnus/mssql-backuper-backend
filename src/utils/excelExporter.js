import ExcelJS from "exceljs";
import path from "path";
import fs from "fs/promises";
import { settings, paths } from "../config/config";

export async function exportToExcel(tableName, data) {
  await fs.mkdir(paths.tempDir, { recursive: true });

  const batchSize = settings.excelBatchSize;
  const batches = Math.ceil(data.length / batchSize);
  const filePaths = [];

  for (let i = 0; i < batches; i++) {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(`${tableName}_part${i + 1}`);

    if (data.length > 0)
      sheet.columns = Object.keys(data[0]).map((k) => ({ header: k, key: k }));

    const start = i * batchSize;
    const end = start + batchSize;
    sheet.addRows(data.slice(start, end));

    const fileName = `${tableName}_part${i + 1}.xlsx`;
    const filePath = path.join(paths.tempDir, fileName);
    await workbook.xlsx.writeFile(filePath);
    filePaths.push(filePath);
  }

  return filePaths;
}
