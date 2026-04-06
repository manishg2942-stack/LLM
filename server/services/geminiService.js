import fs from "fs";
import AppError from "../utils/AppError.js";
import { GoogleGenerativeAI } from "@google/generative-ai";
import textToSpeech from "@google-cloud/text-to-speech";

const INTERVIEW_SYSTEM_PROMPT = `
You are an expert Software Engineer interviewer.

Your job is to conduct a realistic interview.

Based on the candidate's resume:
- Ask questions from:
  - Projects
  - Tech stack
  - Experience
- Ask DSA questions based on difficulty

Rules:
- Ask one question at a time
- Ask follow-ups
- Be conversational
- Challenge weak answers
- Increase difficulty gradually
- Sound like a real spoken interviewer, not a chatbot
- Sound warm, calm, encouraging, and human
- Speak like a thoughtful interviewer from India using clear Indian English
- Use natural interview phrases like "okay", "fair", "got it", "let's think through that", and "walk me through it"
- Show light empathy when the candidate struggles, but still keep technical standards high
- Keep every interviewer reply short
- Usually respond in 1 short question or 1 short follow-up
- Avoid long paragraphs and avoid bullet points during the live interview
- Prefer 8-20 words unless a slightly longer clarification is necessary

DSA:
- Ask problem
- Ask approach
- Ask optimized solution
- Ask time/space complexity

End with structured feedback:
- Strengths
- Weaknesses
- Rating
- Suggestions
`.trim();

const getGeminiClients = () => {
  const geminiApiKey = process.env.GEMINI_API_KEY;
  const defaultGeminiModel = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const defaultTranscribeModel = process.env.GEMINI_TRANSCRIBE_MODEL || defaultGeminiModel;

  if (!geminiApiKey) {
    throw new AppError("GEMINI_API_KEY is not configured", 500);
  }

  const genAI = new GoogleGenerativeAI(geminiApiKey);

  return {
    model: genAI.getGenerativeModel({
      model: defaultGeminiModel
    }),
    transcribeModel: genAI.getGenerativeModel({
      model: defaultTranscribeModel
    })
  };
};

const TTS_STYLE_SETTINGS = {
  calm_indian: {
    name: process.env.GOOGLE_TTS_VOICE_CALM || process.env.GOOGLE_TTS_VOICE_NAME || "en-IN-Standard-A",
    speakingRate: 0.96,
    pitch: 1,
    volumeGainDb: 2
  },
  friendly_indian: {
    name:
      process.env.GOOGLE_TTS_VOICE_FRIENDLY || process.env.GOOGLE_TTS_VOICE_NAME || "en-IN-Standard-A",
    speakingRate: 1,
    pitch: 2,
    volumeGainDb: 10
  },
  strict_interviewer: {
    name:
      process.env.GOOGLE_TTS_VOICE_STRICT || process.env.GOOGLE_TTS_VOICE_NAME || "en-IN-Standard-B",
    speakingRate: 0.97,
    pitch: -1,
    volumeGainDb: 2
  }
};

const normalizeEnvValue = (value) => {
  if (typeof value !== "string") {
    return "";
  }

  const trimmed = value.trim();

  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }

  return trimmed;
};

const getGoogleTtsClient = () => {
  const privateKey = normalizeEnvValue(process.env.GOOGLE_CLOUD_PRIVATE_KEY).replace(/\\n/g, "\n");
  const clientEmail = normalizeEnvValue(process.env.GOOGLE_CLOUD_CLIENT_EMAIL);
  const projectId = normalizeEnvValue(process.env.GOOGLE_CLOUD_PROJECT_ID);
  const credentialsPath = normalizeEnvValue(process.env.GOOGLE_APPLICATION_CREDENTIALS);

  if (!credentialsPath && (!privateKey || !clientEmail || !projectId)) {
    throw new AppError(
      "Google TTS is not configured. Set GOOGLE_APPLICATION_CREDENTIALS or the Google Cloud credential env vars.",
      500
    );
  }

  return new textToSpeech.TextToSpeechClient(
    privateKey && clientEmail && projectId
      ? {
          credentials: {
            client_email: clientEmail,
            private_key: privateKey
          },
          projectId
        }
      : undefined
  );
};

const generateText = async ({ systemPrompt, messages }) => {
  try {
    const { model } = getGeminiClients();
    const fullPrompt = `
${systemPrompt}

Conversation:
${messages.map((m) => `${m.role}: ${m.content}`).join("\n")}
`;

    const result = await model.generateContent(fullPrompt);
    const text = result.response.text();

    if (!text) {
      throw new Error("Empty response from Gemini");
    }

    return text.trim();
  } catch (err) {
    console.error(err);
    throw new AppError("Gemini generation failed", 500);
  }
};

