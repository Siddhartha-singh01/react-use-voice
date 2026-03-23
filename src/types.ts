/**
 * Options for the `useVoice` hook.
 */
export interface UseVoiceOptions {
  /** BCP-47 language tag. @default 'en-US' */
  lang?: string;
  /** Keep recognising after each utterance. @default true */
  continuous?: boolean;
  /** Emit partial results while the user is still speaking. @default true */
  interimResults?: boolean;
  /** Fired every time a final transcript segment is received. */
  onResult?: (transcript: string) => void;
  /** Fired when recognition encounters an error. */
  onError?: (error: string) => void;
  /** Fired when recognition starts. */
  onStart?: () => void;
  /** Fired when recognition ends. */
  onEnd?: () => void;
}

/**
 * Return value of the `useVoice` hook.
 */
export interface UseVoiceReturn {
  /** Accumulated final transcript. */
  transcript: string;
  /** Live partial result (resets after each final result). */
  interimTranscript: string;
  /** Whether the recogniser is currently listening. */
  listening: boolean;
  /** `false` when the browser does not support the Web Speech API. */
  supported: boolean;
  /** Latest error message, or `null`. */
  error: string | null;
  /** Start voice recognition. */
  start: () => void;
  /** Stop voice recognition. */
  stop: () => void;
  /** Clear transcript, interimTranscript, and error state. */
  reset: () => void;
}
