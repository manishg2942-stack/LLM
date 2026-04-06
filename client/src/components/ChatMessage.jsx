function ChatMessage({ message }) {
  const isAssistant = message.role === "assistant";

  return (
    <div className={`flex ${isAssistant ? "justify-start" : "justify-end"}`}>
      <div
        className={`max-w-3xl rounded-3xl px-5 py-4 text-sm leading-7 shadow-lg ${
          isAssistant
            ? "bg-white/10 text-slate-100"
            : "bg-orange-500 text-white"
        }`}
      >
        <p className="mb-2 text-xs uppercase tracking-[0.2em] text-white/70">
          {isAssistant ? "Interviewer" : "You"}
        </p>
        <p className="whitespace-pre-wrap">{message.content}</p>
      </div>
    </div>
  );
}

export default ChatMessage;
