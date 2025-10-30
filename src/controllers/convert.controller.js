import { extractMSSQLBackup } from "../services/mssql.service.js";
import { convertToExcel } from "../services/excel.service.js";
import { compressToZip } from "../services/compress.service.js";
import fs from "fs";
import path from "path";

export const convertBakToExcel = async (req, res) => {
  try {
    const bakPath = req.file.path;
    const outputDir = path.resolve("outputs");
    const baseName = path.basename(bakPath, ".bak");
    const excelDir = path.join(outputDir, baseName);

    // 1. extract data dari .bak
    const tables = await extractMSSQLBackup(bakPath);

    // 2. convert ke Excel per batch
    await convertToExcel(tables, excelDir);

    // 3. compress hasil ke .rar
    const zipPath = await compressToZip(excelDir);

    return res.download(zipPath);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Conversion failed" });
  }
};

export const convertBakByName = async (req, res) => {
  try {
    const { filename } = req.body || {};

    if (!filename || typeof filename !== "string") {
      return res.status(400).json({ error: "'filename' is required" });
    }

    // basic sanitization: prevent path traversal
    if (
      filename.includes("..") ||
      filename.includes("/") ||
      filename.includes("\\")
    ) {
      return res.status(400).json({ error: "Invalid filename" });
    }

    if (!filename.toLowerCase().endsWith(".bak")) {
      return res.status(400).json({ error: "Filename must end with .bak" });
    }

    const bakPath = path.resolve("uploads", filename);
    if (!fs.existsSync(bakPath)) {
      return res.status(404).json({ error: "File not found in uploads" });
    }

    const outputDir = path.resolve("outputs");
    const baseName = path.basename(bakPath, ".bak");
    const excelDir = path.join(outputDir, baseName);
    console.log(`${excelDir}.zip`, fs.existsSync(`${excelDir}.zip`));

    if (fs.existsSync(`${excelDir}.zip`)) {
      return res.download(`${excelDir}.zip`);
    }

    const tables = await extractMSSQLBackup(bakPath);
    await convertToExcel(tables, excelDir);
    const zipPath = await compressToZip(excelDir);
    return res.download(zipPath);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Conversion failed" });
  }
};

export const convertBakByNameStream = async (req, res) => {
  // SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  const send = (event) => res.write(`data: ${JSON.stringify(event)}\n\n`);
  const close = () => res.end();

  try {
    const { filename } = req.body || {};
    if (!filename || typeof filename !== "string") {
      send({ type: "error", message: "'filename' is required" });
      return close();
    }
    if (
      filename.includes("..") ||
      filename.includes("/") ||
      filename.includes("\\")
    ) {
      send({ type: "error", message: "Invalid filename" });
      return close();
    }
    if (!filename.toLowerCase().endsWith(".bak")) {
      send({ type: "error", message: "Filename must end with .bak" });
      return close();
    }

    const bakPath = path.resolve("uploads", filename);
    if (!fs.existsSync(bakPath)) {
      send({ type: "error", message: "File not found in uploads" });
      return close();
    }

    const outputDir = path.resolve("outputs");
    const baseName = path.basename(bakPath, ".bak");
    const excelDir = path.join(outputDir, baseName);

    // If ZIP already exists, skip processing and return immediately
    const existingZip = `${excelDir}.zip`;
    console.log("existingZip", existingZip);
    if (fs.existsSync(existingZip)) {
      send({ type: "stage", message: "cache:hit" });
      send({ type: "progress", stage: "all", percent: 100 });
      send({ type: "complete", download: existingZip, percent: 100 });
      return close();
    }

    // jika hasil sudah ada, langsung kirim hasilnya
    if (fs.existsSync(`${excelDir}.zip`)) {
      return res.download(`${excelDir}.zip`);
    }

    // simple step weighting
    // restore: 30, excel: 60, zip: 10
    const weights = { restore: 30, excel: 60, zip: 10 };
    let overall = 0;
    const report = (partial, weightKey) => {
      const weight = weights[weightKey] || 0;
      const weighted = Math.round((partial / 100) * weight);
      const base =
        weightKey === "restore"
          ? 0
          : weightKey === "excel"
          ? weights.restore
          : weights.restore + weights.excel;
      const percent = Math.min(99, base + weighted);
      send({ type: "progress", stage: weightKey, percent });
    };

    // 1) Restore and extract tables
    send({ type: "stage", message: "restore:start" });
    // We don't have fine-grained restore progress; emit start and end
    report(10, "restore");
    const tables = await extractMSSQLBackup(bakPath);
    report(100, "restore");
    send({ type: "stage", message: "restore:done" });

    // 2) Excel export
    send({ type: "stage", message: "excel:start" });
    await convertToExcel(tables, excelDir, (p) => {
      report(p.percent || 0, "excel");
      if (p.table)
        send({
          type: "excel",
          table: p.table,
          processedTables: p.processedTables,
          totalTables: p.totalTables,
        });
    });
    report(100, "excel");
    send({ type: "stage", message: "excel:done" });

    // 3) Zip
    send({ type: "stage", message: "zip:start" });
    const zipPath = await compressToZip(excelDir, (p) => {
      report(p.percent || 0, "zip");
    });
    report(100, "zip");
    send({ type: "stage", message: "zip:done" });

    // Final
    send({ type: "complete", download: zipPath, percent: 100 });
    return close();
  } catch (err) {
    send({ type: "error", message: err.message });
    return close();
  }
};
