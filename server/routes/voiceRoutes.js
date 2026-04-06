import express from "express";
import { speakText, transcribeVoice } from "../controllers/voiceController.js";
import protect from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.use(protect);

router.post("/transcribe", upload.single("audio"), transcribeVoice);
router.post("/speak", speakText);

export default router;
