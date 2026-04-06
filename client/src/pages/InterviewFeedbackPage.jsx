import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import interviewService from "../services/interviewService";

const ratingItems = [
  { key: "technicalKnowledge", label: "Technical Review" },
  { key: "problemSolving", label: "Problem Solving" },
  { key: "communication", label: "Language Speaking" },
  { key: "fluency", label: "Fumbling / Fluency" },
  { key: "resumeAlignment", label: "Resume Alignment" }
];

function InterviewFeedbackPage() {
  const { interviewId } = useParams();
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    interviewService
      .getInterviewResult(interviewId)
      .then(setResult)
      .catch((requestError) => {
        setError(requestError.response?.data?.message || "Unable to load interview feedback");
      });
  }, [interviewId]);

  if (error) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <p className="text-sm text-red-200">{error}</p>
      </main>
    );
  }

  if (!result) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <p className="text-sm text-slate-300">Loading feedback...</p>
      </main>
    );
  }

  const feedback = result.feedback || {};
  const ratings = feedback.detailedRatings || {};
  const analysis = feedback.analysis || {};

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <section className="glass-panel p-8 shadow-glow">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-emerald-200">Interview Feedback</p>
            <h1 className="mt-3 text-4xl font-semibold text-white">Detailed Analysis</h1>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">{feedback.summary || "No summary available."}</p>
          </div>
          <div className="rounded-3xl border border-emerald-300/20 bg-emerald-500/10 px-6 py-5 text-center">
            <p className="text-xs uppercase tracking-[0.2em] text-emerald-200">Overall Score</p>
            <p className="mt-2 text-4xl font-semibold text-white">{result.score || "--"}/10</p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {ratingItems.map((item) => (
            <div key={item.key} className="rounded-3xl border border-white/10 bg-slate-950/60 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{item.label}</p>
              <p className="mt-3 text-3xl font-semibold text-white">{ratings[item.key] || "--"}/10</p>
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-3xl border border-sky-300/15 bg-sky-500/10 p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-sky-200">Quick Verdict</p>
          <p className="mt-3 text-base leading-8 text-sky-50">
            {analysis.overallReview || feedback.summary || "Your detailed interview analysis is shown below."}
          </p>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-3xl border border-white/10 bg-slate-950/60 p-5">
            <h2 className="text-lg font-semibold text-white">Strengths</h2>
            <div className="mt-3 space-y-2 text-sm leading-7 text-slate-300">
              {(feedback.strengths || []).length
                ? feedback.strengths.map((item, index) => <p key={`strength-${index}`}>• {item}</p>)
                : <p>No strengths captured.</p>}
            </div>
          </div>
          <div className="rounded-3xl border border-white/10 bg-slate-950/60 p-5">
            <h2 className="text-lg font-semibold text-white">Weaknesses</h2>
            <div className="mt-3 space-y-2 text-sm leading-7 text-slate-300">
              {(feedback.weaknesses || []).length
                ? feedback.weaknesses.map((item, index) => <p key={`weakness-${index}`}>• {item}</p>)
                : <p>No weaknesses captured.</p>}
            </div>
          </div>
          <div className="rounded-3xl border border-white/10 bg-slate-950/60 p-5">
            <h2 className="text-lg font-semibold text-white">Suggestions</h2>
            <div className="mt-3 space-y-2 text-sm leading-7 text-slate-300">
              {(feedback.suggestions || []).length
                ? feedback.suggestions.map((item, index) => <p key={`suggestion-${index}`}>• {item}</p>)
                : <p>No suggestions captured.</p>}
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-3xl border border-white/10 bg-black/20 p-5">
            <h2 className="text-lg font-semibold text-white">Technical Review</h2>
            <p className="mt-3 text-sm leading-7 text-slate-300">{analysis.technicalReview || "No technical review available."}</p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-black/20 p-5">
            <h2 className="text-lg font-semibold text-white">Language Speaking</h2>
            <p className="mt-3 text-sm leading-7 text-slate-300">{analysis.communicationReview || "No communication review available."}</p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-black/20 p-5">
            <h2 className="text-lg font-semibold text-white">Fumbling / Fluency</h2>
            <p className="mt-3 text-sm leading-7 text-slate-300">{analysis.fluencyReview || "No fluency review available."}</p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-black/20 p-5">
            <h2 className="text-lg font-semibold text-white">Resume Review</h2>
            <p className="mt-3 text-sm leading-7 text-slate-300">{analysis.resumeReview || "No resume review available."}</p>
          </div>
        </div>

        <div className="mt-6 rounded-3xl border border-orange-300/15 bg-orange-500/10 p-5">
          <h2 className="text-lg font-semibold text-white">Overall Analysis</h2>
          <p className="mt-3 text-sm leading-7 text-orange-50">{analysis.overallReview || "No overall review available."}</p>
        </div>

        <div className="mt-6">
          <Link
            to={`/interview/${interviewId}`}
            className="inline-flex rounded-full border border-white/10 bg-white/10 px-5 py-3 text-sm font-medium text-white transition hover:bg-white/15"
          >
            Back to interview chat
          </Link>
        </div>
      </section>
    </main>
  );
}

export default InterviewFeedbackPage;
