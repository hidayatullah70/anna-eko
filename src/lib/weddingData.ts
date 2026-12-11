export interface WeddingEventItem {
  id: 'akad' | 'resepsi';
  indexLabel: string;
  title: string;
  subtitle: string;
  dayName: string;
  dateDisplay: string;
  isoStart: string;
  isoEnd: string;
  timeDisplay: string;
  venueName: string;
  venueAddress: string;
  mapsUrl: string;
  dressCode: string;
  image: string;
  imageAlt: string;
}

export interface GalleryPhoto {
  id: string;
  src: string;
  alt: string;
  caption: string;
  location: string;
  aspect: 'portrait' | 'landscape' | 'wide';
}

export interface BankAccountInfo {
  id: string;
  bankName: string;
  bankShort: string;
  accountNumber: string;
  accountNumberClean: string;
  accountHolder: string;
  branch: string;
  qrisPayload: string;
  qrisLabel: string;
}

export interface StoryChapter {
  year: string;
  title: string;
  summary: string;
}

export const COUPLE_DATA = {
  bride: {
    firstName: 'Anna',
    fullName: 'Anna Susanna',
    parentLine: 'Puteri dari Bapak Amir & Ibu Wati',
    father: 'Bapak Amir',
    mother: 'Ibu Wati',
    bio: 'Menemukan ketenangan dalam percakapan sederhana, kopi pagi, dan rencana masa depan yang dibangun dengan sabar.',
    portrait: '/src/assets/images/bride_portrait_anna_1796982994286.jpg',
    portraitAlt: 'Potret pengantin wanita Anna Susanna dalam busana kebaya modern putih gading',
  },
  groom: {
    firstName: 'Eko',
    fullName: 'Eko Susanto',
    parentLine: 'Putera dari Bapak Umar & Ibu Wita',
    father: 'Bapak Umar',
    mother: 'Ibu Wita',
    bio: 'Percaya bahwa rumah terbaik bukanlah sebuah tempat, melainkan seseorang yang memilih berjalan berdampingan setiap hari.',
    portrait: '/src/assets/images/groom_portrait_eko_1796983044039.jpg',
    portraitAlt: 'Potret pengantin pria Eko Susanto mengenakan setelan jas arang klasik',
  },
  heroImage: '/src/assets/images/hero_couple_editorial_1796983010722.jpg',
  heroImageAlt: 'Potret editorial Anna Susanna dan Eko Susanto di aula arsitektur travertine',
  targetDateIso: '2026-12-31T08:00:00+07:00',
  quote: {
    arabic: 'وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُمْ مِنْ أَنْفُسِكُمْ أَزْوَاجًا لِتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُمْ مَوَدَّةً وَرَحْمَةً',
    translation:
      'Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri, supaya kamu cenderung dan merasa tenteram kepadanya, dan dijadikan-Nya di antaramu rasa kasih dan sayang.',
    source: 'QS. Ar-Rum: 21',
  },
};

