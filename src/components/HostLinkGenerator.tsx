import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Eye,
  Link2,
  MessageCircle,
  Users,
  User,
} from 'lucide-react';
import {
  buildPersonalizedInviteUrl,
  buildWhatsAppInvitationMessage,
  PUBLIC_WEDDING_URL,
} from '../lib/weddingData';

interface HostLinkGeneratorProps {
  onPreviewInvitation: (guestName?: string) => void;
}

const SAVED_PUBLIC_URL_KEY = 'wedding_public_base_url_v2';

function getInitialBaseUrl(): string {
  try {
    const saved = window.localStorage.getItem(SAVED_PUBLIC_URL_KEY)?.trim();
    if (saved) return saved;
  } catch {
    // Ignore storage errors
  }
  return PUBLIC_WEDDING_URL;
}

function normalizeIndonesianPhone(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

function buildWhatsAppHref(message: string, rawPhone?: string): string {
  const phone = rawPhone ? normalizeIndonesianPhone(rawPhone) : '';
  const encoded = encodeURIComponent(message);
  return phone ? `https://wa.me/${phone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function HostLinkGenerator({ onPreviewInvitation }: HostLinkGeneratorProps) {
  const [baseUrl, setBaseUrl] = useState<string>(() => getInitialBaseUrl());
  const [activeTab, setActiveTab] = useState<'single' | 'bulk'>('single');

  // Single guest mode
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [customMessage, setCustomMessage] = useState('');
  const [isEdited, setIsEdited] = useState(false);

  // Bulk guest list mode
  const [bulkInput, setBulkInput] = useState(
    'Bapak Hendra & Keluarga\nIbu Rina Sari\nMas Dimas & Partner',
  );

  // Copy feedback
  const [copiedId, setCopiedId] = useState<string | null>(null);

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

  const singleUrl = useMemo(
    () => buildPersonalizedInviteUrl(baseUrl, recipientName),
    [baseUrl, recipientName],
  );

  const generatedMessage = useMemo(
    () => buildWhatsAppInvitationMessage(recipientName, singleUrl),
    [recipientName, singleUrl],
  );

  const finalMessage = isEdited ? customMessage : generatedMessage;
  const singleWhatsappHref = useMemo(
    () => buildWhatsAppHref(finalMessage, recipientPhone),
    [finalMessage, recipientPhone],
  );

  const bulkGuests = useMemo(() => {
    return bulkInput
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .slice(0, 200)
      .map((name, idx) => {
        const url = buildPersonalizedInviteUrl(baseUrl, name);
        const message = buildWhatsAppInvitationMessage(name, url);
        return {
          id: `${idx}-${name}`,
          name,
          url,
          message,
          waHref: buildWhatsAppHref(message),
        };
      });
  }, [bulkInput, baseUrl]);

  const copyText = async (id: string, text: string) => {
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
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2200);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#141413]">
      <header className="sticky top-0 z-30 h-16 bg-[#FAF9F7]/95 backdrop-blur-sm border-b border-[#E4E2DD]">
        <div className="max-w-5xl mx-auto h-full px-6 sm:px-10 flex items-center justify-between gap-6">
          <div>
            <p className="font-editorial text-xl sm:text-2xl font-semibold text-[#141413] leading-none">
              Anna &amp; Eko
            </p>
            <p className="text-[11px] text-[#6B6A66] mt-0.5">Panel Khusus Tuan Rumah</p>
          </div>

          <button
            type="button"
            onClick={() => onPreviewInvitation(recipientName.trim() || undefined)}
            className="inline-flex items-center gap-2 px-4 py-2 border border-[#E4E2DD] bg-white text-xs font-medium text-[#141413] hover:bg-[#F2F1EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Lihat Undangan</span>
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 sm:px-10 py-10 sm:py-14">
        <div className="max-w-2xl pb-8 border-b border-[#E4E2DD]">
          <p className="text-xs tracking-[0.16em] text-[#2D4739] font-medium mb-2">
            Generator Link Tamu Eksklusif
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[#141413] leading-[1.08] text-balance">
            Buat &amp; Kirim Undangan per Nama Tamu
          </h1>
          <p className="mt-3 text-sm text-[#575652] leading-relaxed">
            Halaman ini khusus untuk mempelai/panitia. Tamu undangan tidak akan melihat tombol
            bagikan WhatsApp di halaman undangan agar tautan tetap eksklusif sesuai nama yang
            tercantum.
          </p>
        </div>

        {/* Base Domain Configuration */}
        <div className="mt-8 bg-white border border-[#E4E2DD] p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
            <label htmlFor="host-base-url" className="text-xs font-medium text-[#141413]">
              Domain Undangan Aktif
            </label>
            {baseUrl.trim() !== PUBLIC_WEDDING_URL && (
              <button
                type="button"
                onClick={() => handleBaseUrlChange(PUBLIC_WEDDING_URL)}
                className="text-xs text-[#2D4739] hover:underline self-start sm:self-auto cursor-pointer"
              >
                Gunakan default ({PUBLIC_WEDDING_URL})
              </button>
            )}
          </div>
          <input
            id="host-base-url"
            type="url"
            value={baseUrl}
            onChange={(e) => handleBaseUrlChange(e.target.value)}
            placeholder={PUBLIC_WEDDING_URL}
            className="w-full px-3.5 py-2.5 bg-[#FAF9F7] border border-[#E4E2DD] font-mono text-xs text-[#141413] focus:outline-none focus:border-[#2D4739]"
          />
          <p className="mt-2 text-xs text-[#6B6A66]">
            Format otomatis nama tamu:{' '}
            <span className="font-mono text-[#32312E]">
              {(baseUrl.trim() || PUBLIC_WEDDING_URL).replace(/\/+$/, '')}/?to=Nama%20Tamu
            </span>
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="mt-8 flex items-center gap-2 border-b border-[#E4E2DD]">
          <button
            type="button"
            onClick={() => setActiveTab('single')}
            className={`inline-flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'single'
                ? 'border-[#2D4739] text-[#141413]'
                : 'border-transparent text-[#6B6A66] hover:text-[#141413]'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Satu Tamu</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('bulk')}
            className={`inline-flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'bulk'
                ? 'border-[#2D4739] text-[#141413]'
                : 'border-transparent text-[#6B6A66] hover:text-[#141413]'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Banyak Tamu Sekaligus ({bulkGuests.length})</span>
          </button>
        </div>

        {activeTab === 'single' ? (
          <div className="mt-8 bg-white border border-[#E4E2DD] p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="single-guest-name" className="block text-xs font-medium text-[#141413] mb-1.5">
                  Nama Tamu Undangan *
                </label>
                <input
                  id="single-guest-name"
                  type="text"
                  value={recipientName}
                  onChange={(e) => {
                    setRecipientName(e.target.value);
                    setIsEdited(false);
                  }}
                  placeholder="Contoh: Bapak Hendra & Keluarga"
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F7] border border-[#E4E2DD] text-sm text-[#141413] placeholder:text-[#9A9891] focus:outline-none focus:border-[#2D4739]"
                />
              </div>

              <div>
                <label htmlFor="single-guest-phone" className="block text-xs font-medium text-[#141413] mb-1.5">
                  Nomor WhatsApp Tamu (Opsional)
                </label>
                <input
                  id="single-guest-phone"
                  type="tel"
                  value={recipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F7] border border-[#E4E2DD] font-mono text-sm text-[#141413] placeholder:text-[#9A9891] focus:outline-none focus:border-[#2D4739]"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-[#141413] mb-1.5">
                Link Eksklusif untuk Tamu Ini
              </span>
              <div className="flex flex-col sm:flex-row items-stretch gap-2">
                <div className="flex-1 min-w-0 px-3.5 py-2.5 bg-[#F2F1EE] border border-[#E4E2DD] font-mono text-xs text-[#32312E] flex items-center gap-2 overflow-hidden">
                  <Link2 className="w-3.5 h-3.5 text-[#2D4739] shrink-0" />
                  <span className="truncate">{singleUrl}</span>
                </div>
                <div className="flex items-stretch gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void copyText('single-link', singleUrl)}
                    className="flex-1 sm:flex-none px-4 py-2.5 border border-[#E4E2DD] bg-white text-xs font-medium text-[#141413] hover:bg-[#F2F1EE] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    {copiedId === 'single-link' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#2D4739]" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Salin Link</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onPreviewInvitation(recipientName.trim() || undefined)}
                    className="flex-1 sm:flex-none px-4 py-2.5 border border-[#E4E2DD] bg-white text-xs font-medium text-[#141413] hover:bg-[#F2F1EE] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#2D4739]" />
                    <span>Pratinjau</span>
                  </button>
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="single-wa-message" className="text-xs font-medium text-[#141413]">
                  Teks Pesan WhatsApp
                </label>
                {isEdited && (
                  <button
                    type="button"
                    onClick={() => setIsEdited(false)}
                    className="text-xs text-[#2D4739] hover:underline cursor-pointer"
                  >
                    Reset Template
                  </button>
                )}
              </div>
              <textarea
                id="single-wa-message"
                rows={9}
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
                href={singleWhatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#2D4739] text-white text-sm font-medium hover:bg-[#1F352B] transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Kirim via WhatsApp</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-75" />
              </a>
              <button
                type="button"
                onClick={() => void copyText('single-msg', finalMessage)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 border border-[#E4E2DD] text-sm font-medium text-[#141413] hover:bg-[#F2F1EE] transition-colors whitespace-nowrap cursor-pointer"
              >
                {copiedId === 'single-msg' ? (
                  <>
                    <Check className="w-4 h-4 text-[#2D4739]" />
                    <span>Pesan Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Salin Pesan Lengkap</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            <div className="bg-white border border-[#E4E2DD] p-6">
              <label htmlFor="bulk-guest-list" className="block text-xs font-medium text-[#141413] mb-1.5">
                Daftar Nama Tamu (tulis 1 nama per baris)
              </label>
              <textarea
                id="bulk-guest-list"
                rows={6}
                value={bulkInput}
                onChange={(e) => setBulkInput(e.target.value)}
                placeholder={'Bapak Hendra & Keluarga\nIbu Rina Sari\nMas Dimas & Partner'}
                className="w-full px-3.5 py-3 bg-[#FAF9F7] border border-[#E4E2DD] text-sm leading-relaxed text-[#141413] placeholder:text-[#9A9891] focus:outline-none focus:border-[#2D4739]"
              />
            </div>

            <div className="bg-white border border-[#E4E2DD] divide-y divide-[#E4E2DD]">
              {bulkGuests.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#6B6A66]">
                  Masukkan minimal satu nama tamu di atas untuk membuat daftar link undangan.
                </div>
              ) : (
                bulkGuests.map((guest, index) => (
                  <div
                    key={guest.id}
                    className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono text-xs text-[#6B6A66] tabular-nums">
                          {String(index + 1).padStart(2, '0')}.
                        </span>
                        <p className="font-medium text-sm text-[#141413] truncate">{guest.name}</p>
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-[#6B6A66] truncate pl-7">
                        {guest.url}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0 pl-7 lg:pl-0">
                      <button
                        type="button"
                        onClick={() => void copyText(`link-${guest.id}`, guest.url)}
                        className="px-3 py-2 border border-[#E4E2DD] bg-white text-xs font-medium text-[#141413] hover:bg-[#F2F1EE] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        {copiedId === `link-${guest.id}` ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#2D4739]" />
                            <span>Link Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Salin Link</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => void copyText(`msg-${guest.id}`, guest.message)}
                        className="px-3 py-2 border border-[#E4E2DD] bg-white text-xs font-medium text-[#141413] hover:bg-[#F2F1EE] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        {copiedId === `msg-${guest.id}` ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#2D4739]" />
                            <span>Pesan Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Salin Pesan</span>
                          </>
                        )}
                      </button>

                      <a
                        href={guest.waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 bg-[#2D4739] text-white text-xs font-medium hover:bg-[#1F352B] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Kirim WA</span>
                      </a>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
