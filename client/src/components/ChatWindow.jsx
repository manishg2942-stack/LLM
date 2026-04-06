import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import ChatMessage from "./ChatMessage";

function ChatWindow({ messages, feedback, interviewId }) {
  const scrollContainerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const container = scrollContainerRef.current;

    if (!container) {
      return;
    }

    container.scrollTo({
      top: container.scrollHeight,
      behavior: "smooth"
    });
  }, [messages, feedback]);

  return (
    <div className="glass-panel flex h-[65vh] min-h-[420px] max-h-[820px] flex-col overflow-hidden p-5 shadow-glow sm:h-[70vh] sm:min-h-[540px]">
      <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-white">Live Interview</h2>
          <p className="text-sm text-slate-300">Answer naturally. The AI will adapt and push deeper.</p>
        </div>
      </div>

      <div ref={scrollContainerRef} className="flex-1 space-y-4 overflow-y-auto pr-2">
        {messages.length ? (
          messages.map((message, index) => (
            <ChatMessage key={`${message.role}-${index}`} message={message} />
          ))
        ) : (
          <div className="rounded-3xl border border-dashed border-white/15 bg-black/10 p-8 text-sm text-slate-300">
            Start an interview to see the first question here.
          </div>
        )}

        {feedback && interviewId ? (
          <div className="rounded-3xl border border-emerald-300/20 bg-emerald-500/10 p-6 text-sm text-emerald-50">
            <p className="text-xs uppercase tracking-[0.2em] text-emerald-200">Interview Complete</p>
            <p className="mt-3 text-lg font-semibold">Click here for feedback and detailed analysis.</p>
            <p className="mt-2 text-sm leading-7">{feedback.summary}</p>
            <button
              type="button"
              onClick={() => navigate(`/interview/${interviewId}/feedback`)}
              className="mt-4 inline-flex rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-100"
            >
              Open Feedback Page
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default ChatWindow;
