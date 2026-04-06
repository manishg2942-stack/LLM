import express from "express";
import { listCompilerLanguages, runCode } from "../controllers/compilerController.js";
import protect from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.get("/languages", listCompilerLanguages);
router.post("/execute", runCode);

export default router;
