export type Language = 'id' | 'en' | 'zh';

export const SUPPORTED_LANGUAGES: {
  code: Language;
  shortLabel: string;
  label: string;
}[] = [
  { code: 'id', shortLabel: 'ID', label: 'Indonesia' },
  { code: 'en', shortLabel: 'EN', label: 'English' },
  { code: 'zh', shortLabel: '繁中', label: '繁體中文' },
];

export type RelationKey =
  | 'Sahabat & Kerabat'
  | 'Keluarga Mempelai Wanita'
  | 'Keluarga Mempelai Pria'
  | 'Teman Kuliah'
  | 'Rekan Kerja'
  | 'Tamu Kehormatan';

export interface TranslationDict {
  meta: {
    pageTitle: string;
  };
  switcher: {
    ariaLabel: string;
  };
  nav: {
    ariaMainNav: string;
    couples: string;
    story: string;
    events: string;
    gallery: string;
    rsvp: string;
    rsvpCta: string;
  };
  cover: {
    badge: string;
    locationYear: string;
    eyebrow: string;
    akadLine: string;
    resepsiLine: string;
    toLabel: string;
    defaultGuest: string;
    inviteNote: string;
    openBtn: string;
    musicHint: string;
    fallbackSubtitle: string;
  };
  hero: {
    badge: string;
    city: string;
    guestGreetingPrefix: string;
    guestGreetingBody: string;
    defaultBody: string;
    akadLabel: string;
    akadDate: string;
    akadVenue: string;
    resepsiLabel: string;
    resepsiDate: string;
    resepsiVenue: string;
    confirmCta: string;
    scheduleCta: string;
    fallbackSubtitle: string;
  };
  countdown: {
    ariaLabel: string;
    eyebrow: string;
    passedTitle: string;
    targetDateTitle: string;
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
  };
  marquee: {
    mobileSub: string;
    item1: string;
    item2: string;
    item3: string;
  };
  couple: {
    bismillah: string;
    sectionEyebrow: string;
    sectionTitle: string;
    brideRole: string;
    groomRole: string;
  };
  story: {
    eyebrow: string;
    title: string;
    subtitle: string;
  };
  events: {
    eyebrow: string;
    title: string;
    subtitle: string;
    dayDateLabel: string;
    timeLabel: string;
    venueLabel: string;
    dressCodeLabel: string;
    mapsCta: string;
    calendarCta: string;
  };
  gallery: {
    eyebrow: string;
    title: string;
    subtitle: string;
    filterAria: string;
    tabAll: string;
    tabMempelai: string;
    tabCerita: string;
    tabLokasi: string;
    closeAria: string;
    prevAria: string;
    nextAria: string;
    prevBtn: string;
    nextBtn: string;
    viewPhotoPrefix: string;
  };
  rsvp: {
    eyebrow: string;
    title: string;
    subtitle: string;
    statWishes: string;
    statAttending: string;
    statGuests: string;
    formTitleNew: string;
    formTitleEdit: string;
    signedInAs: string;
    noLoginNote: string;
    signOut: string;
    nameLabel: string;
    namePlaceholder: string;
    relationLabel: string;
    relations: Record<RelationKey, string>;
    attendanceLabel: string;
    attendanceShort: {
      hadir: string;
      ragu: string;
      tidak_hadir: string;
    };
    attendanceFull: {
      hadir: string;
      ragu: string;
      tidak_hadir: string;
    };
    sessionLabel: string;
    sessionOptions: {
      keduanya: string;
      akad: string;
      resepsi: string;
      tidak_hadir: string;
    };
    guestCountLabel: string;
    guestUnit: string;
    messageLabel: string;
    messagePlaceholder: string;
    submitIdle: string;
    submitEdit: string;
    submitLoading: string;
    cancelEdit: string;
    errorName: string;
    errorRelation: string;
    errorMessage: string;
    errorSave: string;
    errorDelete: string;
    successCreate: string;
    successUpdate: string;
    loadError: string;
    wishesTitle: string;
    filterAria: string;
    filterAll: string;
    filterHadir: string;
    filterRagu: string;
    filterTitip: string;
    loadingWishes: string;
    emptyTitle: string;
    emptySubtitle: string;
    justNow: string;
    guestCountBadge: string;
    editAria: string;
    deleteAria: string;
  };
  gift: {
    eyebrow: string;
    title: string;
    subtitle: string;
    methodAria: string;
    tabTransfer: string;
    tabBarcode: string;
    accountHolderPrefix: string;
    copyBtn: string;
    copiedBtn: string;
    viewBarcode: string;
    qrisPrefix: string;
    qrisHint: string;
    downloadBtn: string;
    copyShortBtn: string;
    copiedShortBtn: string;
  };
  music: {
    title: string;
    loopHint: string;
    closeAria: string;
    pause: string;
    play: string;
    unmuteAria: string;
    muteAria: string;
    volumeAria: string;
    changeFile: string;
    openSettingsAria: string;
    toggleAriaPlay: string;
    toggleAriaPause: string;
  };
  footer: {
    thankYou: string;
    message: string;
    family1: string;
    family2: string;
    backToTop: string;
    summaryLine: string;
    exclusiveNote: string;
    hostAccess: string;
  };
  hostModal: {
    title: string;
    closeAria: string;
    desc: string;
    pinLabel: string;
    pinPlaceholder: string;
    submitBtn: string;
    googleBtn: string;
    googleLoading: string;
    errorPin: string;
    errorNotAdmin: string;
    errorGoogleFail: string;
  };
  shareModal: {
    eyebrow: string;
    title: string;
    closeAria: string;
    previewWarnTitle: string;
    previewWarnDesc: string;
    baseUrlLabel: string;
    recipientLabel: string;
    recipientPlaceholder: string;
    languageLabel: string;
    personalLinkLabel: string;
    copyLink: string;
    copied: string;
    previewLabel: string;
    resetTemplate: string;
    sendWa: string;
    copyMessage: string;
    copiedMessage: string;
  };
}
