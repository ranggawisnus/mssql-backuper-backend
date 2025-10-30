import fs from "fs/promises";
import path from "path";

export async function listBakFiles() {
  const uploadDir = path.resolve("uploads");
  const files = await fs.readdir(uploadDir, { withFileTypes: true });
  return files
    .filter((dirent) => dirent.isFile())
    .map((dirent) => dirent.name)
    .filter((name) => name.toLowerCase().endsWith(".bak"));
}

export async function exportExists(fileName) {
  const exportName = fileName.replace(".bak", "_EXPORT.rar");
  const exportPath = path.join(paths.exportDir, exportName);
  try {
    await fs.access(exportPath);
    return exportPath;
  } catch {
    return null;
  }
}
