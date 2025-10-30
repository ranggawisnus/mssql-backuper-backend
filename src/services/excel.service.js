import ExcelJS from "exceljs";
import fs from "fs";
import path from "path";

export const convertToExcel = async (tables, outputDir, onProgress) => {
  fs.mkdirSync(outputDir, { recursive: true });
  const entries = Object.entries(tables);
  const totalTables = entries.length || 1;
  let processedTables = 0;

  for (const [tableName, data] of entries) {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(tableName);

    if (data.length) {
      sheet.columns = Object.keys(data[0]).map((key) => ({ header: key, key }));
      data.forEach((row) => sheet.addRow(row));
    }

    // simpan per batch jika data terlalu banyak
    const batchSize = 1000000;
    if (data.length > batchSize) {
      for (let i = 0; i < data.length; i += batchSize) {
        const batchData = data.slice(i, i + batchSize);
        const wb = new ExcelJS.Workbook();
        const ws = wb.addWorksheet(`${tableName}_${i / batchSize + 1}`);
        ws.columns = Object.keys(batchData[0]).map((key) => ({
          header: key,
          key,
        }));
        batchData.forEach((r) => ws.addRow(r));
        await wb.xlsx.writeFile(
          path.join(outputDir, `${tableName}_${i / batchSize + 1}.xlsx`)
        );
      }
    } else {
      await workbook.xlsx.writeFile(path.join(outputDir, `${tableName}.xlsx`));
    }

    processedTables += 1;
    if (typeof onProgress === "function") {
      onProgress({
        type: "excel",
        table: tableName,
        processedTables,
        totalTables,
        percent: Math.round((processedTables / totalTables) * 100),
      });
    }
  }
};
