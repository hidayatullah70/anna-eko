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
import { useLanguage } from '../i18n/LanguageContext';
import type { Language, RelationKey } from '../i18n/types';
import {
  auth,
  db,
  handleFirestoreError,
  HOST_ADMIN_EMAIL,
  OperationType,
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

function formatRelativeDate(ts: Timestamp | null, lang: Language, justNowLabel: string): string {
  if (!ts) return justNowLabel;
  const locale = lang === 'en' ? 'en-US' : lang === 'zh' ? 'zh-TW' : 'id-ID';
  try {
    return ts.toDate().toLocaleDateString(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return justNowLabel;
  }
}

const RELATION_KEYS: RelationKey[] = [
  'Sahabat & Kerabat',
  'Keluarga Mempelai Wanita',
  'Keluarga Mempelai Pria',
  'Teman Kuliah',
  'Rekan Kerja',
  'Tamu Kehormatan',
];

export function RsvpWishesSection({ initialGuestName }: RsvpWishesSectionProps) {
  const { lang, t } = useLanguage();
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
        setLoadError('load_failed');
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
      setFormError(t.rsvp.errorName);
      return;
    }
    if (cleanRelation.length < 2 || cleanRelation.length > 50) {
      setFormError(t.rsvp.errorRelation);
      return;
    }
    if (cleanMessage.length < 3 || cleanMessage.length > 500) {
      setFormError(t.rsvp.errorMessage);
      return;
    }

    const finalGuestCount = attendance === 'tidak_hadir' ? 0 : Math.max(1, Math.min(5, Math.round(guestCount)));
    const finalSession: SessionChoice =
      attendance === 'tidak_hadir' ? 'tidak_hadir' : session === 'tidak_hadir' ? 'keduanya' : session;

    setSubmitting(true);
    try {
      const activeUser = auth.currentUser;
      const verifiedUid =
        activeUser && activeUser.emailVerified ? activeUser.uid : null;

      if (editingId && verifiedUid) {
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
          setFormSuccess(t.rsvp.successUpdate);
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
            authorId: verifiedUid ?? 'guest',
            createdAt: serverTimestamp(),
          });
          setFormSuccess(t.rsvp.successCreate);
          resetForm();
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, targetPath);
        }
      }
    } catch {
      setFormError(t.rsvp.errorSave);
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
        setFormError(t.rsvp.errorDelete);
      }
    }
  };

  return (
    <section id="rsvp" className="py-14 sm:py-20 lg:py-28 px-4 sm:px-10 bg-[#FAF9F7] border-t border-[#E4E2DD]">
      <div className="max-w-6xl mx-auto">
        {/* Section Header & Clean Unboxed Metrics */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 sm:gap-8 pb-8 sm:pb-10 border-b border-[#E4E2DD]">
          <div className="max-w-xl">
            <p className="text-xs tracking-[0.16em] text-[#2D4739] font-medium mb-3">
              {t.rsvp.eyebrow}
            </p>
            <h2 className="font-editorial text-[clamp(2rem,8.5vw,3rem)] text-[#141413] leading-[1.08] text-balance">
              {t.rsvp.title}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#575652] leading-relaxed">
              {t.rsvp.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:flex sm:items-center sm:gap-10">
            <div>
              <div className="font-mono tabular-nums text-[clamp(1.35rem,6vw,1.875rem)] font-medium text-[#141413] leading-none">
                {stats.totalEntries}
              </div>
              <div className="text-[11px] sm:text-xs text-[#6B6A66] mt-1 leading-tight">{t.rsvp.statWishes}</div>
            </div>
            <div className="hidden sm:block h-8 w-px bg-[#E4E2DD]" aria-hidden="true" />
            <div>
              <div className="font-mono tabular-nums text-[clamp(1.35rem,6vw,1.875rem)] font-medium text-[#2D4739] leading-none">
                {stats.attendingEntries}
              </div>
              <div className="text-[11px] sm:text-xs text-[#6B6A66] mt-1 leading-tight">{t.rsvp.statAttending}</div>
            </div>
            <div className="hidden sm:block h-8 w-px bg-[#E4E2DD]" aria-hidden="true" />
            <div>
              <div className="font-mono tabular-nums text-[clamp(1.35rem,6vw,1.875rem)] font-medium text-[#141413] leading-none">
                {stats.totalGuests}
              </div>
              <div className="text-[11px] sm:text-xs text-[#6B6A66] mt-1 leading-tight">{t.rsvp.statGuests}</div>
            </div>
          </div>
        </div>

        {/* Two-column Editorial Layout: Form + Live Wishes Stream */}
        <div className="mt-8 sm:mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-start">
          {/* Left: RSVP Form */}
          <div
            id="rsvp-form-card"
            className="lg:col-span-5 bg-white border border-[#E4E2DD] p-5 sm:p-8 min-w-0"
          >
            <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#E4E2DD]">
              <div>
                <h3 className="font-editorial text-2xl text-[#141413]">
                  {editingId ? t.rsvp.formTitleEdit : t.rsvp.formTitleNew}
                </h3>
                <p className="text-xs text-[#6B6A66] mt-1">
                  {authReady && user
                    ? `${t.rsvp.signedInAs} ${user.displayName || user.email}`
                    : t.rsvp.noLoginNote}
                </p>
              </div>
              {authReady && user && (
                <button
                  type="button"
                  onClick={() => void signOutGuest()}
                  className="inline-flex items-center gap-1.5 text-xs text-[#6B6A66] hover:text-[#141413] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t.rsvp.signOut}</span>
                </button>
              )}
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-5">
              <div>
                <label htmlFor="guest-name" className="block text-xs font-medium text-[#141413] mb-1.5">
                  {t.rsvp.nameLabel}
                </label>
                <input
                  id="guest-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder={t.rsvp.namePlaceholder}
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F7] border border-[#E4E2DD] text-sm text-[#141413] placeholder:text-[#9A9891] focus:outline-none focus:border-[#2D4739]"
                />
              </div>

              <div>
                <label htmlFor="guest-relation" className="block text-xs font-medium text-[#141413] mb-1.5">
                  {t.rsvp.relationLabel}
                </label>
                <select
                  id="guest-relation"
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F7] border border-[#E4E2DD] text-sm text-[#141413] focus:outline-none focus:border-[#2D4739]"
                >
                  {RELATION_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {t.rsvp.relations[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#141413] mb-2">
                  {t.rsvp.attendanceLabel}
                </span>
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                  {(['hadir', 'ragu', 'tidak_hadir'] as AttendanceStatus[]).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => handleAttendanceChange(status)}
                      className={`min-h-[44px] px-2 sm:px-3 py-2 text-[11px] sm:text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                        attendance === status
                          ? 'bg-[#2D4739] text-white border-[#2D4739]'
                          : 'bg-[#FAF9F7] text-[#575652] border-[#E4E2DD] hover:border-[#141413]'
                      }`}
                    >
                      {t.rsvp.attendanceShort[status]}
                    </button>
                  ))}
                </div>
              </div>

              {attendance !== 'tidak_hadir' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="guest-session" className="block text-xs font-medium text-[#141413] mb-1.5">
                      {t.rsvp.sessionLabel}
                    </label>
                    <select
                      id="guest-session"
                      value={session}
                      onChange={(e) => setSession(e.target.value as SessionChoice)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF9F7] border border-[#E4E2DD] text-sm text-[#141413] focus:outline-none focus:border-[#2D4739]"
                    >
                      <option value="keduanya">{t.rsvp.sessionOptions.keduanya}</option>
                      <option value="akad">{t.rsvp.sessionOptions.akad}</option>
                      <option value="resepsi">{t.rsvp.sessionOptions.resepsi}</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="guest-count" className="block text-xs font-medium text-[#141413] mb-1.5">
                      {t.rsvp.guestCountLabel}
                    </label>
                    <select
                      id="guest-count"
                      value={guestCount}
                      onChange={(e) => setGuestCount(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 bg-[#FAF9F7] border border-[#E4E2DD] text-sm text-[#141413] font-mono tabular-nums focus:outline-none focus:border-[#2D4739]"
                    >
                      {[1, 2, 3, 4, 5].map((num) => (
                        <option key={num} value={num}>
                          {num} {t.rsvp.guestUnit}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="guest-message" className="text-xs font-medium text-[#141413]">
                    {t.rsvp.messageLabel}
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
                  placeholder={t.rsvp.messagePlaceholder}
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
                      ? t.rsvp.submitLoading
                      : editingId
                        ? t.rsvp.submitEdit
                        : t.rsvp.submitIdle}
                  </span>
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-3 border border-[#E4E2DD] text-sm text-[#575652] hover:text-[#141413] whitespace-nowrap cursor-pointer"
                  >
                    {t.rsvp.cancelEdit}
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Right: Live Guestbook Feed */}
          <div className="lg:col-span-7 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-5 border-b border-[#E4E2DD]">
              <h3 className="font-editorial text-2xl text-[#141413]">
                {t.rsvp.wishesTitle}
              </h3>

              <div className="inline-flex items-center gap-1 p-1 bg-[#EFECE6] max-w-full overflow-x-auto self-start sm:self-auto" role="tablist" aria-label={t.rsvp.filterAria}>
                {(
                  [
                    { key: 'all', label: t.rsvp.filterAll },
                    { key: 'hadir', label: t.rsvp.filterHadir },
                    { key: 'ragu', label: t.rsvp.filterRagu },
                    { key: 'tidak_hadir', label: t.rsvp.filterTitip },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={filter === tab.key}
                    onClick={() => setFilter(tab.key)}
                    className={`min-h-[36px] px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
                  {t.rsvp.loadingWishes}
                </div>
              ) : loadError ? (
                <div className="py-12 text-center text-sm text-[#991B1B]">{t.rsvp.loadError}</div>
              ) : filteredWishes.length === 0 ? (
                <div className="py-14 text-center border border-dashed border-[#D6D3CB] bg-white px-6">
                  <p className="font-editorial text-2xl text-[#141413]">
                    {t.rsvp.emptyTitle}
                  </p>
                  <p className="mt-2 text-sm text-[#6B6A66]">
                    {t.rsvp.emptySubtitle}
                  </p>
                </div>
              ) : (
                filteredWishes.map((wish) => {
                  const isOwner = Boolean(
                    user && wish.authorId !== 'guest' && wish.authorId === user.uid,
                  );
                  const canDelete = isOwner || isHostAdmin;
                  const displayRelation =
                    t.rsvp.relations[wish.relationship as RelationKey] ?? wish.relationship;

                  return (
                    <article key={wish.id} className="py-6 first:pt-2">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h4 className="text-base font-semibold text-[#141413]">
                            {wish.guestName}
                          </h4>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B6A66]">
                            <span>{displayRelation}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                wish.attendance === 'hadir'
                                  ? 'text-[#2D4739] font-medium'
                                  : 'text-[#575652]'
                              }
                            >
                              {t.rsvp.attendanceFull[wish.attendance]}
                            </span>
                            {wish.attendance !== 'tidak_hadir' && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {wish.guestCount} {t.rsvp.guestCountBadge}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{t.rsvp.sessionOptions[wish.session]}</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span>{formatRelativeDate(wish.createdAt, lang, t.rsvp.justNow)}</span>
                          </div>
                        </div>

                        {(isOwner || canDelete) && (
                          <div className="flex items-center gap-1 shrink-0">
                            {isOwner && (
                              <button
                                type="button"
                                onClick={() => startEditing(wish)}
                                aria-label={t.rsvp.editAria}
                                className="p-2 text-[#6B6A66] hover:text-[#141413] transition-colors cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => void handleDelete(wish.id)}
                                aria-label={t.rsvp.deleteAria}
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
