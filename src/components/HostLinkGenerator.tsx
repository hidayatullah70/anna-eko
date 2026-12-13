import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  Timestamp,
  where,
} from 'firebase/firestore';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Link2,
  LogOut,
  MessageCircle,
  RefreshCw,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import {
  auth,
  clearDriveAccessToken,
  db,
  getDriveAccessToken,
  handleFirestoreError,
  HOST_ADMIN_EMAIL,
  OperationType,
  signInWithGoogleDrive,
  signOutGuest,
} from '../lib/firebase';
import {
  createRsvpSheetInDrive,
  downloadRsvpCsvFile,
  DRIVE_RSVP_FILENAME,
  findExistingRsvpDriveFile,
  updateRsvpSheetInDrive,
  type DriveFileInfo,
} from '../lib/googleDrive';
import type { AttendanceStatus, SessionChoice, WishRecord } from './RsvpWishesSection';
import {
  PUBLIC_WEDDING_URL,
} from '../lib/weddingData';
import {
  buildLocalizedInviteUrl,
  buildLocalizedWhatsAppInvitationMessage,
} from '../lib/weddingDataTranslations';
import { SUPPORTED_LANGUAGES, type Language } from '../i18n/types';

interface HostLinkGeneratorProps {
  onPreviewInvitation: (guestName?: string) => void;
}

const SAVED_PUBLIC_URL_KEY = 'wedding_public_base_url_v2';

const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  hadir: 'Hadir',
  ragu: 'Masih Ragu',
  tidak_hadir: 'Berhalangan',
};

