import { Router } from "express";
import { listBakFiles } from "../controllers/list.controller.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const files = await listBakFiles();
    if (files.length === 0) {
      return res.fail(404, "No .bak files found");
    }
    return res.ok("Bak files listed successfully", files);
  } catch (err) {
    return res.fail(500, "Failed to list .bak files", err.message);
  }
});

export default router;
