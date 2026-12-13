import { useCallback, useRef, useState } from 'react';

export function useVoiceControl(voiceCommands, onMatchedCommand) {
  const SpeechRecognition =
    typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

  const [listening, setListening] = useState(false);
  const [lastTranscript, setLastTranscript] = useState('');
  const recognitionRef = useRef(null);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setListening(false);
  }, []);

  const startListening = useCallback(() => {
    if (!SpeechRecognition) return;
    if (listening) {
      stopListening();
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'tr-TR';
    recognition.continuous = false;
    recognition.interimResults = false;
    recognitionRef.current = recognition;

    recognition.onstart = () => setListening(true);

    recognition.onresult = (event) => {
      const raw = event.results?.[0]?.[0]?.transcript || '';
      const normalized = raw.toLocaleLowerCase('tr-TR').trim();
      setLastTranscript(raw);

      const matched = voiceCommands.find((cmd) => normalized.includes(cmd.phrase));
      if (matched) {
        onMatchedCommand(matched, raw);
      } else {
        onMatchedCommand(null, raw);
      }
    };

    recognition.onerror = () => {
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };

    try {
      recognition.start();
    } catch {
      setListening(false);
    }
  }, [SpeechRecognition, listening, onMatchedCommand, stopListening, voiceCommands]);

  return {
    supported: Boolean(SpeechRecognition),
    listening,
    lastTranscript,
    startListening,
    stopListening,
  };
}
