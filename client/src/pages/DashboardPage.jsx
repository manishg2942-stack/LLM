import { useState } from "react";
import { useNavigate } from "react-router-dom";
import ResumeUploader from "../components/ResumeUploader";
import interviewService from "../services/interviewService";

function DashboardPage() {
  const navigate = useNavigate();
  const [difficulty, setDifficulty] = useState("Medium");
  const [topic, setTopic] = useState("DSA");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleStart = async () => {
    try {
      setIsLoading(true);
      setError("");
      const data = await interviewService.startInterview({ difficulty, topic });
      navigate(`/interview/${data.interviewId}`, {
        state: { initialMessage: data.message, difficulty, topic }
      });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to start interview");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <section className="mb-8 grid gap-6 lg:grid-cols-[1.3fr,0.7fr]">
        <div className="glass-panel p-8 shadow-glow">
          <p className="text-sm uppercase tracking-[0.2em] text-orange-200">Overview</p>
          <h1 className="mt-4 text-4xl font-semibold text-white">Practice interviews that adapt to your background</h1>
          <p className="mt-4 max-w-3xl text-base leading-8 text-slate-300">
            Pick a topic and difficulty, then answer in chat or voice. The interviewer will probe deeper,
            challenge shallow answers, and end with a structured evaluation.
          </p>
        </div>

        <div className="glass-panel p-6 shadow-glow">
          <h2 className="text-xl font-semibold text-white">Quick Start</h2>
          <div className="mt-5 space-y-4">
            <select
              value={difficulty}
              onChange={(event) => setDifficulty(event.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none"
            >
              <option>Easy</option>
              <option>Medium</option>
              <option>Hard</option>
            </select>
            <select
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none"
            >
              <option>DSA</option>
              <option>Backend</option>
              <option>System Design</option>
            </select>
            {error ? <p className="text-sm text-red-200">{error}</p> : null}
            <button
              type="button"
              onClick={handleStart}
              disabled={isLoading}
              className="w-full rounded-2xl bg-white px-4 py-3 font-semibold text-slate-950 transition hover:bg-orange-100"
            >
              {isLoading ? "Preparing..." : "Start Interview"}
            </button>
          </div>
        </div>
      </section>

      <ResumeUploader />
    </main>
  );
}

export default DashboardPage;
