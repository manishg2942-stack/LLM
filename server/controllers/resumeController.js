import fs from "fs/promises";
import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import { parseResumeFile } from "../services/resumeParserService.js";
import AppError from "../utils/AppError.js";

export const uploadResume = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError("Resume file is required", 400);
  }

  const parsed = await parseResumeFile(req.file);

  const user = await User.findByIdAndUpdate(
    req.user._id,
    {
      parsedResume: {
        ...parsed,
        fileName: req.file.originalname,
        uploadedAt: new Date()
      }
    },
    { new: true }
  ).select("-password");

  await fs.unlink(req.file.path).catch(() => {});

  res.json({
    message: "Resume uploaded successfully",
    parsedResume: user.parsedResume
  });
});
