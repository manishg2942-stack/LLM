import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import ChatInput from "../components/ChatInput";
import ChatWindow from "../components/ChatWindow";
import CompilerPanel from "../components/CompilerPanel";
import DsaProblemPanel from "../components/DsaProblemPanel";
import InterviewSidebar from "../components/InterviewSidebar";
import useInterviewTimer from "../hooks/useInterviewTimer";
import interviewService from "../services/interviewService";
import voiceService from "../services/voiceService";

function InterviewPage() {
  const { interviewId: routeInterviewId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [interviewId, setInterviewId] = useState(routeInterviewId || "");
  const [difficulty, setDifficulty] = useState(location.state?.difficulty || "Medium");
  const [topic, setTopic] = useState(location.state?.topic || "DSA");
  const [messages, setMessages] = useState(() =>
    location.state?.initialMessage
      ? [{ role: "assistant", content: location.state.initialMessage }]
      : []
  );
  const [dsaProblem, setDsaProblem] = useState(location.state?.dsaProblem || null);
  const [feedback, setFeedback] = useState(null);
  const [isStarting, setIsStarting] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [autoSpeakEnabled, setAutoSpeakEnabled] = useState(true);
  const [voiceInterviewEnabled, setVoiceInterviewEnabled] = useState(true);
  const [voiceStatus, setVoiceStatus] = useState("idle");
  const [voiceStyle, setVoiceStyle] = useState("calm_indian");
  const [compilerContext, setCompilerContext] = useState(null);
  const [compilerOpen, setCompilerOpen] = useState(false);
  const [splitRatio, setSplitRatio] = useState(50);
  const splitContainerRef = useRef(null);
  const voiceTurnRef = useRef(0);
  const initialTurnDeliveredRef = useRef(false);
  const timer = useInterviewTimer(Boolean(interviewId) && !feedback);

  useEffect(() => {
    if (!routeInterviewId) {
      return;
    }

    const loadInterview = async () => {
      const data = await interviewService.getInterviewResult(routeInterviewId);
      setInterviewId(data._id);
      setDifficulty(data.difficulty);
      setTopic(data.topic);
      setDsaProblem(data.dsaProblem || null);
      if (data.topic === "DSA" && data.dsaProblem) {
        setCompilerOpen(true);
      }

      const visibleMessages = data.messages.filter((message) => message.role !== "system");
      const shouldDeliverInitialTurn =
        !initialTurnDeliveredRef.current &&
        visibleMessages.length === 1 &&
        visibleMessages[0]?.role === "assistant" &&
        data.status !== "completed";

      if (shouldDeliverInitialTurn) {
        initialTurnDeliveredRef.current = true;
        setMessages([]);
        await deliverAssistantReply(visibleMessages[0].content, { replace: true });
      } else {
        setMessages(visibleMessages);
      }

      if (data.status === "completed") {
        setDsaProblem(null);
        setFeedback({
          score: data.score,
          ...data.feedback
        });
        setCompilerOpen(false);
      }
    };

    loadInterview().catch(() => {});
  }, [routeInterviewId]);

  useEffect(() => {
    return () => {
      voiceTurnRef.current += 1;
      voiceService.stop();
    };
  }, []);

  const deliverAssistantReply = async (content, options = {}) => {
    const { replace = false, enableVoiceLoop = true } = options;
    const turnId = ++voiceTurnRef.current;

    if (autoSpeakEnabled) {
      setVoiceStatus("ai speaking");
      await voiceService.speak(content, voiceStyle);
    }

    if (voiceTurnRef.current !== turnId) {
      return;
    }

    setMessages((current) =>
      replace ? [{ role: "assistant", content }] : [...current, { role: "assistant", content }]
    );

    if (!enableVoiceLoop || !voiceInterviewEnabled || feedback) {
      setVoiceStatus("idle");
      return;
    }

    if (!voiceService.isRecognitionSupported()) {
      setVoiceStatus("speech recognition not supported");
      return;
    }

    while (voiceTurnRef.current === turnId && voiceInterviewEnabled && !feedback) {
      try {
        setVoiceStatus("listening");
        const transcript = await voiceService.listenOnce();

        if (voiceTurnRef.current !== turnId) {
          return;
        }

        if (transcript.trim()) {
          setVoiceStatus("sending your answer");
          await handleSend(transcript.trim());
          return;
        }
      } catch (error) {
        if (error.message !== "No speech detected") {
          throw error;
        }

        setVoiceStatus("still listening...");
      }
    }
  };

  const startInterview = async () => {
    try {
      setIsStarting(true);
      const data = await interviewService.startInterview({ difficulty, topic });
      setInterviewId(data.interviewId);
      setDsaProblem(data.dsaProblem || null);
      setMessages([]);
      initialTurnDeliveredRef.current = true;
      if (topic === "DSA" && data.dsaProblem) {
        setCompilerOpen(true);
      }
      navigate(`/interview/${data.interviewId}`, {
        replace: true,
        state: { difficulty, topic, initialMessage: data.message, dsaProblem: data.dsaProblem || null }
      });
      await deliverAssistantReply(data.message, { replace: true });
    } finally {
      setIsStarting(false);
    }
  };

  const handleSend = async (answer, endInterview = false) => {
    if (!interviewId) {
      return;
    }

    try {
      voiceService.stopListening();
      setVoiceStatus("thinking");
      setIsSending(true);
      setMessages((current) => [...current, { role: "user", content: answer }]);
      const data = await interviewService.answerInterview({
        interviewId,
        answer,
        endInterview,
        durationSeconds: timer.seconds,
        compilerContext,
        voiceStyle
      });

      if (data.completed) {
        setDsaProblem(null);
        setMessages((current) => [
          ...current,
          { role: "assistant", content: data.message || "The interview is complete. Open the feedback page to see your detailed analysis." }
        ]);
        setFeedback({
          score: data.score,
          ...data.feedback
        });
        setCompilerOpen(false);
        setVoiceStatus("completed");
        return;
      }

      if (data.dsaProblem) {
        setDsaProblem(data.dsaProblem);
        setCompilerOpen(true);
      }

      await deliverAssistantReply(data.message);
    } finally {
      setIsSending(false);
    }
  };

  const speakLastReply = async () => {
    const lastAssistantMessage = [...messages].reverse().find((message) => message.role === "assistant");

    if (!lastAssistantMessage) {
      return;
    }

    await voiceService.speak(lastAssistantMessage.content, voiceStyle);
  };

  useEffect(() => {
    if (!compilerOpen) {
      return;
    }

    const handlePointerUp = () => {
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    };

    window.addEventListener("pointerup", handlePointerUp);

    return () => {
      window.removeEventListener("pointerup", handlePointerUp);
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    };
  }, [compilerOpen]);

  const updateSplitRatio = (clientX) => {
    const container = splitContainerRef.current;

    if (!container) {
      return;
    }

    const rect = container.getBoundingClientRect();
    const nextRatio = ((clientX - rect.left) / rect.width) * 100;
    const clampedRatio = Math.min(68, Math.max(32, nextRatio));
    setSplitRatio(clampedRatio);
  };

  const startResizing = (event) => {
    event.preventDefault();
    document.body.style.userSelect = "none";
    document.body.style.cursor = "col-resize";

    const handlePointerMove = (moveEvent) => {
      updateSplitRatio(moveEvent.clientX);
    };

    const handlePointerUp = () => {
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  };

  const isDsaWorkspace = topic === "DSA" && Boolean(dsaProblem);

  return (
    <main className={`mx-auto px-4 py-10 sm:px-6 ${compilerOpen ? "max-w-[1600px]" : "max-w-7xl"}`}>
      <div className={`grid gap-6 ${compilerOpen ? "" : "xl:grid-cols-[320px,1fr]"}`}>
        {!compilerOpen ? (
          <InterviewSidebar
            difficulty={difficulty}
            setDifficulty={setDifficulty}
            topic={topic}
            setTopic={setTopic}
            timer={timer.formatted}
            canChangeSettings={!interviewId}
            onStart={startInterview}
            isStarting={isStarting}
            compilerOpen={compilerOpen}
            onToggleCompiler={() => setCompilerOpen((current) => !current)}
          />
        ) : null}

        {compilerOpen ? (
          <div
            ref={splitContainerRef}
            className="flex flex-col gap-6 xl:grid xl:gap-0 xl:min-h-[88vh]"
            style={{ gridTemplateColumns: `minmax(0, ${splitRatio}fr) 12px minmax(0, ${100 - splitRatio}fr)` }}
          >
            <section className="min-w-0 pr-3">
              {isDsaWorkspace ? (
                <DsaProblemPanel problem={dsaProblem} />
              ) : (
                <ChatWindow messages={messages} feedback={feedback} interviewId={interviewId} />
              )}
              <ChatInput
                onSend={handleSend}
                disabled={!interviewId || Boolean(feedback) || isSending}
                onSpeakLastReply={speakLastReply}
                autoSpeakEnabled={autoSpeakEnabled}
                onToggleAutoSpeak={() => {
                  voiceTurnRef.current += 1;
                  voiceService.stop();
                  setAutoSpeakEnabled((current) => !current);
                  setVoiceStatus("idle");
                }}
                voiceInterviewEnabled={voiceInterviewEnabled}
                onToggleVoiceInterview={() => {
                  voiceTurnRef.current += 1;
                  voiceService.stop();
                  setVoiceInterviewEnabled((current) => !current);
                  setVoiceStatus("idle");
                }}
                voiceStatus={voiceStatus}
                voiceStyle={voiceStyle}
                onVoiceStyleChange={setVoiceStyle}
              />
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {!isDsaWorkspace ? (
                  <button
                    type="button"
                    onClick={() => setCompilerOpen(false)}
                    className="rounded-full border border-white/10 bg-white/10 px-5 py-3 text-sm font-medium text-white transition hover:bg-white/15"
                  >
                    Hide Compiler
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setSplitRatio(58)}
                  className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm font-medium text-white"
                >
                  Chat Wider
                </button>
                <button
                  type="button"
                  onClick={() => setSplitRatio(50)}
                  className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm font-medium text-white"
                >
                  Reset Split
                </button>
                <button
                  type="button"
                  onClick={() => setSplitRatio(42)}
                  className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm font-medium text-white"
                >
                  Compiler Wider
                </button>
                {interviewId && !feedback ? (
                  <button
                    type="button"
                    onClick={() => handleSend("Please conclude the interview.", true)}
                    className="rounded-full border border-white/10 bg-white/10 px-5 py-3 text-sm font-medium text-white"
                  >
                    End interview and get feedback
                  </button>
                ) : null}
              </div>
            </section>

            <div className="hidden items-stretch justify-center xl:flex">
              <button
                type="button"
                onPointerDown={startResizing}
                className="group flex w-3 cursor-col-resize items-center justify-center rounded-full bg-white/5 transition hover:bg-white/10"
                aria-label="Resize chat and compiler panels"
                title="Drag to resize chat and compiler"
              >
                <span className="h-20 w-1 rounded-full bg-white/20 transition group-hover:bg-orange-300/70" />
              </button>
            </div>

            <aside className="min-w-0 pl-3 xl:self-start">
              <CompilerPanel
                onStateChange={setCompilerContext}
                compact
                onClose={() => setCompilerOpen(false)}
              />
            </aside>
          </div>
        ) : (
          <section className="min-w-0">
            {isDsaWorkspace ? (
              <DsaProblemPanel problem={dsaProblem} />
            ) : (
              <ChatWindow messages={messages} feedback={feedback} interviewId={interviewId} />
            )}
            <ChatInput
              onSend={handleSend}
              disabled={!interviewId || Boolean(feedback) || isSending}
              onSpeakLastReply={speakLastReply}
              autoSpeakEnabled={autoSpeakEnabled}
              onToggleAutoSpeak={() => {
                voiceTurnRef.current += 1;
                voiceService.stop();
                setAutoSpeakEnabled((current) => !current);
                setVoiceStatus("idle");
              }}
              voiceInterviewEnabled={voiceInterviewEnabled}
              onToggleVoiceInterview={() => {
                voiceTurnRef.current += 1;
                voiceService.stop();
                setVoiceInterviewEnabled((current) => !current);
                setVoiceStatus("idle");
              }}
              voiceStatus={voiceStatus}
              voiceStyle={voiceStyle}
              onVoiceStyleChange={setVoiceStyle}
            />
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {!isDsaWorkspace ? (
                <button
                  type="button"
                  onClick={() => setCompilerOpen(true)}
                  className="rounded-full border border-white/10 bg-white/10 px-5 py-3 text-sm font-medium text-white transition hover:bg-white/15"
                >
                  Open Compiler
                </button>
              ) : null}
              {interviewId && !feedback ? (
                <button
                  type="button"
                  onClick={() => handleSend("Please conclude the interview.", true)}
                  className="rounded-full border border-white/10 bg-white/10 px-5 py-3 text-sm font-medium text-white"
                >
                  End interview and get feedback
                </button>
              ) : null}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

export default InterviewPage;
