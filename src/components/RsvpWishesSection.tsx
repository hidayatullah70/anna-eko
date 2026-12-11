import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { Check, Edit3, LogOut, Send, Trash2 } from 'lucide-react';
import {
  auth,
  db,
  handleFirestoreError,
  HOST_ADMIN_EMAIL,
  OperationType,
  signInWithGoogle,
  signOutGuest,
} from '../lib/firebase';

export type AttendanceStatus = 'hadir' | 'tidak_hadir' | 'ragu';
export type SessionChoice = 'akad' | 'resepsi' | 'keduanya' | 'tidak_hadir';

export interface WishRecord {
  id: string;
  guestName: string;
  relationship: string;
  attendance: AttendanceStatus;
  guestCount: number;
  session: SessionChoice;
  message: string;
  visibility: 'public';
  authorId: string;
  createdAt: Timestamp | null;
  updatedAt?: Timestamp | null;
}

interface RsvpWishesSectionProps {
  initialGuestName: string;
}

const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  hadir: 'Akan Hadir',
  ragu: 'Masih Ragu',
  tidak_hadir: 'Berhalangan Hadir',
};

const SESSION_LABELS: Record<SessionChoice, string> = {
  akad: 'Akad Nikah (31 Des)',
  resepsi: 'Resepsi (1 Jan)',
  keduanya: 'Akad & Resepsi',
  tidak_hadir: 'Titip Doa',
};

function formatRelativeDate(ts: Timestamp | null): string {
  if (!ts) return 'Baru saja';
  try {
    return ts.toDate().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return 'Baru saja';
  }
}

