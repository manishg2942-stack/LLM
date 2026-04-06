function DsaProblemPanel({ problem }) {
  if (!problem) {
    return null;
  }

  return (
    <section className="glass-panel p-6 shadow-glow">
      <div className="border-b border-white/10 pb-4">
        <p className="text-sm uppercase tracking-[0.2em] text-emerald-200">DSA Problem</p>
        <h2 className="mt-3 text-2xl font-semibold text-white">{problem.title}</h2>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-200">{problem.statement}</p>
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        <div className="rounded-3xl border border-white/10 bg-slate-950/60 p-4">
          <h3 className="text-sm font-semibold text-white">Input Format</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-300">{problem.inputFormat}</p>
        </div>
        <div className="rounded-3xl border border-white/10 bg-slate-950/60 p-4">
          <h3 className="text-sm font-semibold text-white">Output Format</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-300">{problem.outputFormat}</p>
        </div>
      </div>

      <div className="mt-5 rounded-3xl border border-white/10 bg-slate-950/60 p-4">
        <h3 className="text-sm font-semibold text-white">Constraints</h3>
        <div className="mt-3 space-y-2 text-sm leading-7 text-slate-300">
          {problem.constraints?.length
            ? problem.constraints.map((constraint, index) => <p key={`constraint-${index}`}>• {constraint}</p>)
            : <p>No constraints provided.</p>}
        </div>
      </div>

      <div className="mt-5 grid gap-4">
        {(problem.examples || []).map((example, index) => (
          <div key={`example-${index}`} className="rounded-3xl border border-white/10 bg-black/20 p-4">
            <h3 className="text-sm font-semibold text-white">Example {index + 1}</h3>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-3">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Input</p>
                <p className="mt-2 whitespace-pre-wrap font-mono text-sm text-slate-100">{example.input}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-3">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Output</p>
                <p className="mt-2 whitespace-pre-wrap font-mono text-sm text-slate-100">{example.output}</p>
              </div>
            </div>
            {example.explanation ? (
              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-300">{example.explanation}</p>
            ) : null}
          </div>
        ))}
      </div>

      <div className="mt-5 rounded-3xl border border-orange-300/15 bg-orange-500/10 p-4">
        <h3 className="text-sm font-semibold text-white">Suggested Test Cases</h3>
        <div className="mt-3 space-y-2 text-sm leading-7 text-orange-50">
          {problem.testCases?.length
            ? problem.testCases.map((testCase, index) => <p key={`test-case-${index}`}>• {testCase}</p>)
            : <p>No test cases provided.</p>}
        </div>
      </div>
    </section>
  );
}

export default DsaProblemPanel;
