import { useEffect, useMemo, useState } from "react";
import compilerService from "../services/compilerService";

const LANGUAGE_PREFERENCE = ["javascript", "python", "java", "cpp"];

const CODE_TEMPLATES = {
  javascript: `function solve(input) {\n  return input;\n}\n\nconsole.log(solve("hello"));\n`,
  python: `def solve(value):\n    return value\n\nprint(solve("hello"))\n`,
  java: `public class Main {\n  public static void main(String[] args) {\n    System.out.println("hello");\n  }\n}\n`,
  cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n  cout << "hello" << endl;\n  return 0;\n}\n`,
  c: `#include <stdio.h>\n\nint main() {\n  printf("hello\\n");\n  return 0;\n}\n`,
  typescript: `const solve = (value: string) => value;\nconsole.log(solve("hello"));\n`,
  go: `package main\n\nimport "fmt"\n\nfunc main() {\n  fmt.Println("hello")\n}\n`,
  rust: `fn main() {\n    println!("hello");\n}\n`
};

const getDisplayName = (language) => {
  switch (language) {
    case "cpp":
      return "C++";
    case "c":
      return "C";
    case "javascript":
      return "JavaScript";
    case "typescript":
      return "TypeScript";
    case "python":
      return "Python";
    case "java":
      return "Java";
    case "go":
      return "Go";
    case "rust":
      return "Rust";
    default:
      return language;
  }
};

