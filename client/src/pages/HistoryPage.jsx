import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import interviewService from "../services/interviewService";

function HistoryPage() {
  const [interviews, setInterviews] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    interviewService
      .getHistory()
      .then(setInterviews)
      .catch((requestError) => {
        setError(requestError.response?.data?.message || "Failed to load history");
      });
  }, []);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <section className="glass-panel p-8 shadow-glow">
        <p className="text-sm uppercase tracking-[0.2em] text-sky-200">Interview History</p>
        <h1 className="mt-4 text-4xl font-semibold text-white">Track how your performance is changing</h1>
        {error ? <p className="mt-4 text-sm text-red-200">{error}</p> : null}

        <div className="mt-8 space-y-4">
          {interviews.length ? (
            interviews.map((interview) => (
              <Link
                key={interview._id}
                to={`/interview/${interview._id}`}
                className="flex flex-col gap-3 rounded-3xl border border-white/10 bg-black/20 p-5 transition hover:border-orange-300/30"
              >
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span className="rounded-full bg-orange-500/15 px-3 py-1 text-orange-100">{interview.topic}</span>
                  <span className="rounded-full bg-sky-500/15 px-3 py-1 text-sky-100">{interview.difficulty}</span>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-slate-200">{interview.status}</span>
                  <span className="text-slate-400">
                    {new Date(interview.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <p className="max-w-3xl text-sm leading-7 text-slate-300">
                    {interview.feedback?.summary || "Interview in progress. Click to continue."}
                  </p>
                  <span className="text-2xl font-semibold text-white">
                    {interview.score ? `${interview.score}/10` : "--"}
                  </span>
                </div>
              </Link>
            ))
          ) : (
            <div className="rounded-3xl border border-dashed border-white/15 bg-black/10 p-8 text-sm text-slate-300">
              No interviews yet. Start one from the dashboard.
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

export default HistoryPage;
