import express from "express";
import {
  answerInterview,
  getInterviewHistory,
  getInterviewResult,
  startInterview
} from "../controllers/interviewController.js";
import protect from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.post("/start", startInterview);
router.post("/answer", answerInterview);
router.get("/result/:interviewId", getInterviewResult);
router.get("/history", getInterviewHistory);

export default router;
