import fs from "fs";
import path from "path";
import archiver from "archiver";

export const compressToZip = (folderPath, onProgress) => {
  return new Promise((resolve, reject) => {
    const zipPath = `${folderPath}.zip`;
    const output = fs.createWriteStream(zipPath);
    const archive = archiver("zip", { zlib: { level: 9 } });

    output.on("close", () => resolve(zipPath));
    output.on("error", (err) => reject(err));
    archive.on("error", (err) => reject(err));

    if (typeof onProgress === "function") {
      archive.on("progress", (progress) => {
        const { entries } = progress || {};
        const total = (entries && entries.total) || 1;
        const processed = (entries && entries.processed) || 0;
        const percent = Math.min(100, Math.round((processed / total) * 100));
        onProgress({ type: "zip", processed, total, percent });
      });
    }

    archive.pipe(output);
    archive.directory(folderPath, false);
    archive.finalize();
  });
};