const SESSION_LABELS: Record<SessionChoice, string> = {
  akad: 'Akad (31 Des)',
  resepsi: 'Resepsi (1 Jan)',
  keduanya: 'Akad & Resepsi',
  tidak_hadir: 'Titip Doa',
};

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
  const [activeTab, setActiveTab] = useState<'single' | 'bulk' | 'rsvp'>('single');

  // Single guest mode
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [guestLang, setGuestLang] = useState<Language>('id');
  const [customMessage, setCustomMessage] = useState('');
  const [isEdited, setIsEdited] = useState(false);

  // Bulk guest list mode
  const [bulkInput, setBulkInput] = useState(
    'Bapak Hendra & Keluarga\nIbu Rina Sari\nMas Dimas & Partner',
  );

  // Copy feedback
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Live RSVP & Wishes state
  const [wishes, setWishes] = useState<WishRecord[]>([]);
  const [loadingWishes, setLoadingWishes] = useState(true);

  // Google Drive OAuth & Sync state (access token kept in memory only)
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(() => auth.currentUser);
  const [driveToken, setDriveToken] = useState<string | null>(() => getDriveAccessToken());
  const [driveFile, setDriveFile] = useState<DriveFileInfo | null>(null);
  const [driveBusy, setDriveBusy] = useState(false);
  const [driveStatus, setDriveStatus] = useState<string | null>(null);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [confirmOverwriteOpen, setConfirmOverwriteOpen] = useState(false);
  const [pendingDeleteWish, setPendingDeleteWish] = useState<WishRecord | null>(null);

  useEffect(() => {
    return onAuthStateChanged(auth, (currentUser) => {
      setAuthUser(currentUser);
      if (!currentUser) {
        setDriveToken(null);
        setDriveFile(null);
      } else {
        setDriveToken(getDriveAccessToken());
      }
    });
  }, []);

  useEffect(() => {
    const path = 'wishes';
    const q = query(
      collection(db, path),
      where('visibility', '==', 'public'),
      limit(200),
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: WishRecord[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            guestName: String(data.guestName || ''),
            relationship: String(data.relationship || ''),
            attendance: (data.attendance as AttendanceStatus) || 'hadir',
            guestCount: typeof data.guestCount === 'number' ? data.guestCount : 0,
            session: (data.session as SessionChoice) || 'keduanya',
            message: String(data.message || ''),
            visibility: 'public',
            authorId: String(data.authorId || 'guest'),
            createdAt: data.createdAt instanceof Timestamp ? data.createdAt : null,
            updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt : null,
          };
        });
        items.sort((a, b) => {
          const timeA = a.createdAt ? a.createdAt.toMillis() : Date.now();
          const timeB = b.createdAt ? b.createdAt.toMillis() : Date.now();
          return timeB - timeA;
        });
        setWishes(items);
        setLoadingWishes(false);
      },
      (error) => {
        setLoadingWishes(false);
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch {
          // Logged structurally
        }
      },
    );
    return unsubscribe;
  }, []);

  const isHostAdmin =
    Boolean(authUser?.emailVerified) &&
    authUser?.email?.toLowerCase() === HOST_ADMIN_EMAIL.toLowerCase();

  const rsvpStats = useMemo(() => {
    const hadir = wishes.filter((w) => w.attendance === 'hadir');
    const ragu = wishes.filter((w) => w.attendance === 'ragu');
    const tidakHadir = wishes.filter((w) => w.attendance === 'tidak_hadir');
    const totalOrang = hadir.reduce((sum, w) => sum + w.guestCount, 0);
    return {
      total: wishes.length,
      hadir: hadir.length,
      ragu: ragu.length,
      tidakHadir: tidakHadir.length,
      totalOrang,
    };
  }, [wishes]);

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
    () => buildLocalizedInviteUrl(baseUrl, recipientName, guestLang),
    [baseUrl, recipientName, guestLang],
  );

  const generatedMessage = useMemo(
    () => buildLocalizedWhatsAppInvitationMessage(recipientName, singleUrl, guestLang),
    [recipientName, singleUrl, guestLang],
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
        const url = buildLocalizedInviteUrl(baseUrl, name, guestLang);
        const message = buildLocalizedWhatsAppInvitationMessage(name, url, guestLang);
        return {
          id: `${idx}-${name}`,
          name,
          url,
          message,
          waHref: buildWhatsAppHref(message),
        };
      });
  }, [bulkInput, baseUrl, guestLang]);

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

  const handleConnectGoogleDrive = async () => {
    setDriveError(null);
    setDriveStatus(null);
    setDriveBusy(true);
    try {
      const { user, accessToken } = await signInWithGoogleDrive();
      setAuthUser(user);
      setDriveToken(accessToken);
      const existing = await findExistingRsvpDriveFile(accessToken);
      setDriveFile(existing);
      setDriveStatus(
        existing
          ? `Terhubung dengan Google Drive (${user.email}). File "${existing.name}" siap diperbarui.`
          : `Terhubung dengan Google Drive (${user.email}). Klik tombol di bawah untuk menyimpan rekap RSVP.`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
        setDriveError('Login Google Drive dibatalkan.');
      } else {
        setDriveError('Gagal menghubungkan Google Drive. Silakan coba kembali.');
      }
    } finally {
      setDriveBusy(false);
    }
  };

  const handleDisconnectDrive = async () => {
    clearDriveAccessToken();
    setDriveToken(null);
    setDriveFile(null);
    setDriveStatus(null);
    setDriveError(null);
    await signOutGuest();
  };

  const handleTriggerDriveSync = async () => {
    if (!driveToken) {
      await handleConnectGoogleDrive();
      return;
    }

    setDriveError(null);
    setDriveStatus(null);

    // If file already exists in Google Drive, require explicit host confirmation before overwriting
    if (driveFile) {
      setConfirmOverwriteOpen(true);
      return;
    }

    setDriveBusy(true);
    try {
      // Check once more if a file already exists from a previous session
      const existing = await findExistingRsvpDriveFile(driveToken);
      if (existing) {
        setDriveFile(existing);
        setDriveBusy(false);
        setConfirmOverwriteOpen(true);
        return;
      }

      const created = await createRsvpSheetInDrive(driveToken, wishes);
      setDriveFile(created);
      setDriveStatus(
        `Berhasil membuat Google Sheet "${created.name}" berisi ${wishes.length} data tamu di Google Drive Anda.`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('(401)')) {
        clearDriveAccessToken();
        setDriveToken(null);
        setDriveError('Sesi Google Drive berakhir. Silakan masuk ulang dengan Google.');
      } else {
        setDriveError('Gagal menyimpan ke Google Drive. Silakan coba lagi.');
      }
    } finally {
      setDriveBusy(false);
    }
  };

  const handleConfirmOverwriteDrive = async () => {
    if (!driveToken || !driveFile) {
      setConfirmOverwriteOpen(false);
      return;
    }

    setConfirmOverwriteOpen(false);
    setDriveBusy(true);
    setDriveError(null);
    setDriveStatus(null);

    try {
      const updated = await updateRsvpSheetInDrive(driveToken, driveFile.id, wishes);
      setDriveFile(updated);
      setDriveStatus(
        `File "${updated.name}" di Google Drive berhasil diperbarui dengan ${wishes.length} data RSVP & ucapan terbaru.`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('(401)')) {
        clearDriveAccessToken();
        setDriveToken(null);
        setDriveError('Sesi Google Drive berakhir. Silakan masuk ulang dengan Google.');
      } else {
        setDriveError('Gagal memperbarui file di Google Drive. Silakan coba lagi.');
      }
    } finally {
      setDriveBusy(false);
    }
  };

  const handleConfirmDeleteWish = async () => {
    if (!pendingDeleteWish) return;
    const target = pendingDeleteWish;
    setPendingDeleteWish(null);
    try {
      await deleteDoc(doc(db, 'wishes', target.id));
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `wishes/${target.id}`);
      } catch {
        setDriveError('Hanya akun admin tuan rumah yang dapat menghapus data ucapan.');
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#141413]">
      <header className="sticky top-0 z-30 h-16 bg-[#FAF9F7]/95 backdrop-blur-sm border-b border-[#E4E2DD]">
        <div className="max-w-5xl mx-auto h-full px-4 sm:px-10 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-editorial text-xl sm:text-2xl font-semibold text-[#141413] leading-none truncate">
              Cici &amp; Nazi
            </p>
            <p className="text-[11px] text-[#6B6A66] mt-0.5 truncate">Panel Khusus Tuan Rumah</p>
          </div>

          <button
            type="button"
            onClick={() => onPreviewInvitation(recipientName.trim() || undefined)}
            className="inline-flex items-center gap-2 min-h-[40px] px-3.5 sm:px-4 py-2 border border-[#E4E2DD] bg-white text-xs font-medium text-[#141413] hover:bg-[#F2F1EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Lihat Undangan</span>
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-10 py-8 sm:py-14">
        <div className="max-w-2xl pb-6 sm:pb-8 border-b border-[#E4E2DD]">
          <p className="text-xs tracking-[0.16em] text-[#2D4739] font-medium mb-2">
            Manajemen Undangan &amp; Rekap Tamu
          </p>
          <h1 className="font-editorial text-[clamp(2rem,8.5vw,3rem)] text-[#141413] leading-[1.08] text-balance">
            Link Tamu Eksklusif &amp; Rekap Google Drive
          </h1>
          <p className="mt-3 text-sm text-[#575652] leading-relaxed">
            Buat tautan khusus per nama tamu, pantau konfirmasi kehadiran yang masuk tanpa login
            tamu, dan simpan rekap lengkapnya langsung ke Google Drive Anda.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="mt-6 sm:mt-8 flex items-center gap-1 sm:gap-2 border-b border-[#E4E2DD] overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('single')}
            className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 sm:px-5 py-3 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'single'
                ? 'border-[#2D4739] text-[#141413]'
                : 'border-transparent text-[#6B6A66] hover:text-[#141413]'
            }`}
          >
            <User className="w-4 h-4 shrink-0" />
            <span>Satu Tamu</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('bulk')}
            className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 sm:px-5 py-3 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'bulk'
                ? 'border-[#2D4739] text-[#141413]'
                : 'border-transparent text-[#6B6A66] hover:text-[#141413]'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>Banyak Tamu ({bulkGuests.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rsvp')}
            className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 sm:px-5 py-3 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'rsvp'
                ? 'border-[#2D4739] text-[#141413]'
                : 'border-transparent text-[#6B6A66] hover:text-[#141413]'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" />
            <span>Rekap RSVP &amp; Drive ({rsvpStats.total})</span>
          </button>
        </div>

        {activeTab !== 'rsvp' && (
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
                {guestLang !== 'id' ? `&lang=${guestLang}` : ''}
              </span>
            </p>

            <div className="mt-4 pt-4 border-t border-[#E4E2DD] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#141413]">
                Bahasa Undangan Tamu (untuk Link &amp; Pesan WA)
              </span>
              <div className="inline-flex items-center gap-1.5">
                {SUPPORTED_LANGUAGES.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      setGuestLang(item.code);
                      setIsEdited(false);
                    }}
                    className={`min-h-[36px] px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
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
          </div>
        )}

        {activeTab === 'single' && (
          <div className="mt-6 bg-white border border-[#E4E2DD] p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="single-guest-name"
                  className="block text-xs font-medium text-[#141413] mb-1.5"
                >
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
                <label
                  htmlFor="single-guest-phone"
                  className="block text-xs font-medium text-[#141413] mb-1.5"
                >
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
        )}

        {activeTab === 'bulk' && (
          <div className="mt-6 space-y-6">
            <div className="bg-white border border-[#E4E2DD] p-6">
              <label
                htmlFor="bulk-guest-list"
                className="block text-xs font-medium text-[#141413] mb-1.5"
              >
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

        {activeTab === 'rsvp' && (
          <div className="mt-8 space-y-6">
            {/* Summary Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white border border-[#E4E2DD] p-5">
                <p className="text-xs text-[#6B6A66]">Total Ucapan</p>
                <p className="mt-1 font-mono tabular-nums text-2xl font-medium text-[#141413]">
                  {rsvpStats.total}
                </p>
              </div>
              <div className="bg-white border border-[#E4E2DD] p-5">
                <p className="text-xs text-[#6B6A66]">Konfirmasi Hadir</p>
                <p className="mt-1 font-mono tabular-nums text-2xl font-medium text-[#2D4739]">
                  {rsvpStats.hadir}
                </p>
              </div>
              <div className="bg-white border border-[#E4E2DD] p-5">
                <p className="text-xs text-[#6B6A66]">Perkiraan Tamu</p>
                <p className="mt-1 font-mono tabular-nums text-2xl font-medium text-[#141413]">
                  {rsvpStats.totalOrang} Orang
                </p>
              </div>
              <div className="bg-white border border-[#E4E2DD] p-5">
                <p className="text-xs text-[#6B6A66]">Ragu / Berhalangan</p>
                <p className="mt-1 font-mono tabular-nums text-2xl font-medium text-[#575652]">
                  {rsvpStats.ragu + rsvpStats.tidakHadir}
                </p>
              </div>
            </div>

            {/* Google Drive Sync Panel */}
            <div className="bg-white border border-[#E4E2DD] p-6 sm:p-7">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#E4E2DD]">
                <div>
                  <p className="text-xs tracking-[0.14em] text-[#2D4739] font-medium">
                    Google Drive Tuan Rumah
                  </p>
                  <h2 className="mt-1 font-editorial text-2xl sm:text-3xl text-[#141413]">
                    Simpan Rekap RSVP ke Google Drive
                  </h2>
                  <p className="mt-1.5 text-xs text-[#575652] leading-relaxed max-w-xl">
                    Setiap tamu langsung mengisi RSVP &amp; ucapan tanpa login Google. Klik tombol
                    di bawah untuk menyimpan seluruh daftar hadir dan ucapan ke file Google Sheet{' '}
                    <strong>{DRIVE_RSVP_FILENAME}</strong> di akun Google Drive Anda.
                  </p>
                </div>

                {driveToken && authUser && (
                  <button
                    type="button"
                    onClick={() => void handleDisconnectDrive()}
                    className="inline-flex items-center gap-1.5 text-xs text-[#6B6A66] hover:text-[#141413] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Keluar ({authUser.email})</span>
                  </button>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                {!driveToken ? (
                  <button
                    type="button"
                    disabled={driveBusy}
                    onClick={() => void handleConnectGoogleDrive()}
                    className="inline-flex items-center gap-3 px-5 py-2.5 bg-white border border-[#DADCE0] text-[#1F1F1F] text-sm font-medium hover:bg-[#F8F9FA] transition-colors shadow-xs disabled:opacity-60 cursor-pointer"
                  >
                    <svg
                      version="1.1"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      className="w-4 h-4 shrink-0"
                      aria-hidden="true"
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                    </svg>
                    <span>
                      {driveBusy ? 'Menghubungkan...' : 'Sign in with Google (Hubungkan Drive)'}
                    </span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={driveBusy}
                      onClick={() => void handleTriggerDriveSync()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2D4739] text-white text-sm font-medium hover:bg-[#1F352B] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <RefreshCw className={`w-4 h-4 ${driveBusy ? 'animate-spin' : ''}`} />
                      <span>
                        {driveBusy
                          ? 'Menyimpan ke Google Drive...'
                          : driveFile
                            ? 'Perbarui File di Google Drive'
                            : 'Simpan ke Google Drive'}
                      </span>
                    </button>

                    {driveFile?.webViewLink && (
                      <a
                        href={driveFile.webViewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#E4E2DD] bg-white text-sm font-medium text-[#141413] hover:bg-[#F2F1EE] transition-colors whitespace-nowrap"
                      >
                        <FileSpreadsheet className="w-4 h-4 text-[#2D4739]" />
                        <span>Buka di Google Drive</span>
                        <ExternalLink className="w-3.5 h-3.5 opacity-70" />
                      </a>
                    )}
                  </>
                )}

                <button
                  type="button"
                  disabled={wishes.length === 0}
                  onClick={() => downloadRsvpCsvFile(wishes)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#E4E2DD] bg-[#FAF9F7] text-sm font-medium text-[#141413] hover:bg-[#F2F1EE] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#2D4739]" />
                  <span>Unduh CSV / Excel</span>
                </button>
              </div>

              {driveStatus && (
                <p
                  role="status"
                  className="mt-4 flex items-center gap-2 text-xs text-[#1F352B] bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-2.5"
                >
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{driveStatus}</span>
                </p>
              )}

              {driveError && (
                <p
                  role="alert"
                  className="mt-4 text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5"
                >
                  {driveError}
                </p>
              )}
            </div>

            {/* Live RSVP Table */}
            <div className="bg-white border border-[#E4E2DD] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E4E2DD] flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#141413]">
                  Daftar Reservasi &amp; Ucapan Masuk
                </h3>
                <span className="text-xs font-mono tabular-nums text-[#6B6A66]">
                  {wishes.length} entri
                </span>
              </div>

              {loadingWishes ? (
                <div className="p-8 text-center text-sm text-[#6B6A66]">
                  Memuat data reservasi tamu...
                </div>
              ) : wishes.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#6B6A66]">
                  Belum ada reservasi atau ucapan tamu yang masuk.
                </div>
              ) : (
                <div className="divide-y divide-[#E4E2DD]">
                  {wishes.map((wish) => (
                    <div
                      key={wish.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="text-sm font-semibold text-[#141413]">
                            {wish.guestName}
                          </span>
                          <span className="text-xs text-[#6B6A66]">· {wish.relationship}</span>
                          <span
                            className={`text-xs font-medium ${
                              wish.attendance === 'hadir' ? 'text-[#2D4739]' : 'text-[#575652]'
                            }`}
                          >
                            · {ATTENDANCE_LABELS[wish.attendance]}
                          </span>
                          {wish.attendance !== 'tidak_hadir' && (
                            <span className="text-xs text-[#6B6A66] font-mono tabular-nums">
                              · {wish.guestCount} orang ({SESSION_LABELS[wish.session]})
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-xs text-[#32312E] leading-relaxed whitespace-pre-line">
                          {wish.message}
                        </p>
                      </div>

                      {isHostAdmin && (
                        <button
                          type="button"
                          onClick={() => setPendingDeleteWish(wish)}
                          aria-label={`Hapus ucapan ${wish.guestName}`}
                          className="p-2 text-[#6B6A66] hover:text-[#991B1B] transition-colors self-start shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Mandatory Confirmation Dialog Before Overwriting Existing Google Drive File */}
      {confirmOverwriteOpen && driveFile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-drive-overwrite-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
          onClick={() => setConfirmOverwriteOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-[#E4E2DD] p-6 text-[#141413]"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="confirm-drive-overwrite-title" className="font-editorial text-2xl text-[#141413]">
              Perbarui File di Google Drive?
            </h3>
            <p className="mt-3 text-xs text-[#575652] leading-relaxed">
              Isi file Google Sheet <strong>&ldquo;{driveFile.name}&rdquo;</strong> di Google Drive
              Anda akan diperbarui dengan{' '}
              <strong className="font-mono tabular-nums">{wishes.length}</strong> data reservasi
              kehadiran dan ucapan terbaru.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmOverwriteOpen(false)}
                className="px-4 py-2 border border-[#E4E2DD] text-xs font-medium text-[#575652] hover:text-[#141413] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmOverwriteDrive()}
                className="px-4 py-2 bg-[#2D4739] text-white text-xs font-medium hover:bg-[#1F352B] cursor-pointer"
              >
                Ya, Perbarui File
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog Before Deleting a Guest Wish */}
      {pendingDeleteWish && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-wish-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
          onClick={() => setPendingDeleteWish(null)}
        >
          <div
            className="w-full max-w-md bg-white border border-[#E4E2DD] p-6 text-[#141413]"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="confirm-delete-wish-title" className="font-editorial text-2xl text-[#141413]">
              Hapus Ucapan Tamu?
            </h3>
            <p className="mt-3 text-xs text-[#575652] leading-relaxed">
              Data reservasi dan ucapan dari <strong>{pendingDeleteWish.guestName}</strong> akan
              dihapus secara permanen.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingDeleteWish(null)}
                className="px-4 py-2 border border-[#E4E2DD] text-xs font-medium text-[#575652] hover:text-[#141413] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDeleteWish()}
                className="px-4 py-2 bg-[#991B1B] text-white text-xs font-medium hover:bg-[#7F1D1D] cursor-pointer"
              >
                Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
