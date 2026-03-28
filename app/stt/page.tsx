"use client";
import { useEffect, useRef } from "react";

interface SpeechRecognitionEvent extends Event {
    resultIndex: number;
    results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
    error: string;
}

interface SpeechRecognitionInstance extends EventTarget {
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    start(): void;
    stop(): void;
    abort(): void;
    onstart: (() => void) | null;
    onend: (() => void) | null;
    onresult: ((event: SpeechRecognitionEvent) => void) | null;
    onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;


const WAKE_WORD = "draw";
const SILENCE_TIMEOUT_MS = 1_500;


function getSpeechRecognition(): SpeechRecognitionConstructor | null {
    if (typeof window === "undefined") return null;
    return (
        (window as unknown as { SpeechRecognition?: SpeechRecognitionConstructor }).SpeechRecognition ??
        (window as unknown as { webkitSpeechRecognition?: SpeechRecognitionConstructor }).webkitSpeechRecognition ??
        null
    );
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function SpeechToText({ setTranscript }) {
    const mainRef = useRef<SpeechRecognitionInstance | null>(null);
    const wakeRef = useRef<SpeechRecognitionInstance | null>(null);
    const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isListeningRef = useRef<boolean>(false);


    const clearSilenceTimer = () => {
        if (silenceTimerRef.current !== null) {
            clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = null;
        }
    };

    const resetSilenceTimer = (transcript: string) => {
        clearSilenceTimer();


        silenceTimerRef.current = setTimeout(() => {
            console.log("🤫 Silence detected — stopping main recognition");
            stopListening();
            setTranscript(transcript);
        }, SILENCE_TIMEOUT_MS);
    };

    // ── Main recognition ───────────────────────────────────────────────────────

    const startListening = () => {
        if (isListeningRef.current) return;
        const SpeechRecognition = getSpeechRecognition();
        if (!SpeechRecognition) return;

        isListeningRef.current = true;

        // Pause the wake-word listener while main recognition is running
        // (two recognition instances can conflict on some browsers)
        wakeRef.current?.abort();

        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "en-US";

        recognition.onstart = () => {
            console.log("🎤 Main recognition started");
            resetSilenceTimer(""); // start the silence countdown immediately
        };

        recognition.onresult = (event: SpeechRecognitionEvent) => {
            let transcript = "";
            for (let i = event.resultIndex; i < event.results.length; i++) {
                transcript += event.results[i][0].transcript;
            }
            //console.log("🗣️ Transcript:", transcript);
            resetSilenceTimer(transcript); // user spoke — reset the 2-second clock
        };

        recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
            // "no-speech" is expected when the silence timer fires; ignore it
            if (event.error !== "no-speech") {
                console.error("❌ Main recognition error:", event.error);
            }
        };

        recognition.onend = () => {
            console.log("🛑 Main recognition ended");
            isListeningRef.current = false;
            clearSilenceTimer();
            mainRef.current = null;
            // Resume wake-word listener
//            startWakeWordListener();
        };

        mainRef.current = recognition;
        recognition.start();
    };

    const stopListening = () => {
        clearSilenceTimer();
        mainRef.current?.stop();
        // onend handler above will flip isListeningRef and restart the wake listener
    };

    // ── Wake-word listener ─────────────────────────────────────────────────────

    const startWakeWordListener = () => {
        const SpeechRecognition = getSpeechRecognition();
        if (!SpeechRecognition) return;

        const wake = new SpeechRecognition();
        wake.continuous = true;
        wake.interimResults = false; // final results only — less noise
        wake.lang = "en-US";

        wake.onresult = (event: SpeechRecognitionEvent) => {
            for (let i = event.resultIndex; i < event.results.length; i++) {
                const text = event.results[i][0].transcript.trim().toLowerCase();
                console.log("👂 Wake listener heard:", text);
                if (text.includes(WAKE_WORD)) {
                    console.log(`✅ Wake word "${WAKE_WORD}" detected — starting main recognition`);
                    startListening();
                    return;
                }
            }
        };

        wake.onerror = (event: SpeechRecognitionErrorEvent) => {
            // Restart on recoverable errors
            if (event.error === "no-speech" || event.error === "aborted") return;
            console.warn("⚠️ Wake listener error:", event.error, "— restarting");
            setTimeout(startWakeWordListener, 500);
        };

        // Auto-restart on end (browser stops recognition after ~60 s of silence)
        wake.onend = () => {
            if (!isListeningRef.current) {
                wake.start();
            }
        };

        wakeRef.current = wake;
        wake.start();
        console.log(`👂 Wake-word listener active — say "${WAKE_WORD}" to start`);
    };

    // ── Bootstrap ──────────────────────────────────────────────────────────────

    useEffect(() => {
        const SpeechRecognition = getSpeechRecognition();
        if (!SpeechRecognition) {
            console.error("Speech Recognition not supported in this browser");
            return;
        }

        //startWakeWordListener();

        return () => {
            clearSilenceTimer();
            wakeRef.current?.abort();
            mainRef.current?.abort();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ── Optional manual controls (keep the same API as before) ────────────────
    return (
        <div>
            <button onClick={startListening}>Start</button>
            <button onClick={stopListening}>Stop</button>
        </div>
    );
}

