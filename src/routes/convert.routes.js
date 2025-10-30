import express from "express";
import {
  convertBakToExcel,
  convertBakByName,
  convertBakByNameStream,
} from "../controllers/convert.controller.js";

const router = express.Router();

router.post("/", convertBakToExcel);
router.post("/file", convertBakByName);
router.post("/file/stream", convertBakByNameStream);

export default router;
