# react-use-voice 🎤

Use the Web Speech API in React without the usual boilerplate.

## Why I built this
I originally wrote this as internal tooling for a voice-coding experiment. It worked well enough that I stripped out the project-specific logic to share it as a standalone hook.

This hook handles the SpeechRecognition lifecycle so you don't have to. It checks for the window object before doing anything, so it won't break your Next.js or Remix builds. If you're on the server or in an unsupported browser, it just returns `supported: false` and stays quiet.

## Install

```bash
npm install react-use-voice
```

> **Peer dependency:** `react >=17`

## Quick Start

```tsx
import { useVoice } from 'react-use-voice';

function Dictation() {
  const {
    transcript,
    interimTranscript,
    listening,
    supported,
    error,
    start,
    stop,
    reset,
  } = useVoice({ lang: 'en-US' });

  if (!supported) return <p>Your browser does not support speech recognition.</p>;

  return (
    <div>
      <p>{transcript}<em>{interimTranscript}</em></p>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <button onClick={listening ? stop : start}>
        {listening ? '⏹ Stop' : '🎤 Start'}
      </button>
      <button onClick={reset}>Reset</button>
    </div>
  );
}
```

## Options

| Option | Type | Default | Description |
|---|---|---|---|
| `lang` | `string` | `'en-US'` | BCP-47 language tag |
| `continuous` | `boolean` | `true` | Keep recognising after each utterance |
| `interimResults` | `boolean` | `true` | Emit partial results while the user is still speaking |
| `onResult` | `(transcript: string) => void` | — | Callback fired with each final transcript segment |
| `onError` | `(error: string) => void` | — | Callback fired on recognition error |
| `onStart` | `() => void` | — | Callback fired when recognition starts |
| `onEnd` | `() => void` | — | Callback fired when recognition ends |

## Return Value

| Property | Type | Description |
|---|---|---|
| `transcript` | `string` | Accumulated final transcript |
| `interimTranscript` | `string` | Live partial result (resets after each final result) |
| `listening` | `boolean` | Whether the recogniser is currently active |
| `supported` | `boolean` | `false` when the browser doesn't support `SpeechRecognition` |
| `error` | `string \| null` | Latest error message |
| `start` | `() => void` | Start voice recognition |
| `stop` | `() => void` | Stop voice recognition |
| `reset` | `() => void` | Clear transcript, interimTranscript, and error |

## Note on support
This works in Chrome, Edge, and Safari 14.1+. Firefox is still a no-go for this API. The hook gracefully degrades by returning `supported: false` in unsupported browsers.

## License

MIT
