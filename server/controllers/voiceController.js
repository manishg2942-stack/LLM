import fs from "fs/promises";
import asyncHandler from "../utils/asyncHandler.js";
import AppError from "../utils/AppError.js";
import { synthesizeSpeech, transcribeAudioFile } from "../services/geminiService.js";

export const transcribeVoice = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError("Audio file is required", 400);
  }

  const text = await transcribeAudioFile(req.file.path);
  await fs.unlink(req.file.path).catch(() => {});

  res.json({ text });
});

export const speakText = asyncHandler(async (req, res) => {
  const { text, voiceStyle = "calm_indian" } = req.body;

  if (!text) {
    throw new AppError("Text is required", 400);
  }

  const audio = await synthesizeSpeech(text, voiceStyle);
  res.json(audio);
});