function CompilerPanel({ onStateChange, compact = false, onClose }) {
  const [languages, setLanguages] = useState([]);
  const [selectedLanguage, setSelectedLanguage] = useState("javascript");
  const [source, setSource] = useState(CODE_TEMPLATES.javascript);
  const [stdin, setStdin] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [isLoadingLanguages, setIsLoadingLanguages] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [lastExecution, setLastExecution] = useState(null);

  useEffect(() => {
    const loadLanguages = async () => {
      try {
        const runtimeList = await compilerService.getLanguages();
        setLanguages(runtimeList);
      } catch (requestError) {
        setError(requestError.response?.data?.message || "Unable to load compiler languages");
      } finally {
        setIsLoadingLanguages(false);
      }
    };

    loadLanguages().catch(() => {});
  }, []);

  const curatedLanguages = useMemo(() => {
    const byLanguage = new Map();

    for (const runtime of languages) {
      if (!byLanguage.has(runtime.language)) {
        byLanguage.set(runtime.language, runtime);
      }
    }

    return LANGUAGE_PREFERENCE.map((language) => {
      const runtime = byLanguage.get(language);

      return {
        language,
        version: runtime?.version || "Not installed",
        available: Boolean(runtime),
        provider: runtime?.provider || "missing"
      };
    });
  }, [languages]);

  const activeRuntime =
    curatedLanguages.find((runtime) => runtime.language === selectedLanguage) || curatedLanguages[0] || null;
  const isOneCompilerMode =
    curatedLanguages.length > 0 &&
    curatedLanguages.every((runtime) => runtime.provider === "onecompiler");

  useEffect(() => {
    if (!onStateChange) {
      return;
    }

    onStateChange({
      language: activeRuntime?.language || selectedLanguage,
      version: activeRuntime?.version || "",
      source,
      stdin,
      output,
      error,
      lastExecution
    });
  }, [activeRuntime, selectedLanguage, source, stdin, output, error, lastExecution, onStateChange]);

  useEffect(() => {
    if (!activeRuntime) {
      return;
    }

    setSelectedLanguage(activeRuntime.language);
    setSource((current) =>
      selectedLanguage === activeRuntime.language ? current || CODE_TEMPLATES[activeRuntime.language] || "" : CODE_TEMPLATES[activeRuntime.language] || ""
    );
  }, [activeRuntime, selectedLanguage]);

  const handleLanguageChange = (event) => {
    const nextLanguage = event.target.value;
    setSelectedLanguage(nextLanguage);
    setSource(CODE_TEMPLATES[nextLanguage] || "");
    setOutput("");
    setError("");
    setLastExecution(null);
  };

  const handleRun = async () => {
    if (!activeRuntime) {
      return;
    }

    if (!activeRuntime.available) {
      setOutput("");
      setLastExecution(null);
      setError(
        isOneCompilerMode
          ? "OneCompiler API key is missing or the cloud compiler is not configured correctly."
          : `${getDisplayName(activeRuntime.language)} is not installed on this machine yet. Install the local runtime or configure a working remote compiler service.`
      );
      return;
    }

    try {
      setIsRunning(true);
      setError("");
      setOutput("Running...");

      const result = await compilerService.execute({
        language: activeRuntime.language,
        version: activeRuntime.version,
        source,
        stdin
      });
      setLastExecution(result);

      const blocks = [];

      if (result.compile?.stderr) {
        blocks.push(`Compile errors:\n${result.compile.stderr}`);
      }

      if (result.run?.stdout) {
        blocks.push(`Output:\n${result.run.stdout}`);
      }

      if (result.run?.stderr) {
        blocks.push(`Runtime errors:\n${result.run.stderr}`);
      }

      if (!blocks.length) {
        blocks.push("Execution finished with no output.");
      }

      setOutput(blocks.join("\n\n"));
    } catch (requestError) {
      setOutput("");
      setLastExecution(null);
      setError(requestError.response?.data?.message || "Unable to execute code");
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <section
      className={`glass-panel min-w-0 overflow-hidden ${compact ? "flex h-[82vh] min-h-[700px] max-h-[920px] flex-col p-4 sm:p-5" : "mt-6 p-4"} shadow-glow`}
    >
      <div className="flex flex-col gap-3 border-b border-white/10 pb-4">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-white">Interview Compiler</h2>
          <p className="mt-1 break-words text-sm leading-6 text-slate-300">
            {isOneCompilerMode
              ? "Run code with OneCompiler cloud. The interviewer can use this code context too."
              : "Test solutions in different languages while you answer coding questions. The interviewer can use this code context too."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm font-medium text-white"
            >
              Close
            </button>
          ) : null}
          <select
            value={activeRuntime?.language || selectedLanguage}
            onChange={handleLanguageChange}
            disabled={!curatedLanguages.length}
            className="min-w-0 flex-1 rounded-full border border-white/10 bg-slate-950/70 px-4 py-2 text-sm text-white outline-none sm:max-w-[220px] sm:flex-none"
          >
            {curatedLanguages.map((runtime) => (
              <option key={`${runtime.language}-${runtime.version}`} value={runtime.language}>
                {getDisplayName(runtime.language)}{" "}
                {isOneCompilerMode
                  ? "OneCompiler Cloud"
                  : runtime.available
                    ? runtime.version
                    : "Unavailable"}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleRun}
            disabled={isRunning || !source.trim() || !activeRuntime || !activeRuntime.available}
            className="rounded-full bg-emerald-500 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isRunning ? "Running..." : "Run code"}
          </button>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          {curatedLanguages.map((runtime) => (
            <span
              key={`badge-${runtime.language}`}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                runtime.available
                  ? "bg-emerald-500/15 text-emerald-200"
                  : "bg-rose-500/15 text-rose-200"
              }`}
            >
              {getDisplayName(runtime.language)}:{" "}
              {isOneCompilerMode
                ? runtime.available
                  ? "OneCompiler Ready"
                  : "OneCompiler Unavailable"
                : runtime.available
                  ? "Ready"
                  : "Not installed"}
            </span>
          ))}
        </div>
      </div>

      <div
        className={`mt-4 min-h-0 ${
          compact ? "grid flex-1 gap-4 overflow-hidden xl:grid-cols-[1.2fr,0.8fr]" : "grid gap-4 xl:grid-cols-[1.5fr,0.9fr]"
        }`}
      >
        <div className={`min-w-0 space-y-4 ${compact ? "min-h-0 overflow-hidden" : ""}`}>
          <textarea
            value={source}
            onChange={(event) => setSource(event.target.value)}
            spellCheck={false}
            className={`${compact ? "h-[62vh] min-h-[420px] flex-1" : "min-h-[420px]"} w-full resize-none overflow-auto rounded-3xl border border-white/10 bg-slate-950/80 px-4 py-4 font-mono text-[14px] leading-7 text-slate-100 outline-none`}
            placeholder="Write your solution here..."
          />
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-4">
            <p className="text-sm font-medium text-slate-200">Input</p>
            <textarea
              value={stdin}
              onChange={(event) => setStdin(event.target.value)}
              spellCheck={false}
              className="mt-3 h-[18vh] min-h-[120px] w-full resize-none overflow-auto rounded-2xl border border-white/10 bg-black/20 px-4 py-3 font-mono text-[13px] leading-6 text-slate-100 outline-none"
              placeholder="Optional custom input"
            />
          </div>

          <div className="min-w-0 rounded-3xl border border-white/10 bg-slate-950/80 p-4">
            <p className="text-sm font-medium text-slate-200">Console</p>
            <div
              className={`${compact ? "h-[38vh] min-h-[300px] max-h-[420px]" : "min-h-[430px]"} mt-3 overflow-auto whitespace-pre-wrap break-words rounded-2xl border border-white/10 bg-black/30 p-4 font-mono text-[13px] leading-6 text-slate-100`}
            >
              {isLoadingLanguages ? "Loading languages..." : output || "Run your code to see output here."}
            </div>
            {error ? <p className="mt-3 break-words text-sm leading-6 text-rose-300">{error}</p> : null}
          </div>
        </div>
      </div>
    </section>
  );
}

export default CompilerPanel;
