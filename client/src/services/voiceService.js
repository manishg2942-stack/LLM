import api from "./api";

let activeRecognition = null;
let activeAudio = null;
const VOICE_STYLE_SETTINGS = {
  calm_indian: {
    label: "Calm Indian"
  },
  friendly_indian: {
    label: "Friendly Indian"
  },
  strict_interviewer: {
    label: "Strict interviewer"
  }
};

const prepareSpeechText = (text) => {
  if (!text) {
    return "";
  }

  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/[_#>-]/g, " ")
    .replace(/<=/g, " less than or equal to ")
    .replace(/>=/g, " greater than or equal to ")
    .replace(/!=/g, " not equal to ")
    .replace(/==/g, " equal to ")
    .replace(/=>/g, " maps to ")
    .replace(/&&/g, " and ")
    .replace(/\|\|/g, " or ")
    .replace(/[{}[\]\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const getSpeechRecognition = () => {
  if (typeof window === "undefined") {
    return null;
  }

  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
};

const voiceService = {
  async transcribe(audioBlob) {
    const formData = new FormData();
    formData.append("audio", audioBlob, "answer.webm");
    const { data } = await api.post("/voice/transcribe", formData, {
      headers: {
        "Content-Type": "multipart/form-data"
      }
    });
    return data;
  },
  async speak(text, voiceStyle = "calm_indian") {
    const cleanText = prepareSpeechText(text);

    if (!cleanText) {
      return;
    }

    this.stop();

    const { data } = await api.post("/voice/speak", {
      text: cleanText,
      voiceStyle
    });

    if (!data?.audioBase64) {
      throw new Error("Unable to generate AI voice");
    }

    const mimeType = data.mimeType || "audio/mpeg";
    const audio = new Audio(`data:${mimeType};base64,${data.audioBase64}`);
    activeAudio = audio;

    await new Promise((resolve, reject) => {
      audio.onended = () => {
        if (activeAudio === audio) {
          activeAudio = null;
        }
        resolve();
      };
      audio.onerror = () => {
        if (activeAudio === audio) {
          activeAudio = null;
        }
        reject(new Error("Unable to play AI voice"));
      };
      audio.play().catch(() => reject(new Error("Unable to play AI voice")));
    });
  },
  isRecognitionSupported() {
    return Boolean(getSpeechRecognition());
  },
  async listenOnce() {
    const SpeechRecognition = getSpeechRecognition();

    if (!SpeechRecognition) {
      throw new Error("Speech recognition is not supported in this browser");
    }

    this.stopListening();

    return await new Promise((resolve, reject) => {
      const recognition = new SpeechRecognition();
      activeRecognition = recognition;
      recognition.lang = "en-IN";
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      let finalTranscript = "";

      recognition.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map((result) => result[0]?.transcript || "")
          .join(" ")
          .trim();

        finalTranscript = transcript;
      };

      recognition.onerror = (event) => {
        activeRecognition = null;
        reject(new Error(event.error || "Speech recognition failed"));
      };

      recognition.onend = () => {
        activeRecognition = null;
        if (finalTranscript.trim()) {
          resolve(finalTranscript.trim());
          return;
        }

        reject(new Error("No speech detected"));
      };

      recognition.start();
    });
  },
  getAvailableVoices() {
    return Object.entries(VOICE_STYLE_SETTINGS).map(([id, config]) => ({
      name: config.label,
      lang: "en-IN",
      default: id === "calm_indian"
    }));
  },
  stopListening() {
    if (activeRecognition) {
      activeRecognition.onend = null;
      activeRecognition.onerror = null;
      activeRecognition.onresult = null;
      activeRecognition.abort();
      activeRecognition = null;
    }
  },
  stop() {
    if (activeAudio) {
      activeAudio.pause();
      activeAudio.currentTime = 0;
      activeAudio = null;
    }
    this.stopListening();
  }
};

export default voiceService;
