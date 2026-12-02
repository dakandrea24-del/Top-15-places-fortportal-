import React, { useCallback, useRef, useState } from 'react';
import { Loader2, Mic, Square } from 'lucide-react';

interface VoiceSearchButtonProps {
  onTranscript: (text: string) => void;
  onError?: (message: string) => void;
  size?: 'sm' | 'md';
  label?: string;
}

export const VoiceSearchButton: React.FC<VoiceSearchButtonProps> = ({
  onTranscript,
  onError,
  size = 'md',
  label,
}) => {
  const [status, setStatus] = useState<'idle' | 'recording' | 'transcribing'>('idle');
  const [elapsed, setElapsed] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const cleanupMedia = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setElapsed(0);
  }, []);

  const stopRecording = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
  }, []);

  const startRecording = useCallback(async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      onError?.('Microphone access is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const supportedMime = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';
      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const mimeType = recorder.mimeType || 'audio/webm';
        const audioBlob = new Blob(chunksRef.current, { type: mimeType });
        cleanupMedia();

        if (audioBlob.size < 400) {
          setStatus('idle');
          onError?.('Recording was too short. Tap the mic and speak clearly.');
          return;
        }

        setStatus('transcribing');
        try {
          const base64Audio = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const result = typeof reader.result === 'string' ? reader.result : '';
              const commaIndex = result.indexOf(',');
              resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
            };
            reader.onerror = () => reject(new Error('Could not read recorded audio.'));
            reader.readAsDataURL(audioBlob);
          });

          const response = await fetch('/api/gemini/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              base64Audio,
              mimeType: mimeType.split(';')[0],
            }),
          });

          const payload = (await response.json()) as { transcript?: string; error?: string };
          if (!response.ok) {
            throw new Error(payload.error || 'Transcription failed.');
          }

          const transcript = (payload.transcript || '').trim();
          if (transcript) {
            onTranscript(transcript);
          } else {
            onError?.('No speech detected. Try speaking closer to your microphone.');
          }
        } catch (err) {
          onError?.(err instanceof Error ? err.message : 'Unable to transcribe audio.');
        } finally {
          setStatus('idle');
        }
      };

      recorderRef.current = recorder;
      recorder.start();
      setStatus('recording');
      setElapsed(0);
      timerRef.current = window.setInterval(() => {
        setElapsed((prev) => {
          if (prev >= 29) {
            stopRecording();
            return prev;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      cleanupMedia();
      setStatus('idle');
      onError?.('Microphone permission denied. Please allow microphone access to use voice search.');
    }
  }, [cleanupMedia, onError, onTranscript, stopRecording]);

  const handleClick = () => {
    if (status === 'recording') {
      stopRecording();
    } else if (status === 'idle') {
      void startRecording();
    }
  };

  const sizeClasses =
    size === 'sm' ? 'min-h-[38px] px-2.5 py-1.5 text-xs' : 'min-h-[42px] px-3 py-2 text-xs sm:text-sm';

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={status === 'transcribing'}
      title={
        status === 'recording'
          ? 'Stop voice recording'
          : status === 'transcribing'
            ? 'Transcribing audio...'
            : 'Speak your search query'
      }
      aria-label={
        status === 'recording'
          ? 'Stop voice recording'
          : status === 'transcribing'
            ? 'Transcribing audio'
            : 'Voice search with microphone'
      }
      className={`inline-flex items-center gap-1.5 rounded-lg font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8922B] cursor-pointer ${sizeClasses} ${
        status === 'recording'
          ? 'bg-rose-700 text-white hover:bg-rose-800'
          : status === 'transcribing'
            ? 'bg-emerald-900/10 dark:bg-white/10 text-emerald-900 dark:text-emerald-100 cursor-wait'
            : 'bg-emerald-950/5 dark:bg-white/10 text-[#112219] dark:text-emerald-50 hover:bg-emerald-950/10 dark:hover:bg-white/15'
      }`}
    >
      {status === 'recording' ? (
        <>
          <Square className="h-3.5 w-3.5 fill-current" />
          <span className="font-mono-nums">{elapsed}s · Stop</span>
        </>
      ) : status === 'transcribing' ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Transcribing</span>
        </>
      ) : (
        <>
          <Mic className="h-4 w-4 text-[#15803D] dark:text-[#E4B65B]" />
          {label ? <span>{label}</span> : <span className="hidden sm:inline">Voice</span>}
        </>
      )}
    </button>
  );
};
