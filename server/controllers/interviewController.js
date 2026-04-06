import Interview from "../models/Interview.js";
import asyncHandler from "../utils/asyncHandler.js";
import AppError from "../utils/AppError.js";
import {
  generateDsaProblem,
  generateNextInterviewTurn,
  generateQuestionsFromResume
} from "../services/geminiService.js";

const parseFeedbackPayload = (text) => {
  const trimmed = text.trim();

  if (!trimmed.startsWith("{")) {
    return null;
  }

  try {
    return JSON.parse(trimmed);
  } catch {
    return null;
  }
};

const formatCompilerContext = (compilerContext) => {
  if (!compilerContext?.source?.trim()) {
    return "";
  }

  const sections = [
    "Current compiler context from the candidate:",
    `Language: ${compilerContext.language || "unknown"}`,
    compilerContext.version ? `Runtime version: ${compilerContext.version}` : null,
    compilerContext.stdin?.trim() ? `Custom input:\n${compilerContext.stdin.trim()}` : null,
    compilerContext.lastExecution?.compile?.stderr
      ? `Compile stderr:\n${compilerContext.lastExecution.compile.stderr}` 
      : null,
    compilerContext.lastExecution?.run?.stdout
      ? `Run stdout:\n${compilerContext.lastExecution.run.stdout}`
      : null,
    compilerContext.lastExecution?.run?.stderr
      ? `Run stderr:\n${compilerContext.lastExecution.run.stderr}`
      : null,
    compilerContext.error ? `Compiler error:\n${compilerContext.error}` : null,
    `Candidate code:\n\`\`\`${compilerContext.language || ""}\n${compilerContext.source.trim()}\n\`\`\``,
    "Use this code context when relevant. If you notice syntax mistakes, logic bugs, edge cases, or complexity issues, ask one short follow-up about them."
  ];

  return sections.filter(Boolean).join("\n\n");
};

const getFirstName = (fullName = "") => fullName.trim().split(/\s+/)[0] || "Tell me";

const getDsaWarmupQuestion = async ({ answerCount, resumeText, candidateName }) => {
  const firstName = getFirstName(candidateName);

  if (answerCount <= 1) {
    if (resumeText) {
      const generatedQuestions = await generateQuestionsFromResume(resumeText);
      return (
        generatedQuestions.find((question) => question && !/dsa|array|string|tree|graph|linked list|dp/i.test(question)) ||
        `${firstName}, tell me about one project where your engineering decisions really mattered.`
      );
    }

    return `${firstName}, tell me about a project or feature you're genuinely proud of.`;
  }

  if (answerCount === 2) {
    return `${firstName}, what kind of engineering problems do you enjoy most, and why?`;
  }

  return null;
};

export const startInterview = asyncHandler(async (req, res) => {
  const { difficulty = "Medium", topic = "DSA" } = req.body;
  const resumeText = req.user.parsedResume?.resumeText || "";
  let starterQuestions = [];
  let openingQuestion =
    "Tell me about your background and then we will move into a technical question.";

  if (topic === "DSA") {
    const firstName = getFirstName(req.user.name || "");
    openingQuestion = resumeText
      ? `${firstName}, start with a quick intro and tell me about the engineering work you've done recently.`
      : "Start with a quick introduction, then tell me about a problem you solved recently.";
    starterQuestions = [openingQuestion];
  } else {
    starterQuestions = resumeText
      ? await generateQuestionsFromResume(resumeText)
      : ["Tell me about yourself and one project you are most proud of."];

    openingQuestion =
      starterQuestions[0] ||
      "Tell me about your background and then we will move into a technical question.";
  }

  const interview = await Interview.create({
    userId: req.user._id,
    resumeText,
    difficulty,
    topic,
    dsaProblem: null,
    questions: [openingQuestion],
    messages: [
      {
        role: "assistant",
        content: openingQuestion
      }
    ]
  });

  res.status(201).json({
    interviewId: interview._id,
    message: openingQuestion,
    dsaProblem: null,
    suggestedQuestions: starterQuestions
  });
});

