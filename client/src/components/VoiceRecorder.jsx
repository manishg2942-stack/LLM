import { useRef, useState } from "react";
import voiceService from "../services/voiceService";

function VoiceRecorder({ onTranscript }) {
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const [status, setStatus] = useState("idle");

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        setStatus("processing");
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const data = await voiceService.transcribe(blob);
        onTranscript(data.text);
        setStatus("idle");
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setStatus("recording");
    } catch {
      setStatus("error");
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
  };

  return (
    <div className="flex items-center gap-3">
      {status === "recording" ? (
        <button
          type="button"
          onClick={stopRecording}
          className="rounded-full border border-red-300/40 bg-red-500/20 px-4 py-2 text-sm font-medium text-red-100"
        >
          Stop recording
        </button>
      ) : (
        <button
          type="button"
          onClick={startRecording}
          className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm font-medium text-white"
        >
          {status === "processing" ? "Transcribing..." : "Record answer"}
        </button>
      )}
      {status === "error" ? <span className="text-xs text-red-200">Microphone access failed.</span> : null}
    </div>
  );
}

export default VoiceRecorder;
