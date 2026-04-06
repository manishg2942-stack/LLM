import asyncHandler from "../utils/asyncHandler.js";
import { executeCode, getCompilerLanguages } from "../services/compilerService.js";

export const listCompilerLanguages = asyncHandler(async (_req, res) => {
  const languages = await getCompilerLanguages();
  res.json({ languages });
});

export const runCode = asyncHandler(async (req, res) => {
  const result = await executeCode(req.body);
  res.json(result);
});