export const answerInterview = asyncHandler(async (req, res) => {
  const {
    interviewId,
    answer,
    endInterview = false,
    durationSeconds = 0,
    compilerContext = null,
    voiceStyle = "calm_indian"
  } = req.body;

  if (!interviewId || !answer) {
    throw new AppError("Interview ID and answer are required", 400);
  }

  const interview = await Interview.findOne({
    _id: interviewId,
    userId: req.user._id
  });

  if (!interview) {
    throw new AppError("Interview not found", 404);
  }

  if (interview.status === "completed") {
    return res.json({
      completed: true,
      feedback: interview.feedback,
      score: interview.score
    });
  }

  interview.answers.push(answer);
  interview.messages.push({ role: "user", content: answer });
  interview.durationSeconds = durationSeconds;

  const compilerNotes = formatCompilerContext(compilerContext);
  const modelMessages = [...interview.messages];

  if (compilerNotes) {
    modelMessages.push({
      role: "system",
      content: compilerNotes
    });
  }

  if (interview.topic === "DSA" && !interview.dsaProblem && !endInterview) {
    const warmupQuestion = await getDsaWarmupQuestion({
      answerCount: interview.answers.length,
      resumeText: interview.resumeText,
      candidateName: req.user.name || ""
    });

    if (warmupQuestion) {
      interview.questions.push(warmupQuestion);
      interview.messages.push({ role: "assistant", content: warmupQuestion });
      await interview.save();

      return res.json({
        completed: false,
        message: warmupQuestion,
        dsaProblem: null
      });
    }

    const dsaProblem = await generateDsaProblem({
      candidateName: req.user.name || "",
      resumeText: interview.resumeText,
      difficulty: interview.difficulty
    });

    interview.dsaProblem = dsaProblem;
    interview.questions.push(dsaProblem.title);
    interview.messages.push({ role: "assistant", content: dsaProblem.starterPrompt });
    await interview.save();

    return res.json({
      completed: false,
      message: dsaProblem.starterPrompt,
      dsaProblem
    });
  }

  const assistantReply = await generateNextInterviewTurn({
    candidateName: req.user.name || "",
    resumeText: interview.resumeText,
    difficulty: interview.difficulty,
    topic: interview.topic,
    voiceStyle,
    messages: [
      ...modelMessages,
      ...(endInterview
        ? [{ role: "user", content: "Please end the interview and provide final feedback." }]
        : [])
    ]
  });

  const feedback = parseFeedbackPayload(assistantReply);

  if (feedback) {
    interview.status = "completed";
    interview.feedback = {
      strengths: feedback.strengths || [],
      weaknesses: feedback.weaknesses || [],
      suggestions: feedback.suggestions || [],
      summary: feedback.summary || "",
      detailedRatings: {
        technicalKnowledge: Number(feedback.detailedRatings?.technicalKnowledge) || null,
        problemSolving: Number(feedback.detailedRatings?.problemSolving) || null,
        communication: Number(feedback.detailedRatings?.communication) || null,
        fluency: Number(feedback.detailedRatings?.fluency) || null,
        resumeAlignment: Number(feedback.detailedRatings?.resumeAlignment) || null
      },
      analysis: {
        technicalReview: feedback.analysis?.technicalReview || "",
        communicationReview: feedback.analysis?.communicationReview || "",
        fluencyReview: feedback.analysis?.fluencyReview || "",
        resumeReview: feedback.analysis?.resumeReview || "",
        overallReview: feedback.analysis?.overallReview || ""
      }
    };
    interview.score = Number(feedback.score) || null;
    await interview.save();

    return res.json({
      completed: true,
      message: "The interview is complete. Open the feedback page to see your detailed analysis.",
      feedback: interview.feedback,
      score: interview.score
    });
  }

  interview.questions.push(assistantReply);
  interview.messages.push({ role: "assistant", content: assistantReply });
  await interview.save();

  res.json({
    completed: false,
    message: assistantReply,
    dsaProblem: interview.dsaProblem || null
  });
});

export const getInterviewResult = asyncHandler(async (req, res) => {
  const interview = await Interview.findOne({
    _id: req.params.interviewId,
    userId: req.user._id
  });

  if (!interview) {
    throw new AppError("Interview not found", 404);
  }

  res.json(interview);
});

export const getInterviewHistory = asyncHandler(async (req, res) => {
  const interviews = await Interview.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .select("topic difficulty score status createdAt feedback.summary");

  res.json(interviews);
});