export const WEDDING_EVENTS: WeddingEventItem[] = [
  {
    id: 'akad',
    indexLabel: '01',
    title: 'Akad Nikah',
    subtitle: 'Ijab Qabul & Doa Bersama',
    dayName: 'Kamis',
    dateDisplay: '31 Desember 2026',
    isoStart: '20261231T010000Z', // 08:00 WIB
    isoEnd: '20261231T033000Z',   // 10:30 WIB
    timeDisplay: '08.00 – 10.30 WIB',
    venueName: 'Masjid At-Tien',
    venueAddress: 'Taman Mini Indonesia Indah (TMII), Jl. Raya Taman Mini, Jakarta Timur',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Masjid+At-Tien+Taman+Mini+Indonesia+Indah',
    dressCode: 'Ivory, Putih Gading, atau Nuansa Netral',
    image: '/src/assets/images/venue_akad_masjid_1796982995975.jpg',
    imageAlt: 'Suasana halaman Masjid At-Tien dengan dekorasi bunga putih untuk prosesi akad nikah',
  },
  {
    id: 'resepsi',
    indexLabel: '02',
    title: 'Resepsi Pernikahan',
    subtitle: 'Perjamuan & Silaturahmi Awal Tahun',
    dayName: 'Jumat',
    dateDisplay: '1 Januari 2027',
    isoStart: '20270101T040000Z', // 11:00 WIB
    isoEnd: '20270101T080000Z',   // 15:00 WIB
    timeDisplay: '11.00 – 15.00 WIB',
    venueName: 'Balai Sarbini Jakarta',
    venueAddress: 'Jl. Jend. Sudirman Kav. 50, Semanggi, Jakarta Selatan',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Balai+Sarbini+Jakarta',
    dressCode: 'Modern Formal — Sage, Charcoal, atau Champagne',
    image: '/src/assets/images/venue_resepsi_ballroom_1796983002780.jpg',
    imageAlt: 'Interior aula resepsi modern elegan dengan bunga anggrek putih dan pencahayaan hangat',
  },
];

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    year: '2022',
    title: 'Pertemuan Pertama di Jakarta',
    summary:
      'Berawal dari obrolan singkat di sebuah acara komunitas desain dan fotografi, percakapan yang semula formal perlahan berubah menjadi cerita panjang yang tak pernah kehabisan topik.',
  },
  {
    year: '2024',
    title: 'Belajar Bertumbuh Bersama',
    summary:
      'Melewati berbagai musim kesibukan, perjalanan lintas kota, dan diskusi keluarga yang hangat, kami menyadari bahwa keselarasan nilai hidup adalah fondasi paling berharga.',
  },
  {
    year: '2026',
    title: 'Lamaran & Restu Kedua Keluarga',
    summary:
      'Di hadapan Bapak Amir & Ibu Wati serta Bapak Umar & Ibu Wita, niat baik kami disatukan dengan doa dan restu hangat dari keluarga besar.',
  },
  {
    year: '2026 — 2027',
    title: 'Menutup Tahun dengan Janji Suci',
    summary:
      'Memilih 31 Desember 2026 untuk mengikat akad suci di Masjid At-Tien TMII, dan menyambut fajar 1 Januari 2027 bersama orang-orang tersayang di Balai Sarbini Jakarta.',
  },
];

export const GALLERY_PHOTOS: GalleryPhoto[] = [
  {
    id: 'editorial-main',
    src: '/src/assets/images/hero_couple_editorial_1796983010722.jpg',
    alt: 'Anna Susanna dan Eko Susanto berdiri berdampingan di koridor batu travertine',
    caption: 'Quiet Elegance — Sesi Editorial Utama',
    location: 'Jakarta · 35mm Film',
    aspect: 'portrait',
  },
  {
    id: 'courtyard-walk',
    src: '/src/assets/images/gallery_couple_walk_1796983015876.jpg',
    alt: 'Anna dan Eko berjalan bergandengan tangan di halaman berarsitektur modern',
    caption: 'Golden Hour Walk',
    location: 'Courtyard Botanical · 35mm Film',
    aspect: 'landscape',
  },
  {
    id: 'anna-detail',
    src: '/src/assets/images/bride_portrait_anna_1796982994286.jpg',
    alt: 'Anna Susanna memegang buket bunga calla lily putih di dekat jendela',
    caption: 'Anna Susanna — Modern Ivory Kebaya',
    location: 'Studio Portrait',
    aspect: 'portrait',
  },
  {
    id: 'eko-detail',
    src: '/src/assets/images/groom_portrait_eko_1796983044039.jpg',
    alt: 'Eko Susanto dalam balutan jas arang dan korsase anggrek putih',
    caption: 'Eko Susanto — Bespoke Charcoal Suit',
    location: 'Studio Portrait',
    aspect: 'portrait',
  },
  {
    id: 'akad-venue',
    src: '/src/assets/images/venue_akad_masjid_1796982995975.jpg',
    alt: 'Pelataran Masjid At-Tien TMII untuk akad nikah pagi hari',
    caption: 'Masjid At-Tien TMII — 31 Desember 2026',
    location: 'Jakarta Timur',
    aspect: 'wide',
  },
  {
    id: 'resepsi-venue',
    src: '/src/assets/images/venue_resepsi_ballroom_1796983002780.jpg',
    alt: 'Ruang resepsi Balai Sarbini Jakarta dengan tata cahaya modern',
    caption: 'Balai Sarbini Jakarta — 1 Januari 2027',
    location: 'Jakarta Selatan',
    aspect: 'wide',
  },
];

