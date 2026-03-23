import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useVoice } from '../src/useVoice';

/* ------------------------------------------------------------------ */
/*  Minimal SpeechRecognition mock                                    */
/* ------------------------------------------------------------------ */

type Handler = ((...args: unknown[]) => void) | null;

class MockSpeechRecognition {
  lang = '';
  continuous = false;
  interimResults = false;

  onstart: Handler = null;
  onend: Handler = null;
  onerror: Handler = null;
  onresult: Handler = null;

  private _running = false;

  start() {
    if (this._running) throw new DOMException('Already started');
    this._running = true;
    this.onstart?.();
  }

  stop() {
    if (!this._running) throw new DOMException('Already stopped');
    this._running = false;
    this.onend?.();
  }

  /* ---------- test helpers ---------- */

  /** Simulate a recognition result event. */
  _emitResult(text: string, isFinal: boolean) {
    const event = {
      results: [
        {
          0: { transcript: text },
          isFinal,
          length: 1,
        },
      ],
      resultIndex: 0,
    } as unknown as SpeechRecognitionEvent;
    // Adjust results.length
    Object.defineProperty(event.results, 'length', { value: 1 });
    this.onresult?.(event);
  }

  /** Simulate an error event. */
  _emitError(code: string) {
    const event = { error: code } as unknown as SpeechRecognitionErrorEvent;
    this.onerror?.(event);
  }
}

/* ------------------------------------------------------------------ */
/*  Test setup                                                        */
/* ------------------------------------------------------------------ */

let lastInstance: MockSpeechRecognition;

beforeEach(() => {
  // Install mock on globalThis (jsdom's window)
  const Ctor = vi.fn(() => {
    lastInstance = new MockSpeechRecognition();
    return lastInstance;
  }) as unknown as typeof SpeechRecognition;

  (globalThis as unknown as Record<string, unknown>).SpeechRecognition = Ctor;
});

afterEach(() => {
  delete (globalThis as unknown as Record<string, unknown>).SpeechRecognition;
});

/* ------------------------------------------------------------------ */
/*  Tests                                                             */
/* ------------------------------------------------------------------ */

describe('useVoice', () => {
  it('returns supported=false when SpeechRecognition is absent', () => {
    // Remove the mock so the API is missing.
    delete (globalThis as unknown as Record<string, unknown>).SpeechRecognition;

    const { result } = renderHook(() => useVoice());

    expect(result.current.supported).toBe(false);
    expect(result.current.listening).toBe(false);
  });

  it('start() sets listening=true, stop() sets listening=false', () => {
    const { result } = renderHook(() => useVoice());

    expect(result.current.listening).toBe(false);

    act(() => {
      result.current.start();
    });
    expect(result.current.listening).toBe(true);

    act(() => {
      result.current.stop();
    });
    expect(result.current.listening).toBe(false);
  });

  it('transcript accumulates on final result events', () => {
    const { result } = renderHook(() => useVoice());

    act(() => {
      result.current.start();
    });

    act(() => {
      lastInstance._emitResult('hello ', true);
    });
    expect(result.current.transcript).toBe('hello ');

    act(() => {
      lastInstance._emitResult('world', true);
    });
    expect(result.current.transcript).toBe('hello world');
  });

  it('shows interim transcript separately', () => {
    const { result } = renderHook(() => useVoice());

    act(() => {
      result.current.start();
    });

    act(() => {
      lastInstance._emitResult('typing...', false);
    });

    expect(result.current.interimTranscript).toBe('typing...');
    expect(result.current.transcript).toBe('');
  });

  it('reset() clears transcript, interimTranscript, and error', () => {
    const { result } = renderHook(() => useVoice());

    act(() => {
      result.current.start();
    });

    act(() => {
      lastInstance._emitResult('hello', true);
    });

    act(() => {
      lastInstance._emitError('network');
    });

    expect(result.current.transcript).toBe('hello');
    expect(result.current.error).not.toBeNull();

    act(() => {
      result.current.reset();
    });

    expect(result.current.transcript).toBe('');
    expect(result.current.interimTranscript).toBe('');
    expect(result.current.error).toBeNull();
  });

  it('error state is set on recognition error event', () => {
    const { result } = renderHook(() => useVoice());

    act(() => {
      result.current.start();
    });

    act(() => {
      lastInstance._emitError('not-allowed');
    });

    expect(result.current.error).toBe('Microphone access was denied.');
    expect(result.current.listening).toBe(false);
  });

  it('calls onResult callback with final transcript', () => {
    const onResult = vi.fn();
    const { result } = renderHook(() => useVoice({ onResult }));

    act(() => {
      result.current.start();
    });

    act(() => {
      lastInstance._emitResult('hi', true);
    });

    expect(onResult).toHaveBeenCalledWith('hi');
  });

  it('calls onError callback on error', () => {
    const onError = vi.fn();
    const { result } = renderHook(() => useVoice({ onError }));

    act(() => {
      result.current.start();
    });

    act(() => {
      lastInstance._emitError('no-speech');
    });

    expect(onError).toHaveBeenCalledWith('No speech was detected.');
  });
});
