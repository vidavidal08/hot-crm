import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import api from "../services/api";

function cleanTextForSpeech(text = "") {
  return String(text)
    .replace(/```[\s\S]*?```/g, " código omitido ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[*_#>-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export default function HermesVoiceBubble() {
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [wakeWordOnly, setWakeWordOnly] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [manualInput, setManualInput] = useState("");
  const [sessionId, setSessionId] = useState(null);
  const [messages, setMessages] = useState([]);

  const recognitionRef = useRef(null);
  const listeningDesiredRef = useRef(false);
  const speakingRef = useRef(false);
  const thinkingRef = useRef(false);
  const messagesRef = useRef([]);
  const sessionIdRef = useRef(null);
  const wakeWordOnlyRef = useRef(false);
  const ttsEnabledRef = useRef(true);
  const utteranceRef = useRef(null);
  const voicesRef = useRef([]);
  const audioRef = useRef(null);
  const audioUrlRef = useRef(null);

  useEffect(() => { messagesRef.current = messages; }, [messages]);
  useEffect(() => { sessionIdRef.current = sessionId; }, [sessionId]);
  useEffect(() => { wakeWordOnlyRef.current = wakeWordOnly; }, [wakeWordOnly]);
  useEffect(() => { ttsEnabledRef.current = ttsEnabled; }, [ttsEnabled]);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const loadVoices = () => {
      voicesRef.current = window.speechSynthesis.getVoices() || [];
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.("voiceschanged", loadVoices);
    };
  }, []);

  const startRecognition = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return false;
    if (recognitionRef.current || speakingRef.current || thinkingRef.current) return true;

    const rec = new SpeechRecognition();
    rec.lang = "es-MX";
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (event) => {
      let interim = "";
      let finalTranscript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          finalTranscript += res[0].transcript;
        } else {
          interim += res[0].transcript;
        }
      }
      setInterimText(interim.trim());

      const cleaned = finalTranscript.trim();
      if (!cleaned) return;

      if (wakeWordOnlyRef.current) {
        const lower = cleaned.toLowerCase();
        if (!lower.includes("hermes")) {
          setInterimText("");
          return;
        }
        const stripped = cleaned.replace(/hermes[:,]?\s*/i, "").trim();
        if (stripped) handleSendMessage(stripped);
      } else {
        handleSendMessage(cleaned);
      }
      setInterimText("");
    };

    rec.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        listeningDesiredRef.current = false;
        setListening(false);
        toast.error("Permite el acceso al micrófono para usar Hermes Talk.");
      }
    };

    rec.onend = () => {
      recognitionRef.current = null;
      if (listeningDesiredRef.current && !speakingRef.current && !thinkingRef.current) {
        setTimeout(() => {
          if (listeningDesiredRef.current && !speakingRef.current && !thinkingRef.current) {
            startRecognition();
          }
        }, 250);
      } else if (!listeningDesiredRef.current) {
        setListening(false);
      }
    };

    try {
      rec.start();
      recognitionRef.current = rec;
      setListening(true);
      return true;
    } catch {
      return false;
    }
  }, []);

  const stopRecognition = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setInterimText("");
  }, []);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      try {
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
        audioRef.current.pause();
        audioRef.current.src = "";
      } catch {
        // ignore
      }
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    utteranceRef.current = null;
  }, []);

  const unlockAudio = useCallback(() => {
    if (typeof window === "undefined") return;
    if (!audioRef.current) {
      audioRef.current = new Audio();
    }
    try {
      audioRef.current.src =
        "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
      const p = audioRef.current.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch {
      // ignore
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.resume();
    }
  }, []);

  const speakWithBrowserFallback = useCallback((spoken) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      if (listeningDesiredRef.current) startRecognition();
      return;
    }

    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(spoken);
    utterance.lang = "es-MX";
    utterance.rate = 1.04;
    utterance.volume = 1;

    const voices = voicesRef.current.length ? voicesRef.current : synth.getVoices();
    const mxVoice =
      voices.find((v) => v.lang.toLowerCase().includes("es-mx")) ||
      voices.find((v) => v.lang.toLowerCase().startsWith("es"));
    if (mxVoice) utterance.voice = mxVoice;

    utteranceRef.current = utterance;
    speakingRef.current = true;
    setSpeaking(true);
    stopRecognition();

    const finishSpeaking = () => {
      utteranceRef.current = null;
      speakingRef.current = false;
      setSpeaking(false);
      if (listeningDesiredRef.current) {
        startRecognition();
      }
    };

    utterance.onend = finishSpeaking;
    utterance.onerror = finishSpeaking;

    try {
      synth.resume();
      synth.speak(utterance);
    } catch {
      finishSpeaking();
    }
  }, [startRecognition, stopRecognition]);

  const speakReply = useCallback(async (text, preloadedAudioBase64 = null) => {
    if (!ttsEnabledRef.current) {
      if (listeningDesiredRef.current) startRecognition();
      return;
    }

    const spoken = cleanTextForSpeech(text);
    if (!spoken && !preloadedAudioBase64) {
      if (listeningDesiredRef.current) startRecognition();
      return;
    }

    stopAudio();
    speakingRef.current = true;
    setSpeaking(true);
    stopRecognition();

    const finishSpeaking = () => {
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
      speakingRef.current = false;
      setSpeaking(false);
      if (listeningDesiredRef.current) {
        startRecognition();
      }
    };

    try {
      let audioBlob = null;
      if (preloadedAudioBase64) {
        const binary = atob(preloadedAudioBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) {
          bytes[i] = binary.charCodeAt(i);
        }
        audioBlob = new Blob([bytes], { type: "audio/mpeg" });
      } else {
        const response = await api.post(
          "/hermes-agentes-monitoring/hermes/tts",
          { text: spoken, voice: "es-MX-DaliaNeural" },
          { responseType: "blob" }
        );
        audioBlob = response.data;
      }

      if (!ttsEnabledRef.current) {
        finishSpeaking();
        return;
      }
      if (!audioRef.current) audioRef.current = new Audio();
      const blobUrl = URL.createObjectURL(audioBlob);
      audioUrlRef.current = blobUrl;
      audioRef.current.src = blobUrl;
      audioRef.current.onended = finishSpeaking;
      audioRef.current.onerror = finishSpeaking;
      await audioRef.current.play();
    } catch {
      speakingRef.current = false;
      setSpeaking(false);
      speakWithBrowserFallback(spoken);
    }
  }, [speakWithBrowserFallback, startRecognition, stopAudio, stopRecognition]);

  const handleSendMessage = async (rawText) => {
    const text = String(rawText || "").trim();
    if (!text || thinkingRef.current) return;

    const userMsg = { id: `u-${Date.now()}`, role: "user", content: text };
    const historyForApi = messagesRef.current
      .filter((m) => m.role === "user" || m.role === "assistant")
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    thinkingRef.current = true;
    setThinking(true);
    stopRecognition();

    try {
      const { data } = await api.post(
        "/hermes-agentes-monitoring/hermes/agentes/default/chat",
        {
          message: text,
          sessionId: sessionIdRef.current,
          history: historyForApi,
          voiceMode: true,
          voice: "es-MX-DaliaNeural",
        }
      );

      if (data?.sessionId && data.sessionId !== sessionIdRef.current) {
        setSessionId(data.sessionId);
      }

      const replyText = data?.reply || "Listo.";
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", content: replyText },
      ]);

      thinkingRef.current = false;
      setThinking(false);
      speakReply(replyText, data?.audioBase64 || null);
    } catch (err) {
      thinkingRef.current = false;
      setThinking(false);
      const errMsg = err.response?.data?.message || err.message || "Error de conexión";
      toast.error(`Hermes Talk: ${errMsg}`);
      if (listeningDesiredRef.current) startRecognition();
    }
  };

  const toggleListening = () => {
    if (listeningDesiredRef.current) {
      listeningDesiredRef.current = false;
      setListening(false);
      stopRecognition();
      stopAudio();
      speakingRef.current = false;
      setSpeaking(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error("Tu navegador no soporta reconocimiento de voz. Usa Chrome o Edge, o escribe en el panel.");
      setOpen(true);
      return;
    }

    unlockAudio();

    listeningDesiredRef.current = true;
    const started = startRecognition();
    if (!started) {
      listeningDesiredRef.current = false;
      toast.error("No se pudo iniciar el micrófono.");
    }
  };

  useEffect(() => {
    return () => {
      listeningDesiredRef.current = false;
      stopRecognition();
      stopAudio();
    };
  }, [stopAudio, stopRecognition]);

  const statusLabel = thinking
    ? "Pensando..."
    : speaking
      ? "Hablando..."
      : listening
        ? (wakeWordOnly ? 'Oyendo ("Hermes")...' : "Oyendo...")
        : "Hermes Talk";

  const bubbleBg = thinking
    ? "#f59e0b"
    : speaking
      ? "#0ea5e9"
      : listening
        ? "#ef4444"
        : "#111827";

  return (
    <div
      style={{
        position: "fixed",
        right: 22,
        bottom: 22,
        zIndex: 1050,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        gap: 10,
      }}
    >
      {open && (
        <div
          className="card shadow-lg border"
          style={{
            width: 340,
            maxWidth: "calc(100vw - 32px)",
            borderRadius: 16,
            overflow: "hidden",
          }}
        >
          <div className="card-header d-flex align-items-center justify-content-between py-2 px-3 bg-dark text-white">
            <div className="d-flex align-items-center gap-2">
              <i className="bi bi-soundwave text-warning" />
              <span className="fw-semibold small">{statusLabel}</span>
            </div>
            <div className="d-flex align-items-center gap-1">
              <button
                type="button"
                className="btn btn-sm btn-outline-light border-0 py-0 px-1"
                title={ttsEnabled ? "Silenciar voz" : "Activar voz"}
                onClick={() => {
                  const next = !ttsEnabled;
                  setTtsEnabled(next);
                  if (!next) stopAudio();
                }}
              >
                <i className={`bi ${ttsEnabled ? "bi-volume-up-fill" : "bi-volume-mute-fill"}`} />
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-light border-0 py-0 px-1"
                title="Cerrar panel"
                onClick={() => setOpen(false)}
              >
                <i className="bi bi-x-lg" />
              </button>
            </div>
          </div>

          <div className="px-3 py-2 border-bottom bg-body-tertiary d-flex flex-column gap-2">
            <div className="small fw-semibold text-secondary d-flex align-items-center gap-1">
              <i className="bi bi-robot" />
              <span>Agente: Kim Manager</span>
            </div>

            <label className="form-check form-switch small mb-0 d-flex align-items-center gap-2">
              <input
                className="form-check-input"
                type="checkbox"
                checked={wakeWordOnly}
                onChange={(e) => setWakeWordOnly(e.target.checked)}
              />
              <span>Solo responder al decir &quot;Hermes&quot;</span>
            </label>
          </div>

          <div
            className="p-3 d-flex flex-column gap-2"
            style={{ maxHeight: 240, overflowY: "auto", fontSize: "0.84rem" }}
          >
            {messages.length === 0 ? (
              <div className="text-muted text-center py-3">
                Activa el micrófono y háblale a tu agente Hermes.
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-2 rounded-3 ${
                    m.role === "user"
                      ? "bg-primary text-white align-self-end"
                      : "bg-body-secondary align-self-start"
                  }`}
                  style={{ maxWidth: "88%", whiteSpace: "pre-wrap" }}
                >
                  {m.content}
                </div>
              ))
            )}
            {interimText && (
              <div className="text-muted fst-italic small align-self-end">
                {interimText}...
              </div>
            )}
          </div>

          <form
            className="p-2 border-top d-flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!manualInput.trim()) return;
              unlockAudio();
              const txt = manualInput;
              setManualInput("");
              handleSendMessage(txt);
            }}
          >
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="O escribe aquí..."
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
            />
            <button type="submit" className="btn btn-sm btn-primary" disabled={thinking}>
              <i className="bi bi-send-fill" />
            </button>
          </form>
        </div>
      )}

      <div className="d-flex align-items-center gap-2">
        {(listening || interimText || thinking || speaking) && (
          <span
            className="badge rounded-pill bg-dark text-white shadow-sm px-3 py-2"
            style={{ maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
          >
            {interimText || statusLabel}
          </span>
        )}

        <button
          type="button"
          className="btn rounded-circle shadow-lg d-flex align-items-center justify-content-center border-0"
          onClick={() => setOpen((prev) => !prev)}
          title="Abrir panel Hermes Talk"
          style={{
            width: 40,
            height: 40,
            backgroundColor: "#ffffff",
            color: "#111827",
          }}
        >
          <i className="bi bi-chat-dots-fill" />
        </button>

        <button
          type="button"
          className="btn rounded-circle shadow-lg d-flex align-items-center justify-content-center border-0"
          onClick={toggleListening}
          title={listening ? "Pausar micrófono" : "Activar micrófono (Hermes Talk)"}
          style={{
            width: 56,
            height: 56,
            backgroundColor: bubbleBg,
            color: "#ffffff",
            boxShadow: listening ? "0 0 0 6px rgba(239, 68, 68, 0.28)" : undefined,
            transition: "all 0.2s ease",
          }}
        >
          <i className={`bi fs-4 ${listening ? "bi-mic-fill" : "bi-mic-mute-fill"}`} />
        </button>
      </div>
    </div>
  );
}
