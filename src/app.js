import express from "express";
import multer from "multer";
import path from "path";
import cors from "cors";
import convertRouter from "./routes/convert.routes.js";
import listRouter from "./routes/list.routes.js";
import {
  requestContext,
  responseHelpers,
} from "./middlewares/response.middleware.js";

const app = express();
const uploadDir = path.resolve("uploads");

// Enable CORS for browser requests
app.use(
  cors({
    origin: true, // reflect request origin
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: false,
  })
);

// setup multer untuk upload .bak
const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, uploadDir),
  filename: (_, file, cb) => cb(null, file.originalname),
});
const upload = multer({ storage });

app.use(requestContext);
app.use(responseHelpers);

app.use(express.json());
app.use("/convert", upload.single("bakFile"), convertRouter);
app.use("/list", listRouter);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
