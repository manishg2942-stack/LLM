function InterviewSidebar({
  difficulty,
  setDifficulty,
  topic,
  setTopic,
  timer,
  canChangeSettings,
  onStart,
  isStarting,
  compilerOpen,
  onToggleCompiler
}) {
  return (
    <aside className="glass-panel h-fit p-6 shadow-glow">
      <p className="text-sm uppercase tracking-[0.2em] text-sky-200">Interview Setup</p>
      <div className="mt-5 space-y-5">
        <div>
          <label className="mb-2 block text-sm font-medium text-white">Difficulty</label>
          <select
            value={difficulty}
            onChange={(event) => setDifficulty(event.target.value)}
            disabled={!canChangeSettings}
            className="w-full rounded-2xl border border-white/10 bg-slate-900 px-4 py-3 text-sm text-white outline-none ring-0"
          >
            <option>Easy</option>
            <option>Medium</option>
            <option>Hard</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-white">Topic</label>
          <select
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            disabled={!canChangeSettings}
            className="w-full rounded-2xl border border-white/10 bg-slate-900 px-4 py-3 text-sm text-white outline-none ring-0"
          >
            <option>DSA</option>
            <option>Backend</option>
            <option>System Design</option>
          </select>
        </div>

        <div className="rounded-2xl border border-orange-300/15 bg-orange-500/10 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-orange-200">Timer</p>
          <p className="mt-2 text-3xl font-semibold text-white">{timer}</p>
        </div>

        <button
          type="button"
          onClick={onStart}
          disabled={!canChangeSettings || isStarting}
          className="w-full rounded-2xl bg-white px-4 py-3 font-semibold text-slate-950 transition hover:bg-orange-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isStarting ? "Starting..." : "Start Interview"}
        </button>

        <button
          type="button"
          onClick={onToggleCompiler}
          className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 font-medium text-white transition hover:bg-white/15"
        >
          {compilerOpen ? "Close Compiler" : "Open Compiler"}
        </button>
      </div>
    </aside>
  );
}

export default InterviewSidebar;
