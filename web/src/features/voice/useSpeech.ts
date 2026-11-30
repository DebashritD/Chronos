import { useCallback, useEffect, useRef, useState } from 'react'

/** The slice of the Web Speech API used here; TypeScript's DOM types don't include it. */
interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type RecognitionCtor = new () => Recognition

function recognitionCtor(): RecognitionCtor | undefined {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

/** Stop listening after this long without a new word. */
export const PAUSE_MS = 2500

export type SpeechStatus = 'idle' | 'listening' | 'ended' | 'blocked'

export interface Speech {
  status: SpeechStatus
  /** Settled words so far. */
  heard: string
  /** Words still being guessed. */
  guess: string
  /** False when the browser can't listen (Firefox, some installed iPhone apps): use the keyboard's mic instead. */
  start(): boolean
  stop(): void
  cancel(): void
}

/**
 * Wraps the browser's speech recognition. `start` must run inside a tap (Safari only allows the mic from one).
 * Listening ends after a pause, on `stop`, or when the browser ends it; a blocked or missing mic reports `blocked`.
 */
export function useSpeech(): Speech {
  const [status, setStatus] = useState<SpeechStatus>('idle')
  const [heard, setHeard] = useState('')
  const [guess, setGuess] = useState('')
  const rec = useRef<Recognition | null>(null)
  const pause = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const stop = useCallback(() => {
    clearTimeout(pause.current)
    rec.current?.stop()
  }, [])

  const cancel = useCallback(() => {
    clearTimeout(pause.current)
    const current = rec.current
    rec.current = null
    current?.abort()
    setStatus('idle')
  }, [])

  const start = useCallback((): boolean => {
    const Ctor = recognitionCtor()
    if (!Ctor) return false
    rec.current?.abort()
    const r = new Ctor()
    r.lang = navigator.language || 'en-IN'
    r.continuous = true
    r.interimResults = true
    let failed = false
    r.onresult = (event) => {
      if (rec.current !== r) return
      let settled = ''
      let pending = ''
      for (const result of Array.from(event.results)) {
        if (result.isFinal) settled += `${result[0].transcript} `
        else pending += result[0].transcript
      }
      setHeard(settled.trim())
      setGuess(pending.trim())
      clearTimeout(pause.current)
      pause.current = setTimeout(() => r.stop(), PAUSE_MS)
    }
    r.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed' || event.error === 'audio-capture' || event.error === 'network') failed = true
    }
    r.onend = () => {
      if (rec.current !== r) return
      clearTimeout(pause.current)
      rec.current = null
      setGuess('')
      setStatus(failed ? 'blocked' : 'ended')
    }
    rec.current = r
    setHeard('')
    setGuess('')
    setStatus('listening')
    try {
      r.start()
    } catch {
      rec.current = null
      setStatus('blocked')
    }
    return true
  }, [])

  useEffect(() => () => {
    clearTimeout(pause.current)
    rec.current?.abort()
  }, [])

  return { status, heard, guess, start, stop, cancel }
}
