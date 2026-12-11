import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, Link2, MessageCircle, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { SUPPORTED_LANGUAGES, type Language } from '../i18n/types';
import {
  buildLocalizedInviteUrl,
  buildLocalizedWhatsAppInvitationMessage,
} from '../lib/weddingDataTranslations';

interface ShareWhatsAppModalProps {
  open: boolean;
  onClose: () => void;
}

const SAVED_PUBLIC_URL_KEY = 'wedding_public_base_url';

function getDefaultShareBaseUrl(): string {
  try {
    const saved = window.localStorage.getItem(SAVED_PUBLIC_URL_KEY)?.trim();
    if (saved) return saved;
  } catch {
    // Ignore storage errors
  }
  const current = `${window.location.origin}${window.location.pathname}`.replace(/\/+$/, '');
  // Private ais-dev preview URLs return 403 for guests; prefer the shareable ais-pre URL
  if (current.includes('://ais-dev-')) {
    return current.replace('://ais-dev-', '://ais-pre-');
  }
  return current;
}

export function ShareWhatsAppModal({ open, onClose }: ShareWhatsAppModalProps) {
  const { lang, t } = useLanguage();
  const [baseUrl, setBaseUrl] = useState<string>(() => getDefaultShareBaseUrl());
  const [recipientName, setRecipientName] = useState('');
  const [guestLang, setGuestLang] = useState<Language>(lang);
  const [customMessage, setCustomMessage] = useState('');
  const [isEdited, setIsEdited] = useState(false);
  const [copiedTarget, setCopiedTarget] = useState<'link' | 'message' | null>(null);

  useEffect(() => {
    setGuestLang(lang);
  }, [lang]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const handleBaseUrlChange = (value: string) => {
    setBaseUrl(value);
    setIsEdited(false);
    try {
      const cleaned = value.trim();
      if (cleaned) {
        window.localStorage.setItem(SAVED_PUBLIC_URL_KEY, cleaned);
      } else {
        window.localStorage.removeItem(SAVED_PUBLIC_URL_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  };

  const personalizedUrl = useMemo(() => {
    const fallback = `${window.location.origin}${window.location.pathname}`.replace(
      '://ais-dev-',
      '://ais-pre-',
    );
    const cleanBase = (baseUrl.trim() || fallback).replace(/\/+$/, '');
    return buildLocalizedInviteUrl(cleanBase, recipientName, guestLang);
  }, [baseUrl, recipientName, guestLang]);

  const isPreviewDomain =
    personalizedUrl.includes('ais-dev-') || personalizedUrl.includes('ais-pre-');

  const generatedMessage = useMemo(
    () => buildLocalizedWhatsAppInvitationMessage(recipientName, personalizedUrl, guestLang),
    [recipientName, personalizedUrl, guestLang],
  );

  const finalMessage = isEdited ? customMessage : generatedMessage;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(finalMessage)}`;

  const handleCopy = async (kind: 'link' | 'message', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedTarget(kind);
    window.setTimeout(() => setCopiedTarget(null), 2200);
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-wa-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white border border-[#E4E2DD] max-h-[90vh] overflow-y-auto p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#E4E2DD]">
          <div>
            <p className="text-xs tracking-[0.14em] text-[#2D4739] font-medium">
              {t.shareModal.eyebrow}
            </p>
            <h3 id="share-wa-title" className="font-editorial text-3xl text-[#141413] mt-1">
              {t.shareModal.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.shareModal.closeAria}
            className="p-2 text-[#6B6A66] hover:text-[#141413] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-6 space-y-5">
          {isPreviewDomain && (
            <div className="p-4 bg-[#F2F1EE] border border-[#E4E2DD] text-xs text-[#32312E] leading-relaxed">
              <p className="font-semibold text-[#141413]">
                {t.shareModal.previewWarnTitle}
              </p>
              <p className="mt-1">
                {t.shareModal.previewWarnDesc}
              </p>
            </div>
          )}

          <div>
            <label htmlFor="wa-base-url" className="block text-xs font-medium text-[#141413] mb-1.5">
              {t.shareModal.baseUrlLabel}
            </label>
            <input
              id="wa-base-url"
              type="url"
              value={baseUrl}
              onChange={(e) => handleBaseUrlChange(e.target.value)}
              placeholder="https://nama-undangan-anda.run.app"
              className="w-full px-3.5 py-2.5 bg-[#FAF9F7] border border-[#E4E2DD] font-mono text-xs text-[#141413] placeholder:text-[#9A9891] focus:outline-none focus:border-[#2D4739]"
            />
          </div>

          <div>
            <label htmlFor="wa-recipient" className="block text-xs font-medium text-[#141413] mb-1.5">
              {t.shareModal.recipientLabel}
            </label>
            <input
              id="wa-recipient"
              type="text"
              value={recipientName}
              onChange={(e) => {
                setRecipientName(e.target.value);
                setIsEdited(false);
              }}
              placeholder={t.shareModal.recipientPlaceholder}
              className="w-full px-3.5 py-2.5 bg-[#FAF9F7] border border-[#E4E2DD] text-sm text-[#141413] placeholder:text-[#9A9891] focus:outline-none focus:border-[#2D4739]"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#141413] mb-1.5">
              {t.shareModal.languageLabel}
            </span>
            <div className="grid grid-cols-3 gap-2">
              {SUPPORTED_LANGUAGES.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => {
                    setGuestLang(item.code);
                    setIsEdited(false);
                  }}
                  className={`min-h-[38px] px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                    guestLang === item.code
                      ? 'bg-[#2D4739] text-white border-[#2D4739]'
                      : 'bg-[#FAF9F7] text-[#575652] border-[#E4E2DD] hover:border-[#141413]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#141413] mb-1.5">
              {t.shareModal.personalLinkLabel}
            </span>
            <div className="flex items-stretch gap-2">
              <div className="flex-1 min-w-0 px-3.5 py-2.5 bg-[#F2F1EE] border border-[#E4E2DD] font-mono text-xs text-[#32312E] truncate flex items-center gap-2">
                <Link2 className="w-3.5 h-3.5 text-[#2D4739] shrink-0" />
                <span className="truncate">{personalizedUrl}</span>
              </div>
              <button
                type="button"
                onClick={() => void handleCopy('link', personalizedUrl)}
                className="px-4 py-2.5 border border-[#E4E2DD] bg-white text-xs font-medium text-[#141413] hover:bg-[#F2F1EE] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedTarget === 'link' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#2D4739]" />
                    <span>{t.shareModal.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{t.shareModal.copyLink}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="wa-message" className="text-xs font-medium text-[#141413]">
                {t.shareModal.previewLabel}
              </label>
              {isEdited && (
                <button
                  type="button"
                  onClick={() => setIsEdited(false)}
                  className="text-xs text-[#2D4739] hover:underline cursor-pointer"
                >
                  {t.shareModal.resetTemplate}
                </button>
              )}
            </div>
            <textarea
              id="wa-message"
              rows={8}
              value={finalMessage}
              onChange={(e) => {
                setCustomMessage(e.target.value);
                setIsEdited(true);
              }}
              className="w-full px-3.5 py-3 bg-[#FAF9F7] border border-[#E4E2DD] text-xs leading-relaxed text-[#32312E] focus:outline-none focus:border-[#2D4739]"
            />
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#2D4739] text-white text-sm font-medium hover:bg-[#1F352B] transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{t.shareModal.sendWa}</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-75" />
            </a>
            <button
              type="button"
              onClick={() => void handleCopy('message', finalMessage)}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 border border-[#E4E2DD] text-sm font-medium text-[#141413] hover:bg-[#F2F1EE] transition-colors whitespace-nowrap cursor-pointer"
            >
              {copiedTarget === 'message' ? (
                <>
                  <Check className="w-4 h-4 text-[#2D4739]" />
                  <span>{t.shareModal.copiedMessage}</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>{t.shareModal.copyMessage}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
