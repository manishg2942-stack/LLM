import fs from "fs/promises";
import pdfParse from "pdf-parse";
import mammoth from "mammoth";
import AppError from "../utils/AppError.js";

const sectionKeywords = {
  skills: ["skills", "technologies", "tech stack", "tools"],
  projects: ["projects", "personal projects", "academic projects"],
  experience: ["experience", "work experience", "employment", "internship"]
};

const normalizeText = (text) =>
  text
    .replace(/\r/g, "")
    .replace(/\t/g, " ")
    .replace(/[ ]{2,}/g, " ")
    .trim();

const splitLines = (text) =>
  normalizeText(text)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

const collectSection = (lines, keywords) => {
  const sections = [];
  let capture = false;

  for (const line of lines) {
    const lower = line.toLowerCase();

    if (keywords.some((keyword) => lower.includes(keyword))) {
      capture = true;
      continue;
    }

    const hitsAnotherHeader = Object.values(sectionKeywords).some((items) =>
      items.some((keyword) => lower.includes(keyword))
    );

    if (capture && hitsAnotherHeader) {
      break;
    }

    if (capture) {
      sections.push(line.replace(/^[-*]\s*/, ""));
    }
  }

  return sections.slice(0, 8);
};

const inferSkills = (text) => {
  const knownSkills = [
    "javascript",
    "typescript",
    "react",
    "node.js",
    "node",
    "express",
    "mongodb",
    "mysql",
    "postgresql",
    "redis",
    "java",
    "python",
    "c++",
    "aws",
    "docker",
    "kubernetes",
    "rest api",
    "graphql",
    "tailwind",
    "system design"
  ];

  const lowerText = text.toLowerCase();
  return knownSkills
    .filter((skill) => lowerText.includes(skill))
    .map((skill) => skill.replace("node.js", "Node.js").replace("rest api", "REST API"));
};

export const parseResumeFile = async (file) => {
  if (!file) {
    throw new AppError("Resume file is required", 400);
  }

  const extension = file.originalname.split(".").pop()?.toLowerCase();
  let text = "";

  if (extension === "pdf") {
    const buffer = await fs.readFile(file.path);
    const parsed = await pdfParse(buffer);
    text = parsed.text;
  } else if (extension === "docx") {
    const parsed = await mammoth.extractRawText({ path: file.path });
    text = parsed.value;
  } else if (extension === "doc") {
    throw new AppError("DOC parsing is not fully supported. Please upload PDF or DOCX.", 400);
  } else {
    throw new AppError("Unsupported resume format", 400);
  }

  const lines = splitLines(text);

  return {
    resumeText: normalizeText(text),
    skills: Array.from(new Set([...collectSection(lines, sectionKeywords.skills), ...inferSkills(text)])).slice(0, 12),
    projects: collectSection(lines, sectionKeywords.projects),
    experience: collectSection(lines, sectionKeywords.experience)
  };
};