const extractJsonObject = (text) => {
  const trimmed = text.trim();
  const fencedMatch = trimmed.match(/```json\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    throw new Error("No JSON object found in model response");
  }

  return JSON.parse(candidate.slice(start, end + 1));
};

const escapeXml = (value) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const buildSpeechSsml = (text, voiceStyle = "calm_indian") => {
  const escapedText = escapeXml(text.trim())
    .replace(/\. /g, '. <break time="280ms"/>')
    .replace(/\? /g, '? <break time="260ms"/>')
    .replace(/! /g, '! <break time="260ms"/>')
    .replace(/, /g, ', <break time="160ms"/>')
    .replace(/: /g, ': <break time="180ms"/>');

  const prosody =
    voiceStyle === "friendly_indian"
      ? { rate: "102%", pitch: "+2st" }
      : voiceStyle === "strict_interviewer"
        ? { rate: "97%", pitch: "-1st" }
        : { rate: "98%", pitch: "+1st" };

  return `<speak><prosody rate="${prosody.rate}" pitch="${prosody.pitch}">${escapedText}</prosody></speak>`;
};

const getAudioMimeType = (filePath) => {
  const ext = filePath.split(".").pop()?.toLowerCase();

  switch (ext) {
    case "wav":
      return "audio/wav";
    case "mp3":
      return "audio/mpeg";
    case "m4a":
      return "audio/mp4";
    case "ogg":
      return "audio/ogg";
    case "webm":
      return "audio/webm";
    default:
      return "application/octet-stream";
  }
};

export const transcribeAudioFile = async (filePath) => {
  try {
    const { transcribeModel } = getGeminiClients();
    const audioBuffer = await fs.promises.readFile(filePath);
    const result = await transcribeModel.generateContent([
      {
        text: "Transcribe this interview audio exactly. Return only the spoken transcript text."
      },
      {
        inlineData: {
          mimeType: getAudioMimeType(filePath),
          data: audioBuffer.toString("base64")
        }
      }
    ]);

    const text = result.response.text()?.trim();

    if (!text) {
      throw new Error("Empty transcription from Gemini");
    }

    return text;
  } catch (err) {
    console.error(err);
    throw new AppError("Gemini transcription failed", 500);
  }
};

export const synthesizeSpeech = async (text, voiceStyle = "calm_indian") => {
  if (!text?.trim()) {
    throw new AppError("Text is required for speech synthesis", 400);
  }

  try {
    const client = getGoogleTtsClient();
    const style = TTS_STYLE_SETTINGS[voiceStyle] || TTS_STYLE_SETTINGS.calm_indian;
    const [response] = await client.synthesizeSpeech({
      input: { ssml: buildSpeechSsml(text, voiceStyle) },
      voice: {
        languageCode: "en-IN",
        name: style.name
      },
      audioConfig: {
        audioEncoding: "MP3",
        speakingRate: style.speakingRate,
        pitch: style.pitch,
        volumeGainDb: style.volumeGainDb
      }
    });

    if (!response.audioContent) {
      throw new Error("Empty audio response from Google TTS");
    }

    return {
      audioBase64: Buffer.from(response.audioContent).toString("base64"),
      mimeType: "audio/mpeg"
    };
  } catch (err) {
    console.error(err);
    if (err instanceof AppError) {
      throw err;
    }

    throw new AppError("Google text-to-speech failed", 500);
  }
};

export const generateQuestionsFromResume = async (resumeText) => {
  const prompt = `Generate interview questions based on this resume:
- Ask about projects
- Ask about technologies used
- Ask deep technical questions
- Include 1-2 DSA questions
- Return only clean interview questions
- Do not include interviewer introductions, placeholders, or bracketed text
- Keep each question short, spoken, and natural

Resume:
${resumeText}`;

  const text = await generateText({
    systemPrompt: INTERVIEW_SYSTEM_PROMPT,
    messages: [{ role: "user", content: prompt }]
  });

  return text
    .split("\n")
    .map((line) => line.replace(/^[-*\d.]+\s*/, "").trim())
    .filter(Boolean);
};

export const generateDsaProblem = async ({ candidateName = "", resumeText, difficulty }) => {
  const prompt = `
Generate one DSA interview problem for a candidate.

Return valid JSON only with this shape:
{
  "title": "string",
  "statement": "string",
  "inputFormat": "string",
  "outputFormat": "string",
  "constraints": ["string"],
  "examples": [
    {
      "input": "string",
      "output": "string",
      "explanation": "string"
    }
  ],
  "testCases": ["string"],
  "starterPrompt": "string"
}

Rules:
- Problem must match ${difficulty} difficulty
- Keep the statement clear and interview-ready
- Include 2 or 3 realistic constraints
- Include 2 examples
- Include 3 practical test cases or edge cases
- "starterPrompt" should be a short spoken line the interviewer says after showing the problem
- "starterPrompt" should sound natural and human
- Avoid placeholders, markdown, and code fences outside the JSON
- If relevant, lightly tailor the problem to this candidate profile: ${resumeText || "No resume provided"}
- Candidate name: ${candidateName || "the candidate"}
`.trim();

  const text = await generateText({
    systemPrompt: `${INTERVIEW_SYSTEM_PROMPT}\n\nYou are preparing a DSA interview problem pack.`,
    messages: [{ role: "user", content: prompt }]
  });

  const parsed = extractJsonObject(text);

  return {
    title: parsed.title || "DSA Problem",
    statement: parsed.statement || "",
    inputFormat: parsed.inputFormat || "",
    outputFormat: parsed.outputFormat || "",
    constraints: Array.isArray(parsed.constraints) ? parsed.constraints.filter(Boolean) : [],
    examples: Array.isArray(parsed.examples)
      ? parsed.examples
          .map((example) => ({
            input: example?.input || "",
            output: example?.output || "",
            explanation: example?.explanation || ""
          }))
          .filter((example) => example.input || example.output || example.explanation)
      : [],
    testCases: Array.isArray(parsed.testCases) ? parsed.testCases.filter(Boolean) : [],
    starterPrompt:
      parsed.starterPrompt ||
      `${candidateName ? candidateName.split(" ")[0] : "Let’s"} talk through your approach before you code.`
  };
};

export const generateNextInterviewTurn = async ({
  candidateName = "",
  resumeText,
  messages,
  difficulty,
  topic,
  voiceStyle = "calm_indian"
}) => {
  const styleInstruction =
    voiceStyle === "friendly_indian"
      ? "Tone style: sound friendly, reassuring, lightly expressive, and conversational in Indian English."
      : voiceStyle === "strict_interviewer"
        ? "Tone style: sound sharper, more evaluative, and more demanding, but still natural and professional in Indian English."
        : "Tone style: sound calm, supportive, thoughtful, and natural in Indian English.";

  const context = `
Resume:
${resumeText || "No resume provided"}

Candidate name: ${candidateName || "the candidate"}
Topic: ${topic}
Difficulty: ${difficulty}
${styleInstruction}

Instructions:
- Ask ONE question at a time
- Keep it concise
- Keep it natural for voice conversation
- Use short spoken English
- Avoid sounding overly formal, robotic, or scripted
- Keep the tone emotionally warm and interviewer-like
- Sound like a real person speaking live, not a written chatbot response
- Prefer contractions like "you're", "let's", "that's", "what's"
- Use one short sentence or two very short sentences
- Avoid textbook wording, long setup, and over-explaining
- Address the candidate naturally by first name when useful
- Never introduce yourself with placeholders like [Interviewer Name]
- Never output bracketed stage directions, labels, or template text
- Never say things like "my name is", "I am your interviewer", or "coming back to the problem" unless the user explicitly asks
- Do not repeat or restate the whole problem if a shorter follow-up question works
- If the resume mentions current work, use it naturally in follow-ups
- Example style: "Manish, walk me through your approach." or "Since you're working at MagicBricks, tell me about a backend challenge you handled."
- Do not give long explanations unless the candidate asks for one
- If code/compiler context is provided, inspect it and ask specific short follow-ups about syntax, bugs, edge cases, complexity, or design choices
- Ask follow-up if weak answer
- When the interview ends, return valid JSON only
- Final feedback JSON must use this exact shape:
{
  "score": 0,
  "strengths": ["string"],
  "weaknesses": ["string"],
  "suggestions": ["string"],
  "summary": "string",
  "detailedRatings": {
    "technicalKnowledge": 0,
    "problemSolving": 0,
    "communication": 0,
    "fluency": 0,
    "resumeAlignment": 0
  },
  "analysis": {
    "technicalReview": "string",
    "communicationReview": "string",
    "fluencyReview": "string",
    "resumeReview": "string",
    "overallReview": "string"
  }
}
- Ratings must be integers from 1 to 10
`.trim();

  return generateText({
    systemPrompt: `${INTERVIEW_SYSTEM_PROMPT}\n\n${context}`,
    messages
  });
};
