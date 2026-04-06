import fs from "fs/promises";
import path from "path";
import { spawn } from "child_process";
import AppError from "../utils/AppError.js";

const PISTON_API_URL = process.env.PISTON_API_URL || "https://emkc.org/api/v2/piston";
const ONECOMPILER_API_URL = process.env.ONECOMPILER_API_URL || "https://api.onecompiler.com/v1/run";
const ONECOMPILER_API_KEY = process.env.ONECOMPILER_API_KEY || "";
console.log(  "manish bhai " ,   ONECOMPILER_API_KEY );

const REQUEST_TIMEOUT_MS = 15000;
const EXECUTION_TIMEOUT_MS = 10000;
const TEMP_ROOT = path.join(process.cwd(), "tmp-compiler");
const DEFAULT_HEADERS = {
  Accept: "application/json",
  "Content-Type": "application/json",
  "User-Agent": "ai-interview-practice/1.0"
};

const getCompilerProvider = () => {
  const configuredProvider = process.env.COMPILER_PROVIDER || "local";

  if (ONECOMPILER_API_KEY) {
    return "onecompiler";
  }

  return configuredProvider;
};

const ONECOMPILER_LANGUAGE_CONFIG = {
  javascript: { language: "javascript", fileName: "main.js" },
  python: { language: "python", fileName: "main.py" },
  java: { language: "java", fileName: "Main.java" },
  cpp: { language: "cpp", fileName: "main.cpp" }
};

const LOCAL_LANGUAGE_CONFIG = {
  javascript: {
    aliases: ["node", "js"],
    extension: "js",
    commands: [["node"]],
    run: ({ filePath }) => ({
      command: "node",
      args: [filePath]
    })
  },
  python: {
    aliases: ["py"],
    extension: "py",
    commands: [["python"], ["py", "-3"], ["py"]],
    run: ({ filePath, command }) => ({
      command,
      args: command === "py" ? ["-3", filePath] : [filePath]
    })
  },
  java: {
    aliases: [],
    extension: "java",
    sourceFile: "Main.java",
    commands: [["javac"], ["java"]],
    compile: ({ filePath }) => ({
      command: "javac",
      args: [filePath]
    }),
    run: ({ workDir }) => ({
      command: "java",
      args: ["-cp", workDir, "Main"]
    })
  },
  c: {
    aliases: [],
    extension: "c",
    commands: [["gcc"]],
    compile: ({ filePath, outputPath }) => ({
      command: "gcc",
      args: [filePath, "-o", outputPath]
    }),
    run: ({ outputPath }) => ({
      command: outputPath,
      args: []
    })
  },
  cpp: {
    aliases: ["c++"],
    extension: "cpp",
    commands: [["g++"]],
    compile: ({ filePath, outputPath }) => ({
      command: "g++",
      args: [filePath, "-o", outputPath]
    }),
    run: ({ outputPath }) => ({
      command: outputPath,
      args: []
    })
  }
};

const fetchWithTimeout = async (url, options = {}) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal
    });
  } finally {
    clearTimeout(timeout);
  }
};

const runProcess = ({ command, args = [], stdin = "", cwd = process.cwd() }) =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      stdio: "pipe",
      windowsHide: true
    });

    let stdout = "";
    let stderr = "";
    let timedOut = false;

    const timeout = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, EXECUTION_TIMEOUT_MS);

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });

    child.on("close", (code, signal) => {
      clearTimeout(timeout);
      resolve({
        stdout,
        stderr: timedOut ? `${stderr}\nProcess timed out after ${EXECUTION_TIMEOUT_MS}ms`.trim() : stderr,
        code,
        signal
      });
    });

    if (stdin) {
      child.stdin.write(stdin);
    }

    child.stdin.end();
  });

const getVersionFromOutput = (output) => {
  const firstLine = output.split(/\r?\n/).find(Boolean);
  return firstLine?.trim() || "system";
};

const resolveLocalCommand = async (commandOptions) => {
  for (const [command, ...args] of commandOptions) {
    try {
      const result = await runProcess({ command, args });
      if (result.code === 0 || result.stdout || result.stderr) {
        return {
          command,
          version: getVersionFromOutput(result.stdout || result.stderr)
        };
      }
    } catch {
      continue;
    }
  }

  return null;
};

const getLocalRuntimes = async () => {
  const runtimes = [];

  for (const [language, config] of Object.entries(LOCAL_LANGUAGE_CONFIG)) {
    const commandsToCheck =
      language === "java" ? [[config.commands[0][0]], [config.commands[1][0]]] : config.commands;

    const resolved = await resolveLocalCommand(commandsToCheck.map(([command]) => [command, "--version"]));

    if (!resolved) {
      continue;
    }

    if (language === "java") {
      const javaCompiler = await resolveLocalCommand([["javac", "--version"]]);
      const javaRuntime = await resolveLocalCommand([["java", "--version"]]);

      if (!javaCompiler || !javaRuntime) {
        continue;
      }

      runtimes.push({
        language,
        version: javaCompiler.version,
        aliases: config.aliases,
        provider: "local",
        command: javaRuntime.command
      });
      continue;
    }

    runtimes.push({
      language,
      version: resolved.version,
      aliases: config.aliases,
      provider: "local",
      command: resolved.command
    });
  }

  return runtimes;
};

