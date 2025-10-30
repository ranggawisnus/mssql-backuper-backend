import { exec } from "child_process";
import { paths } from "../config/config";
import path from "path";

export async function compressToRAR(baseName, files) {
  const rarName = baseName.replace(".bak", "_EXPORT.rar");
  const rarPath = path.join(paths.exportDir, rarName);

  return new Promise((resolve, reject) => {
    const cmd = `rar a -ep1 "${rarPath}" ${files.join(" ")}`;
    exec(cmd, (err) => {
      if (err) reject(err);
      else resolve(rarPath);
    });
  });
}
