import { useEffect, useRef, useState } from 'react';
import { Disc3, Pause, Play, Upload, Volume2, VolumeX, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { weddingAudio } from '../lib/audioEngine';

export function MusicPlayer() {
  const { t } = useLanguage();
  const [state, setState] = useState(() => weddingAudio.getState());
  const [panelOpen, setPanelOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return weddingAudio.subscribe(() => {
      setState(weddingAudio.getState());
    });
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await weddingAudio.loadLocalAudioFile(file);
    e.target.value = '';
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 flex flex-col items-end gap-2.5">
      {panelOpen && (
        <div className="w-72 max-w-[calc(100vw-2rem)] bg-white border border-[#E4E2DD] shadow-lg p-4 text-[#141413]">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E4E2DD]">
            <div className="min-w-0">
              <p className="text-xs text-[#6B6A66]">{t.music.title}</p>
              <p className="text-sm font-medium text-[#141413] truncate" title={state.trackLabel}>
                {state.trackLabel}
              </p>
              <p className="text-[11px] text-[#6B6A66] mt-0.5">
                {state.errorMessage ?? t.music.loopHint}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPanelOpen(false)}
              aria-label={t.music.closeAria}
              className="p-1 text-[#6B6A66] hover:text-[#141413] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 flex items-center gap-3">
            <button
              type="button"
              onClick={() => void weddingAudio.togglePlay()}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-[#2D4739] text-white text-xs font-medium hover:bg-[#1F352B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {state.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{state.isPlaying ? t.music.pause : t.music.play}</span>
            </button>

            <button
              type="button"
              onClick={() => weddingAudio.toggleMute()}
              aria-label={state.isMuted ? t.music.unmuteAria : t.music.muteAria}
              className="p-2 border border-[#E4E2DD] text-[#575652] hover:text-[#141413] transition-colors cursor-pointer"
            >
              {state.isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={state.isMuted ? 0 : state.volume}
              onChange={(e) => weddingAudio.setVolume(parseFloat(e.target.value))}
              aria-label={t.music.volumeAria}
              className="w-full accent-[#2D4739] cursor-pointer"
            />
          </div>

          <div className="mt-3 pt-3 border-t border-[#E4E2DD]">
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/mpeg,audio/mp3,audio/*"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 border border-[#E4E2DD] text-xs font-medium text-[#141413] hover:bg-[#F2F1EE] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[#2D4739]" />
              <span>{t.music.changeFile}</span>
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setPanelOpen((prev) => !prev)}
          aria-label={t.music.openSettingsAria}
          className="h-11 px-3.5 bg-white border border-[#E4E2DD] shadow-sm text-xs font-medium text-[#141413] hover:bg-[#F2F1EE] transition-colors hidden sm:inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <span className="max-w-[140px] truncate">{state.trackLabel}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (!state.isPlaying) {
              void weddingAudio.play();
            } else {
              setPanelOpen((prev) => !prev);
            }
          }}
          aria-label={state.isPlaying ? t.music.toggleAriaPause : t.music.toggleAriaPlay}
          className="w-11 h-11 rounded-full bg-[#141413] text-white shadow-md ring-2 ring-[#FAF9F7]/90 hover:bg-[#2D4739] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D4739] transition-colors flex items-center justify-center cursor-pointer"
        >
          {state.isPlaying ? (
            <Disc3 className="w-5 h-5 animate-spin" style={{ animationDuration: '5s' }} />
          ) : (
            <Play className="w-4 h-4 translate-x-0.5" />
          )}
        </button>
      </div>
    </div>
  );
}
