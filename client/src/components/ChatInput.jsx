import { useEffect, useRef, useState } from "react";
import VoiceRecorder from "./VoiceRecorder";

function ChatInput({
  onSend,
  disabled,
  onSpeakLastReply,
  voiceEnabled = true,
  autoSpeakEnabled = true,
  onToggleAutoSpeak,
  voiceInterviewEnabled = false,
  onToggleVoiceInterview,
  voiceStatus = "idle",
  voiceStyle = "calm_indian",
  onVoiceStyleChange
}) {
  const [value, setValue] = useState("");
  const [isAutoSending, setIsAutoSending] = useState(false);
  const onSendRef = useRef(onSend);

  useEffect(() => {
    onSendRef.current = onSend;
  }, [onSend]);

  useEffect(() => {
    const trimmedValue = value.trim();

    if (disabled || !trimmedValue) {
      setIsAutoSending(false);
      return undefined;
    }

    setIsAutoSending(true);

    const timeoutId = setTimeout(async () => {
      setIsAutoSending(false);
      setValue("");

      try {
        await onSendRef.current(trimmedValue);
      } catch {
        setValue(trimmedValue);
      }
    }, 1200);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [value, disabled]);

  return (
    <div className="glass-panel mt-4 p-4 shadow-glow">
      <textarea
        value={value}
        onChange={(event) => setValue(event.target.value)}
        rows={4}
        placeholder="Type your answer and it will send automatically after you pause..."
        className="w-full resize-none rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none"
        disabled={disabled}
      />
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          {voiceEnabled ? <VoiceRecorder onTranscript={setValue} /> : null}
          <select
            value={voiceStyle}
            onChange={(event) => onVoiceStyleChange?.(event.target.value)}
            className="rounded-full border border-white/10 bg-slate-950/70 px-4 py-2 text-sm text-white outline-none"
          >
            <option value="calm_indian">Calm Indian</option>
            <option value="friendly_indian">Friendly Indian</option>
            <option value="strict_interviewer">Strict interviewer</option>
          </select>
          <button
            type="button"
            onClick={onSpeakLastReply}
            className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm font-medium text-white"
          >
            Play AI voice
          </button>
          <button
            type="button"
            onClick={onToggleAutoSpeak}
            className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm font-medium text-white"
          >
            {autoSpeakEnabled ? "Auto voice on" : "Auto voice off"}
          </button>
          <button
            type="button"
            onClick={onToggleVoiceInterview}
            className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm font-medium text-white"
          >
            {voiceInterviewEnabled ? "Voice interview on" : "Voice interview off"}
          </button>
        </div>
        <p className="text-sm text-slate-300">
          {voiceInterviewEnabled
            ? `Voice mode: ${voiceStatus}`
            : isAutoSending
              ? "Sending in 1.2s..."
              : "No send button. Just type and pause."}
        </p>
      </div>
    </div>
  );
}

export default ChatInput;