const executeLocalCode = async ({ language, source, stdin }) => {
  const runtimes = await getLocalRuntimes();
  const runtime = runtimes.find((item) => item.language === language);

  if (!runtime) {
    throw new AppError(`Local runtime for ${language} is not available on this machine`, 400);
  }

  await fs.mkdir(TEMP_ROOT, { recursive: true });
  const config = LOCAL_LANGUAGE_CONFIG[language];
  const workDir = await fs.mkdtemp(path.join(TEMP_ROOT, `${language}-`));
  const fileName = config.sourceFile || `main.${config.extension}`;
  const filePath = path.join(workDir, fileName);
  const outputPath = path.join(workDir, process.platform === "win32" ? "main.exe" : "main.out");

  try {
    await fs.writeFile(filePath, source, "utf8");

    let compile = null;

    if (config.compile) {
      const compileStep = config.compile({ filePath, outputPath, workDir });
      compile = await runProcess({
        command: compileStep.command,
        args: compileStep.args,
        cwd: workDir
      });

      if (compile.code !== 0) {
        return {
          language,
          version: runtime.version,
          compile,
          run: { stdout: "", stderr: "", code: null, signal: null }
        };
      }
    }

    const runStep = config.run({
      filePath,
      outputPath,
      workDir,
      command: runtime.command
    });

    const run = await runProcess({
      command: runStep.command,
      args: runStep.args,
      cwd: workDir,
      stdin: stdin || ""
    });

    return {
      language,
      version: runtime.version,
      compile,
      run
    };
  } finally {
    await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
};

const getPistonLanguages = async () => {
  const response = await fetchWithTimeout(`${PISTON_API_URL}/runtimes`, {
    headers: {
      Accept: "application/json",
      "User-Agent": DEFAULT_HEADERS["User-Agent"]
    }
  });

  if (!response.ok) {
    const upstreamMessage = await response.text();
    throw new Error(`Piston runtimes request failed with ${response.status}: ${upstreamMessage}`);
  }

  const runtimes = await response.json();

  return runtimes
    .filter((runtime) => runtime.language && runtime.version)
    .map((runtime) => ({
      language: runtime.language,
      version: runtime.version,
      aliases: runtime.aliases || [],
      provider: "piston"
    }));
};

const getOneCompilerLanguages = async () =>
  Object.entries(ONECOMPILER_LANGUAGE_CONFIG).map(([language, config]) => ({
    language,
    version: config.language,
    aliases: [],
    provider: "onecompiler"
  }));

const executeOneCompilerCode = async ({ language, source, stdin }) => {
  if (!ONECOMPILER_API_KEY) {
    throw new AppError("OneCompiler API key is not configured", 500);
  }

  const config = ONECOMPILER_LANGUAGE_CONFIG[language];

  if (!config) {
    throw new AppError(`OneCompiler is not configured for ${language}`, 400);
  }

  const response = await fetchWithTimeout(ONECOMPILER_API_URL, {
    method: "POST",
    headers: {
      ...DEFAULT_HEADERS,
      "X-API-Key": ONECOMPILER_API_KEY
    },
    body: JSON.stringify({
      language: config.language,
      stdin: stdin || "",
      files: [
        {
          name: config.fileName,
          content: source
        }
      ]
    })
  });

  if (!response.ok) {
    const upstreamMessage = await response.text();
    throw new Error(`OneCompiler execute request failed with ${response.status}: ${upstreamMessage}`);
  }

  const payload = await response.json();
  const stdout = payload.stdout || payload.output || "";
  const stderr = payload.stderr || payload.error || "";
  const exception = payload.exception || "";
  const combinedError = [stderr, exception].filter(Boolean).join("\n");

  return {
    language,
    version: config.language,
    compile: combinedError && /compile|syntax|javac|g\+\+|gcc|parser/i.test(combinedError)
      ? {
          stdout: "",
          stderr: combinedError,
          code: 1,
          signal: null
        }
      : null,
    run: {
      stdout,
      stderr: combinedError && !/compile|syntax|javac|g\+\+|gcc|parser/i.test(combinedError) ? combinedError : "",
      code: payload.exitCode ?? 0,
      signal: null
    }
  };
};

const executePistonCode = async ({ language, version, source, stdin }) => {
  const response = await fetchWithTimeout(`${PISTON_API_URL}/execute`, {
    method: "POST",
    headers: DEFAULT_HEADERS,
    body: JSON.stringify({
      language,
      version,
      stdin: stdin || "",
      files: [{ content: source }]
    })
  });

  if (!response.ok) {
    const upstreamMessage = await response.text();
    throw new Error(`Piston execute request failed with ${response.status}: ${upstreamMessage}`);
  }

  const payload = await response.json();

  return {
    language: payload.language,
    version: payload.version,
    run: payload.run || { stdout: "", stderr: "", output: "", code: 0, signal: null },
    compile: payload.compile || null
  };
};

export const getCompilerLanguages = async () => {
  try {
    const compilerProvider = getCompilerProvider();

    if (compilerProvider === "onecompiler") {
      return await getOneCompilerLanguages();
    }

    if (compilerProvider === "piston") {
      return await getPistonLanguages();
    }

    const localRuntimes = await getLocalRuntimes();

    if (localRuntimes.length) {
      return localRuntimes;
    }

    return await getPistonLanguages();
  } catch (error) {
    console.error(error);
    throw new AppError("Unable to load compiler languages right now", 502);
  }
};

export const executeCode = async ({ language, version, source, stdin }) => {
  if (!language || !source?.trim()) {
    throw new AppError("Language and source code are required", 400);
  }

  try {
    const compilerProvider = getCompilerProvider();

    if (compilerProvider === "onecompiler") {
      return await executeOneCompilerCode({ language, version, source, stdin });
    }

    if (compilerProvider === "piston") {
      return await executePistonCode({ language, version, source, stdin });
    }

    try {
      return await executeLocalCode({ language, source, stdin });
    } catch (localError) {
      console.error(localError);
      return await executePistonCode({ language, version, source, stdin });
    }
  } catch (error) {
    console.error(error);
    throw new AppError(error.message || "Code execution failed", 502);
  }
};