export const BANK_ACCOUNTS: BankAccountInfo[] = [
  {
    id: 'bca-anna',
    bankName: 'Bank Central Asia (BCA)',
    bankShort: 'BCA',
    accountNumber: '5480 2918 47',
    accountNumberClean: '5480291847',
    accountHolder: 'Anna Susanna',
    branch: 'KCP Sudirman Jakarta',
    qrisLabel: 'QRIS Transfer · Anna Susanna (BCA)',
    qrisPayload: '00020101021126570011ID.CO.BCA.WWW011893600014005480291847020954802918470303UMI5204599953033605802ID5912ANNA SUSANNA6007JAKARTA6105121906304A1B2',
  },
  {
    id: 'mandiri-eko',
    bankName: 'Bank Mandiri',
    bankShort: 'MANDIRI',
    accountNumber: '1240 0098 7654 3',
    accountNumberClean: '1240009876543',
    accountHolder: 'Eko Susanto',
    branch: 'KC Jakarta Semanggi',
    qrisLabel: 'QRIS Transfer · Eko Susanto (Mandiri)',
    qrisPayload: '00020101021126590014ID.CO.MANDIRI.WWW0118936000081240009876543021312400098765430303UMI5204599953033605802ID5911EKO SUSANTO6007JAKARTA6105129306304C3D4',
  },
];

export function buildGoogleCalendarUrl(event: WeddingEventItem): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${event.title} — Anna Susanna & Eko Susanto`,
    dates: `${event.isoStart}/${event.isoEnd}`,
    details: `Undangan ${event.title} Anna Susanna (Puteri Bpk. Amir & Ibu Wati) & Eko Susanto (Putera Bpk. Umar & Ibu Wita). Dress code: ${event.dressCode}.`,
    location: `${event.venueName}, ${event.venueAddress}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export const PUBLIC_WEDDING_URL = 'https://anna-eko-wedding.vercel.app';

export function buildPersonalizedInviteUrl(baseUrl: string, guestName: string): string {
  const cleanBase = (baseUrl.trim() || PUBLIC_WEDDING_URL).replace(/\/+$/, '');
  const trimmed = guestName.trim();
  if (!trimmed) return cleanBase;
  const sep = cleanBase.includes('?') ? '&' : '?';
  return `${cleanBase}${sep}to=${encodeURIComponent(trimmed)}`;
}

export function buildWhatsAppInvitationMessage(guestName: string, shareUrl: string): string {
  const addressee = guestName.trim() || 'Bapak/Ibu/Saudara/i';
  return [
    `Kepada Yth.`,
    `*${addressee}*`,
    ``,
    `Assalamu'alaikum Warahmatullahi Wabarakatuh.`,
    `Dengan memohon rahmat dan ridho Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu pada acara pernikahan kami:`,
    ``,
    `*Anna Susanna*`,
    `Puteri dari Bpk. Amir & Ibu Wati`,
    `&`,
    `*Eko Susanto*`,
    `Putera dari Bpk. Umar & Ibu Wita`,
    ``,
    `• *Akad Nikah*: Kamis, 31 Desember 2026 (08.00 – 10.30 WIB)`,
    `  Masjid At-Tien, Taman Mini Indonesia Indah`,
    `• *Resepsi*: Jumat, 1 Januari 2027 (11.00 – 15.00 WIB)`,
    `  Balai Sarbini Jakarta`,
    ``,
    `Buka undangan digital khusus untuk Anda melalui tautan berikut:`,
    `${shareUrl}`,
    ``,
    `Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir.`,
    ``,
    `Wassalamu'alaikum Warahmatullahi Wabarakatuh.`,
    `Kami yang berbahagia,`,
    `*Anna & Eko*`,
  ].join('\n');
}
