import React from 'react';
import { Mic, MicOff, X } from 'lucide-react';

export default function VoiceCommandBar({
  isOpen,
  onClose,
  supported,
  listening,
  lastTranscript,
  errorMessage,
  voiceCommands,
  onToggleListen,
  onRunCommand,
}) {
  if (!isOpen) return null;

  return (
    <section className="voice-drawer" aria-label="Sesli komut kontrol paneli">
      <div className="voice-drawer-top">
        <button
          type="button"
          className={`voice-trigger-btn ${listening ? 'is-listening' : ''}`}
          onClick={onToggleListen}
          disabled={!supported}
        >
          {listening ? <Mic size={22} strokeWidth={2} /> : <MicOff size={22} strokeWidth={2} />}
          <span>{listening ? 'Dinlemeyi durdur' : 'Konuşmaya başla'}</span>
        </button>

        <div className="voice-status-copy">
          <div className="voice-status-title">
            {!supported
              ? 'Bu tarayıcı ses tanımayı desteklemiyor'
              : listening
              ? 'Dinleniyor, Türkçe komutunuzu söyleyin'
              : 'Sesli komut hazır'}
          </div>
          <div
            className="voice-status-sub"
            style={errorMessage && !listening ? { color: 'var(--alert-ink)', fontWeight: 600 } : undefined}
          >
            {errorMessage && !listening
              ? errorMessage
              : lastTranscript
              ? `Son algılanan: "${lastTranscript}"`
              : supported
              ? 'Elleriniz doluyken konuşabilir veya aşağıdaki kısayollara dokunabilirsiniz.'
              : 'Chrome veya Edge tarayıcı kullanın ya da aşağıdaki kısayol tuşlarına dokunun.'}
          </div>
        </div>

        <button
          type="button"
          className="voice-close-btn"
          onClick={onClose}
          aria-label="Sesli komut panelini kapat"
        >
          <X size={20} strokeWidth={2} />
          <span>Kapat</span>
        </button>
      </div>

      <div className="voice-quick-strip" role="list" aria-label="Hızlı komutlar">
        {voiceCommands.map((cmd) => (
          <button
            key={cmd.phrase}
            type="button"
            className="voice-quick-btn"
            onClick={() => onRunCommand(cmd, cmd.phrase)}
          >
            {cmd.phrase.charAt(0).toLocaleUpperCase('tr-TR') + cmd.phrase.slice(1)}
          </button>
        ))}
      </div>
    </section>
  );
}
