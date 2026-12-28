import { useCallback, useRef, useState } from 'react';

export function useVoiceControl(voiceCommands, onMatchedCommand) {
  const SpeechRecognition =
    typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

  const [listening, setListening] = useState(false);
  const [lastTranscript, setLastTranscript] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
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

    setErrorMessage('');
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
      setErrorMessage('');

      const matched = voiceCommands.find((cmd) => normalized.includes(cmd.phrase));
      if (matched) {
        onMatchedCommand(matched, raw);
      } else {
        onMatchedCommand(null, raw);
      }
    };

    recognition.onerror = (event) => {
      const code = event?.error || 'unknown';
      if (code === 'network' || code === 'service-not-allowed') {
        setErrorMessage(
          'Tarayıcı Web Speech servisini engelliyor (Brave gizlilik nedeniyle Google ses servisini kapatır; mikrofon için Chrome veya Edge kullanın).'
        );
      } else if (code === 'not-allowed') {
        setErrorMessage('Mikrofon izni reddedildi. Tarayıcı ayarlarından mikrofon iznini açın.');
      } else if (code === 'no-speech') {
        setErrorMessage('Ses algılanmadı. Tekrar deneyin.');
      } else if (code === 'audio-capture') {
        setErrorMessage('Aktif mikrofon bulunamadı.');
      } else if (code !== 'aborted') {
        setErrorMessage(`Ses tanıma hatası (${code}).`);
      }
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };

    try {
      recognition.start();
    } catch {
      setErrorMessage('Ses tanıma başlatılamadı.');
      setListening(false);
    }
  }, [SpeechRecognition, listening, onMatchedCommand, stopListening, voiceCommands]);

  return {
    supported: Boolean(SpeechRecognition),
    listening,
    lastTranscript,
    errorMessage,
    startListening,
    stopListening,
  };
}