export function RsvpWishesSection({ initialGuestName }: RsvpWishesSectionProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [wishes, setWishes] = useState<WishRecord[]>([]);
  const [loadingWishes, setLoadingWishes] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [filter, setFilter] = useState<'all' | AttendanceStatus>('all');

  // Form state synchronized with firebase-blueprint.json
  const [editingId, setEditingId] = useState<string | null>(null);
  const [guestName, setGuestName] = useState(initialGuestName);
  const [relationship, setRelationship] = useState('Sahabat & Kerabat');
  const [attendance, setAttendance] = useState<AttendanceStatus>('hadir');
  const [guestCount, setGuestCount] = useState<number>(2);
  const [session, setSession] = useState<SessionChoice>('keduanya');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  useEffect(() => {
    return onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser?.displayName && !guestName) {
        setGuestName(currentUser.displayName.slice(0, 80));
      }
    });
  }, []);

  // Live subscription to public wedding wishes (single-field where avoids composite index requirement)
  useEffect(() => {
    const path = 'wishes';
    const q = query(
      collection(db, path),
      where('visibility', '==', 'public'),
      limit(100),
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
            authorId: String(data.authorId || ''),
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
        setLoadError(null);
      },
      (error) => {
        setLoadingWishes(false);
        setLoadError('Tidak dapat memuat buku tamu saat ini.');
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch {
          // Logged with structured FirestoreErrorInfo
        }
      },
    );

    return unsubscribe;
  }, []);

  const isHostAdmin =
    Boolean(user?.emailVerified) && user?.email?.toLowerCase() === HOST_ADMIN_EMAIL.toLowerCase();

  const stats = useMemo(() => {
    const attending = wishes.filter((w) => w.attendance === 'hadir');
    const totalGuests = attending.reduce((sum, w) => sum + w.guestCount, 0);
    return {
      totalEntries: wishes.length,
      attendingEntries: attending.length,
      totalGuests,
    };
  }, [wishes]);

  const filteredWishes = useMemo(() => {
    if (filter === 'all') return wishes;
    return wishes.filter((w) => w.attendance === filter);
  }, [wishes, filter]);

  const handleAttendanceChange = (next: AttendanceStatus) => {
    setAttendance(next);
    if (next === 'tidak_hadir') {
      setGuestCount(0);
      setSession('tidak_hadir');
    } else {
      if (guestCount < 1) setGuestCount(1);
      if (session === 'tidak_hadir') setSession('keduanya');
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setMessage('');
    setAttendance('hadir');
    setGuestCount(2);
    setSession('keduanya');
    setFormError(null);
  };

  const startEditing = (wish: WishRecord) => {
    setEditingId(wish.id);
    setGuestName(wish.guestName);
    setRelationship(wish.relationship);
    setAttendance(wish.attendance);
    setGuestCount(wish.guestCount);
    setSession(wish.session);
    setMessage(wish.message);
    setFormError(null);
    setFormSuccess(null);
    document.getElementById('rsvp-form-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const cleanName = guestName.trim();
    const cleanRelation = relationship.trim();
    const cleanMessage = message.trim();

    // Defensive payload validation synchronized verbatim with firebase-blueprint.json
    if (cleanName.length < 2 || cleanName.length > 80) {
      setFormError('Nama tamu wajib diisi antara 2 hingga 80 karakter.');
      return;
    }
    if (cleanRelation.length < 2 || cleanRelation.length > 50) {
      setFormError('Hubungan dengan mempelai wajib diisi antara 2 hingga 50 karakter.');
      return;
    }
    if (cleanMessage.length < 3 || cleanMessage.length > 500) {
      setFormError('Ucapan & doa wajib diisi antara 3 hingga 500 karakter.');
      return;
    }

    const finalGuestCount = attendance === 'tidak_hadir' ? 0 : Math.max(1, Math.min(5, Math.round(guestCount)));
    const finalSession: SessionChoice =
      attendance === 'tidak_hadir' ? 'tidak_hadir' : session === 'tidak_hadir' ? 'keduanya' : session;

    setSubmitting(true);
    try {
      let activeUser = auth.currentUser;
      if (!activeUser) {
        const result = await signInWithGoogle();
        activeUser = result.user;
      }
      if (!activeUser || !activeUser.emailVerified) {
        setFormError('Mohon gunakan akun Google terverifikasi untuk mengirim RSVP & ucapan.');
        setSubmitting(false);
        return;
      }

      if (editingId) {
        const targetPath = `wishes/${editingId}`;
        try {
          await updateDoc(doc(db, 'wishes', editingId), {
            guestName: cleanName,
            relationship: cleanRelation,
            attendance,
            guestCount: finalGuestCount,
            session: finalSession,
            message: cleanMessage,
            updatedAt: serverTimestamp(),
          });
          setFormSuccess('Konfirmasi RSVP dan ucapan Anda berhasil diperbarui.');
          resetForm();
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, targetPath);
        }
      } else {
        const docId = `wish_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const targetPath = `wishes/${docId}`;
        try {
          await setDoc(doc(db, 'wishes', docId), {
            guestName: cleanName,
            relationship: cleanRelation,
            attendance,
            guestCount: finalGuestCount,
            session: finalSession,
            message: cleanMessage,
            visibility: 'public',
            authorId: activeUser.uid,
            createdAt: serverTimestamp(),
          });
          setFormSuccess('Terima kasih atas doa restu dan konfirmasi kehadiran Anda.');
          resetForm();
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, targetPath);
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
        setFormError('Verifikasi Google dibatalkan. Silakan klik tombol kirim kembali jika ingin melanjutkan.');
      } else {
        setFormError('Gagal menyimpan RSVP & ucapan. Silakan coba beberapa saat lagi.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (wishId: string) => {
    const targetPath = `wishes/${wishId}`;
    try {
      await deleteDoc(doc(db, 'wishes', wishId));
      if (editingId === wishId) resetForm();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, targetPath);
      } catch {
        setFormError('Tidak memiliki izin untuk menghapus ucapan ini.');
      }
    }
  };

  return (
    <section id="rsvp" className="py-20 lg:py-28 px-6 sm:px-10 bg-[#FAF9F7] border-t border-[#E4E2DD]">
      <div className="max-w-6xl mx-auto">
        {/* Section Header & Clean Unboxed Metrics */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-10 border-b border-[#E4E2DD]">
          <div className="max-w-xl">
            <p className="text-xs tracking-[0.16em] text-[#2D4739] font-medium mb-3">
              RSVP &amp; Buku Tamu
            </p>
            <h2 className="font-editorial text-4xl sm:text-5xl text-[#141413] leading-[1.08] text-balance">
              Konfirmasi Kehadiran &amp; Doa Restu
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#575652] leading-relaxed">
              Doa restu serta kehadiran Bapak/Ibu/Saudara/i merupakan kebahagiaan terbesar bagi kami berdua.
            </p>
          </div>

          <div className="flex items-center gap-6 sm:gap-10">
            <div>
              <div className="font-mono tabular-nums text-2xl sm:text-3xl font-medium text-[#141413]">
                {stats.totalEntries}
              </div>
              <div className="text-xs text-[#6B6A66] mt-0.5">Ucapan Masuk</div>
            </div>
            <div className="h-8 w-px bg-[#E4E2DD]" aria-hidden="true" />
            <div>
              <div className="font-mono tabular-nums text-2xl sm:text-3xl font-medium text-[#2D4739]">
                {stats.attendingEntries}
              </div>
              <div className="text-xs text-[#6B6A66] mt-0.5">Konfirmasi Hadir</div>
            </div>
            <div className="h-8 w-px bg-[#E4E2DD]" aria-hidden="true" />
            <div>
              <div className="font-mono tabular-nums text-2xl sm:text-3xl font-medium text-[#141413]">
                {stats.totalGuests}
              </div>
              <div className="text-xs text-[#6B6A66] mt-0.5">Perkiraan Tamu</div>
            </div>
          </div>
        </div>

        {/* Two-column Editorial Layout: Form + Live Wishes Stream */}
        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left: RSVP Form */}
          <div
            id="rsvp-form-card"
            className="lg:col-span-5 bg-white border border-[#E4E2DD] p-6 sm:p-8"
          >
            <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#E4E2DD]">
              <div>
                <h3 className="font-editorial text-2xl text-[#141413]">
                  {editingId ? 'Ubah Konfirmasi & Ucapan' : 'Tulis Ucapan & RSVP'}
                </h3>
                <p className="text-xs text-[#6B6A66] mt-1">
                  {authReady && user
                    ? `Masuk sebagai ${user.displayName || user.email}`
                    : 'Verifikasi 1-klik dengan akun Google saat mengirim'}
                </p>
              </div>
              {authReady && user && (
                <button
                  type="button"
                  onClick={() => void signOutGuest()}
                  className="inline-flex items-center gap-1.5 text-xs text-[#6B6A66] hover:text-[#141413] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar</span>
                </button>
              )}
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-5">
              <div>
                <label htmlFor="guest-name" className="block text-xs font-medium text-[#141413] mb-1.5">
                  Nama Lengkap / Keluarga
                </label>
                <input
                  id="guest-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Contoh: Nadia Putri & Partner"
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F7] border border-[#E4E2DD] text-sm text-[#141413] placeholder:text-[#9A9891] focus:outline-none focus:border-[#2D4739]"
                />
              </div>

              <div>
                <label htmlFor="guest-relation" className="block text-xs font-medium text-[#141413] mb-1.5">
                  Hubungan dengan Mempelai
                </label>
                <select
                  id="guest-relation"
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F7] border border-[#E4E2DD] text-sm text-[#141413] focus:outline-none focus:border-[#2D4739]"
                >
                  <option value="Sahabat & Kerabat">Sahabat &amp; Kerabat</option>
                  <option value="Keluarga Mempelai Wanita">Keluarga Mempelai Wanita (Anna)</option>
                  <option value="Keluarga Mempelai Pria">Keluarga Mempelai Pria (Eko)</option>
                  <option value="Teman Kuliah">Teman Kuliah</option>
                  <option value="Rekan Kerja">Rekan Kerja</option>
                  <option value="Tamu Kehormatan">Tamu Kehormatan</option>
                </select>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#141413] mb-2">
                  Konfirmasi Kehadiran
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(['hadir', 'ragu', 'tidak_hadir'] as AttendanceStatus[]).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => handleAttendanceChange(status)}
                      className={`px-3 py-2.5 text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                        attendance === status
                          ? 'bg-[#2D4739] text-white border-[#2D4739]'
                          : 'bg-[#FAF9F7] text-[#575652] border-[#E4E2DD] hover:border-[#141413]'
                      }`}
                    >
                      {status === 'hadir' ? 'Hadir' : status === 'ragu' ? 'Masih Ragu' : 'Berhalangan'}
                    </button>
                  ))}
                </div>
              </div>

              {attendance !== 'tidak_hadir' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="guest-session" className="block text-xs font-medium text-[#141413] mb-1.5">
                      Sesi Acara
                    </label>
                    <select
                      id="guest-session"
                      value={session}
                      onChange={(e) => setSession(e.target.value as SessionChoice)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF9F7] border border-[#E4E2DD] text-sm text-[#141413] focus:outline-none focus:border-[#2D4739]"
                    >
                      <option value="keduanya">Akad &amp; Resepsi</option>
                      <option value="akad">Akad Nikah (31 Des)</option>
                      <option value="resepsi">Resepsi (1 Jan)</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="guest-count" className="block text-xs font-medium text-[#141413] mb-1.5">
                      Jumlah Tamu
                    </label>
                    <select
                      id="guest-count"
                      value={guestCount}
                      onChange={(e) => setGuestCount(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 bg-[#FAF9F7] border border-[#E4E2DD] text-sm text-[#141413] font-mono tabular-nums focus:outline-none focus:border-[#2D4739]"
                    >
                      {[1, 2, 3, 4, 5].map((num) => (
                        <option key={num} value={num}>
                          {num} Orang
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="guest-message" className="text-xs font-medium text-[#141413]">
                    Ucapan &amp; Doa untuk Anna &amp; Eko
                  </label>
                  <span className="text-[11px] font-mono tabular-nums text-[#6B6A66]">
                    {message.length}/500
                  </span>
                </div>
                <textarea
                  id="guest-message"
                  rows={4}
                  required
                  minLength={3}
                  maxLength={500}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tuliskan doa terbaik untuk perjalanan baru Anna & Eko..."
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F7] border border-[#E4E2DD] text-sm text-[#141413] placeholder:text-[#9A9891] focus:outline-none focus:border-[#2D4739] resize-y"
                />
              </div>

              {formError && (
                <p role="alert" className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5">
                  {formError}
                </p>
              )}

              {formSuccess && (
                <p role="status" className="flex items-center gap-2 text-xs text-[#1F352B] bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-2.5">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{formSuccess}</span>
                </p>
              )}

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#2D4739] text-white text-sm font-medium hover:bg-[#1F352B] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {submitting
                      ? 'Mengirim...'
                      : editingId
                        ? 'Simpan Perubahan'
                        : user
                          ? 'Kirim Ucapan & RSVP'
                          : 'Masuk Google & Kirim'}
                  </span>
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-3 border border-[#E4E2DD] text-sm text-[#575652] hover:text-[#141413] whitespace-nowrap cursor-pointer"
                  >
                    Batal
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Right: Live Guestbook Feed */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E4E2DD]">
              <h3 className="font-editorial text-2xl text-[#141413]">
                Untaian Doa Tamu
              </h3>

              <div className="inline-flex items-center gap-1 p-1 bg-[#EFECE6]" role="tablist" aria-label="Filter ucapan">
                {(
                  [
                    { key: 'all', label: 'Semua' },
                    { key: 'hadir', label: 'Hadir' },
                    { key: 'ragu', label: 'Ragu' },
                    { key: 'tidak_hadir', label: 'Titip Doa' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={filter === tab.key}
                    onClick={() => setFilter(tab.key)}
                    className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      filter === tab.key
                        ? 'bg-white text-[#141413] shadow-xs'
                        : 'text-[#575652] hover:text-[#141413]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 space-y-0 divide-y divide-[#E4E2DD]">
              {loadingWishes ? (
                <div className="py-12 text-center text-sm text-[#6B6A66]">
                  Memuat doa &amp; ucapan tamu...
                </div>
              ) : loadError ? (
                <div className="py-12 text-center text-sm text-[#991B1B]">{loadError}</div>
              ) : filteredWishes.length === 0 ? (
                <div className="py-14 text-center border border-dashed border-[#D6D3CB] bg-white px-6">
                  <p className="font-editorial text-2xl text-[#141413]">
                    Belum ada ucapan pada kategori ini
                  </p>
                  <p className="mt-2 text-sm text-[#6B6A66]">
                    Jadilah yang pertama menuliskan doa restu dan konfirmasi kehadiran untuk Anna &amp; Eko.
                  </p>
                </div>
              ) : (
                filteredWishes.map((wish) => {
                  const isOwner = Boolean(user && wish.authorId === user.uid);
                  const canDelete = isOwner || isHostAdmin;

                  return (
                    <article key={wish.id} className="py-6 first:pt-2">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h4 className="text-base font-semibold text-[#141413]">
                            {wish.guestName}
                          </h4>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B6A66]">
                            <span>{wish.relationship}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                wish.attendance === 'hadir'
                                  ? 'text-[#2D4739] font-medium'
                                  : 'text-[#575652]'
                              }
                            >
                              {ATTENDANCE_LABELS[wish.attendance]}
                            </span>
                            {wish.attendance !== 'tidak_hadir' && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">{wish.guestCount} tamu</span>
                                <span aria-hidden="true">·</span>
                                <span>{SESSION_LABELS[wish.session]}</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span>{formatRelativeDate(wish.createdAt)}</span>
                          </div>
                        </div>

                        {(isOwner || canDelete) && (
                          <div className="flex items-center gap-1 shrink-0">
                            {isOwner && (
                              <button
                                type="button"
                                onClick={() => startEditing(wish)}
                                aria-label="Edit ucapan Anda"
                                className="p-2 text-[#6B6A66] hover:text-[#141413] transition-colors cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => void handleDelete(wish.id)}
                                aria-label="Hapus ucapan"
                                className="p-2 text-[#6B6A66] hover:text-[#991B1B] transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <p className="mt-3 text-sm text-[#32312E] leading-relaxed whitespace-pre-line">
                        {wish.message}
                      </p>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
