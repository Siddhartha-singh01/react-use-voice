import { useState, useEffect, useRef, useCallback } from 'react';
import type { UseVoiceOptions, UseVoiceReturn } from './types';

/* ------------------------------------------------------------------ */
/*  Browser-safe SpeechRecognition constructor                        */
/* ------------------------------------------------------------------ */

type SpeechRecognitionCtor = new () => SpeechRecognition;

function getSpeechRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  return (
    (window as unknown as Record<string, unknown>).SpeechRecognition ??
    (window as unknown as Record<string, unknown>).webkitSpeechRecognition ??
    null
  ) as SpeechRecognitionCtor | null;
}

/* ------------------------------------------------------------------ */
/*  useVoice hook                                                     */
/* ------------------------------------------------------------------ */

export function useVoice(options: UseVoiceOptions = {}): UseVoiceReturn {
  const {
    lang = 'en-US',
    continuous = true,
    interimResults = true,
    onResult,
    onError,
    onStart,
    onEnd,
  } = options;

  /* ---- state ---- */
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /* ---- refs ---- */
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const SRCtor = getSpeechRecognition();
  const supported = SRCtor !== null;

  // Keep latest callbacks in refs so event handlers always see fresh values.
  const onResultRef = useRef(onResult);
  const onErrorRef = useRef(onError);
  const onStartRef = useRef(onStart);
  const onEndRef = useRef(onEnd);

  useEffect(() => {
    onResultRef.current = onResult;
    onErrorRef.current = onError;
    onStartRef.current = onStart;
    onEndRef.current = onEnd;
  });

  /* ---- initialise SpeechRecognition instance ---- */
  useEffect(() => {
    if (!SRCtor) return;

    const recognition = new SRCtor();
    recognition.lang = lang;
    recognition.continuous = continuous;
    recognition.interimResults = interimResults;

    recognition.onstart = () => {
      setListening(true);
      setError(null);
      onStartRef.current?.();
    };

    recognition.onend = () => {
      setListening(false);
      onEndRef.current?.();
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      const msg = mapError(event.error);
      setError(msg);
      setListening(false);
      onErrorRef.current?.(msg);
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalText = '';
      let interimText = '';

      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalText += result[0].transcript;
        } else {
          interimText += result[0].transcript;
        }
      }

      if (finalText) {
        setTranscript((prev) => prev + finalText);
        onResultRef.current?.(finalText);
      }
      setInterimTranscript(interimText);
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.onstart = null;
      recognition.onend = null;
      recognition.onerror = null;
      recognition.onresult = null;
      try {
        recognition.stop();
      } catch {
        // ignore — may already be stopped
      }
      recognitionRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [SRCtor, lang, continuous, interimResults]);

  /* ---- public API ---- */

  const start = useCallback(() => {
    if (!recognitionRef.current) return;
    setError(null);
    try {
      recognitionRef.current.start();
    } catch {
      // Already started — ignore DOMException.
    }
  }, []);

  const stop = useCallback(() => {
    if (!recognitionRef.current) return;
    try {
      recognitionRef.current.stop();
    } catch {
      // Already stopped — ignore.
    }
  }, []);

  const reset = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
    setError(null);
  }, []);

  return {
    transcript,
    interimTranscript,
    listening,
    supported,
    error,
    start,
    stop,
    reset,
  };
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */

function mapError(code: string): string {
  switch (code) {
    case 'not-allowed':
      return 'Microphone access was denied.';
    case 'no-speech':
      return 'No speech was detected.';
    case 'network':
      return 'A network error occurred.';
    case 'aborted':
      return 'Recognition was aborted.';
    default:
      return `Speech recognition error: ${code}`;
  }
}
