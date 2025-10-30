import fs from "fs/promises";
import path from "path";

export async function listBakFiles() {
  const uploadDir = path.resolve("uploads");
  const outputDir = path.resolve("outputs");
  const files = await fs.readdir(uploadDir, { withFileTypes: true });

  // Filter .bak files saja
  const bakFiles = files
    .filter((dirent) => dirent.isFile())
    .map((dirent) => dirent.name)
    .filter((name) => name.toLowerCase().endsWith(".bak"));

  // Return array of object dengan tambahan isZipExist flag
  const result = await Promise.all(
    bakFiles.map(async (bakName) => {
      const baseName = bakName.replace(/\.bak$/i, "");
      const zipName = `${baseName}.zip`;
      const zipPath = path.join(outputDir, zipName);

      const isZipExist = await fileExists(zipPath);

      return {
        bak: bakName,
        isZipExist,
      };
    })
  );

  return result;
}

// Helper untuk cek eksistensi file
async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}
