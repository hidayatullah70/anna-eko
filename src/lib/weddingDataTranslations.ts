import type { Language } from '../i18n/types';
import { COUPLE_EN, EVENTS_EN, GALLERY_EN, STORIES_EN } from './weddingContentEn';
import { COUPLE_ZH, EVENTS_ZH, GALLERY_ZH, STORIES_ZH } from './weddingContentZh';
import {
  COUPLE_DATA,
  GALLERY_PHOTOS,
  PUBLIC_WEDDING_URL,
  STORY_CHAPTERS,
  WEDDING_EVENTS,
  buildPersonalizedInviteUrl,
  buildWhatsAppInvitationMessage,
  type GalleryPhoto,
  type StoryChapter,
  type WeddingEventItem,
} from './weddingData';

export function getLocalizedCoupleData(lang: Language) {
  if (lang === 'id') return COUPLE_DATA;
  const override = lang === 'en' ? COUPLE_EN : COUPLE_ZH;
  return {
    ...COUPLE_DATA,
    bride: { ...COUPLE_DATA.bride, ...override.bride },
    groom: { ...COUPLE_DATA.groom, ...override.groom },
    heroImageAlt: override.heroImageAlt,
    quote: { ...COUPLE_DATA.quote, ...override.quote },
  };
}

export function getLocalizedWeddingEvents(lang: Language): WeddingEventItem[] {
  if (lang === 'id') return WEDDING_EVENTS;
  const override = lang === 'en' ? EVENTS_EN : EVENTS_ZH;
  return WEDDING_EVENTS.map((ev) => ({
    ...ev,
    ...override[ev.id],
  }));
}

export function getLocalizedStoryChapters(lang: Language): StoryChapter[] {
  if (lang === 'id') return STORY_CHAPTERS;
  const overrides = lang === 'en' ? STORIES_EN : STORIES_ZH;
  return STORY_CHAPTERS.map((chapter, idx) => ({
    ...chapter,
    ...(overrides[idx] ?? {}),
  }));
}

export function getLocalizedGalleryPhotos(lang: Language): GalleryPhoto[] {
  if (lang === 'id') return GALLERY_PHOTOS;
  const overrides = lang === 'en' ? GALLERY_EN : GALLERY_ZH;
  return GALLERY_PHOTOS.map((photo) => ({
    ...photo,
    ...(overrides[photo.id] ?? {}),
  }));
}

export function buildLocalizedGoogleCalendarUrl(event: WeddingEventItem, lang: Language): string {
  const couple = getLocalizedCoupleData(lang);
  let details: string;
  if (lang === 'en') {
    details = `Invitation to ${event.title} of ${couple.bride.fullName} (${couple.bride.parentLine}) & ${couple.groom.fullName} (${couple.groom.parentLine}). Attire: ${event.dressCode}.`;
  } else if (lang === 'zh') {
    details = `誠摯邀請參加 ${couple.bride.fullName}（${couple.bride.parentLine}）與 ${couple.groom.fullName}（${couple.groom.parentLine}）的「${event.title}」。服裝建議：${event.dressCode}。`;
  } else {
    details = `Undangan ${event.title} ${couple.bride.fullName} (${couple.bride.parentLine}) & ${couple.groom.fullName} (${couple.groom.parentLine}). Dress code: ${event.dressCode}.`;
  }

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${event.title} — ${couple.bride.fullName} & ${couple.groom.fullName}`,
    dates: `${event.isoStart}/${event.isoEnd}`,
    details,
    location: `${event.venueName}, ${event.venueAddress}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildLocalizedInviteUrl(
  baseUrl: string,
  guestName: string,
  lang: Language = 'id',
): string {
  const baseWithGuest = buildPersonalizedInviteUrl(baseUrl, guestName);
  const cleanBase = baseWithGuest || PUBLIC_WEDDING_URL;
  if (lang === 'id') return cleanBase;
  const sep = cleanBase.includes('?') ? '&' : '?';
  return `${cleanBase}${sep}lang=${lang}`;
}

export function buildLocalizedWhatsAppInvitationMessage(
  guestName: string,
  shareUrl: string,
  lang: Language = 'id',
): string {
  if (lang === 'id') {
    return buildWhatsAppInvitationMessage(guestName, shareUrl);
  }

  if (lang === 'en') {
    const addressee = guestName.trim() || 'Dear Honored Guest';
    return [
      `To:`,
      `*${addressee}*`,
      ``,
      `Assalamu'alaikum Warahmatullahi Wabarakatuh.`,
      `Seeking the grace and blessing of Allah SWT, we warmly invite you to attend and bestow your prayers upon our wedding celebration:`,
      ``,
      `*Cici Prihartini*`,
      `Daughter of Mr. Jumanto & Mrs. Warsih`,
      `&`,
      `*Nazi Rinaldi*`,
      `Son of Mr. Nawawi & Mrs. Nurhayati`,
      ``,
      `• *Solemnization (Akad Nikah)*: Thursday, December 31, 2026 (08:00 – 10:30 WIB)`,
      `  Masjid At-Tien, Taman Mini Indonesia Indah`,
      `• *Wedding Reception*: Friday, January 1, 2027 (11:00 – 15:00 WIB)`,
      `  Balai Sarbini Jakarta`,
      ``,
      `Open your personalized digital wedding invitation here:`,
      `${shareUrl}`,
      ``,
      `Your presence and blessings would be our greatest honor and joy.`,
      ``,
      `Wassalamu'alaikum Warahmatullahi Wabarakatuh.`,
      `With warmth and gratitude,`,
      `*Cici & Nazi*`,
    ].join('\n');
  }

  const addressee = guestName.trim() || '敬愛的親友貴賓';
  return [
    `敬邀：`,
    `*${addressee}*`,
    ``,
    `願真主的平安、慈憫與祝福常伴您左右。`,
    `我們祈求真主賜予恩典與祝福，誠摯邀請您蒞臨見證我們的婚禮盛典：`,
    ``,
    `*Cici Prihartini*`,
    `Jumanto 先生與 Warsih 女士之掌上明珠`,
    `&`,
    `*Nazi Rinaldi*`,
    `Nawawi 先生與 Nurhayati 女士之令郎`,
    ``,
    `• *證婚儀式 (Akad Nikah)*：2026年12月31日 星期四 (08:00 – 10:30 WIB)`,
    `  Masjid At-Tien 清真寺, Taman Mini Indonesia Indah`,
    `• *結婚喜宴*：2027年1月1日 星期五 (11:00 – 15:00 WIB)`,
    `  雅加達 Balai Sarbini 宴會廳`,
    ``,
    `歡迎點擊下方連結開啟您的專屬電子請柬：`,
    `${shareUrl}`,
    ``,
    `若蒙撥冗蒞臨並賜予祝福，我們將倍感榮幸與喜悅。`,
    ``,
    `謹上最誠摯的問候，`,
    `*Cici & Nazi 敬邀*`,
  ].join('\n');
}
