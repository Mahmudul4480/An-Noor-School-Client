/**
 * All public-website copy lives here. Update this file to change names,
 * pages, notices, and fees. Portal / ERP code does not read it.
 *
 * Search for "TODO" before a new session goes live.
 */

/** Flip to true only after the school confirms these figures for publication. */
export const showFees = false;

export const site = {
  name: 'An-Noor International School',
  nameBn: 'আন-নূর ইন্টারন্যাশনাল স্কুল',
  tagline: 'Committed to building a moral foundation',
  taglineBn: 'নৈতিক ভিত্তি গড়ে তুলতে প্রতিশ্রুতিবদ্ধ',
  established: 2023,
  sessionLabel: 'Admission Opens For 2027',
  sessionShort: '2027',
  email: 'info@annoorinternationalschool.com',
  /** Office line. Shown on tel: links and the WhatsApp inquiry button. */
  phone: '+880 1841-587780',
  /** E.164 for tel: links. */
  phoneTel: '+8801841587780',
  principalPhone: '+880 1841-587787',
  principalPhoneTel: '+8801841587787',
  /** Digits only, country code, no plus. Office WhatsApp. */
  whatsapp: '8801841587780',
  address: {
    line: 'Near Goni Bakery, Rahamotgonj, Chattogram',
    locality: 'Chattogram',
    country: 'Bangladesh',
    confirmed: true,
    mapUrl: 'https://maps.app.goo.gl/E6yo8dVKLoGrA6L16',
    /** Same pin as mapUrl, in a form a page can embed. */
    mapEmbed: 'https://www.google.com/maps?q=22.3485787,91.8356579&z=16&output=embed',
  },
  facebook: 'https://facebook.com/An.Noor.International.School',
  /** The school's YouTube channel (handle confirmed on youtube.com, 1 Dec 2026). */
  youtube: 'https://www.youtube.com/@ANIS...An-Noor',
  /** Printable admission form. Families download it, fill it by hand, and bring it to the office. */
  admissionFormPdf: '/site/admission-form.pdf',
  /**
   * TODO: set a preferred canonical origin (https://example.com, no trailing slash)
   * if it should differ from the address visitors are actually using.
   */
  canonicalOrigin: '',
  ogImage: '/site/og.webp',
  logo: '/site/logo.webp',
  /**
   * Painted on the school's own building sign.
   */
  curriculumLine: 'National Curriculum (English Version)',
  curriculumBlend: 'Blended with Islamic, moral and ethical values',
  bismillah: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
  /** Same words without harakat, for the large calligraphic line in the home hero. */
  bismillahPlain: 'بسم الله الرحمن الرحيم',
  verse: {
    arabic: 'رَبِّ زِدْنِي عِلْمًا',
    translation: 'My Lord, increase me in knowledge.',
    source: "Qur'an 20:114",
  },
  principal: {
    name: 'Fatema Sultana Moona',
    title: 'Principal',
    photo: '/site/principal.webp',
    photoWidth: 900,
    photoHeight: 1176,
  },
  managingPartner: {
    name: 'Md. Kamruzzaman',
    title: 'Managing Partner',
    photo: '/site/managing-partner.webp',
    photoWidth: 900,
    photoHeight: 1200,
  },
};

export const nav = [
  { href: '/', label: 'Home', bn: 'হোম' },
  { href: '/about', label: 'About', bn: 'পরিচিতি' },
  { href: '/academics', label: 'Academics', bn: 'শিক্ষাক্রম' },
  { href: '/admission', label: 'Admission', bn: 'ভর্তি' },
  { href: '/facilities', label: 'Facilities', bn: 'সুবিধা' },
  { href: '/teachers', label: 'Teachers', bn: 'শিক্ষক' },
  { href: '/notices', label: 'Notices', bn: 'নোটিশ' },
  { href: '/gallery', label: 'Gallery', bn: 'গ্যালারি' },
  { href: '/contact', label: 'Contact', bn: 'যোগাযোগ' },
] as const;

export const seo = {
  home: {
    path: '/',
    title: 'An-Noor International School · Chattogram',
    description:
      'An-Noor International School in Chattogram offers English and Arabic based education, Islamic values, and modern academics from Play to Class 7, with a Hifz department. Admission Opens For 2027.',
  },
  about: {
    path: '/about',
    title: 'About · An-Noor International School',
    description:
      'An-Noor International School, established in 2023 in Chattogram. Principal Fatema Sultana Moona. English and Arabic based learning with Islamic values.',
  },
  academics: {
    path: '/academics',
    title: 'Academics · An-Noor International School',
    description:
      'Play, Nursery, KG, and Class 1 to 7. Islamic studies, Hifz, Arabic, and English on a national curriculum (English version).',
  },
  admission: {
    path: '/admission',
    title: 'Admission Opens For 2027 · An-Noor International School',
    description:
      'Admission Opens For 2027 at An-Noor International School, Chattogram. Download the admission form for Play through Class 7.',
  },
  facilities: {
    path: '/facilities',
    title: 'Facilities · An-Noor International School',
    description:
      'Classrooms, the early years room, the multipurpose hall, and the seminar hall at An-Noor International School in Rahamotgonj, Chattogram.',
  },
  teachers: {
    path: '/teachers',
    title: 'Teachers · An-Noor International School',
    description:
      'Leadership and teachers of An-Noor International School. Principal Fatema Sultana Moona.',
  },
  notices: {
    path: '/notices',
    title: 'Notices & events · An-Noor International School',
    description:
      'School notices, events, and the academic calendar for An-Noor International School. Admission Opens For 2027.',
  },
  gallery: {
    path: '/gallery',
    title: 'Gallery · An-Noor International School',
    description:
      'Photographs from An-Noor International School — salah and Hifz, classroom life, the play zone, tiffin time, tree planting, science fair and prize giving, sports, and more.',
  },
  contact: {
    path: '/contact',
    title: 'Contact · An-Noor International School',
    description:
      'Contact An-Noor International School in Chattogram. Office +880 1841-587780. Email info@annoorinternationalschool.com. Near Goni Bakery, Rahamotgonj.',
  },
} as const;

export type Stat = {
  id: string;
  label: string;
  bn: string;
  value: number | null;
  /** TODO text shown when value is null. */
  pending: string;
};

export const stats: Stat[] = [
  { id: 'estd', label: 'Established', bn: 'প্রতিষ্ঠা', value: 2023, pending: '' },
  { id: 'classes', label: 'Classes, Play to 7', bn: 'শ্রেণি', value: 10, pending: '' },
  { id: 'sections', label: 'Named early-years sections', bn: 'শাখা', value: 6, pending: '' },
  {
    id: 'learners',
    label: 'Learners enrolled',
    bn: 'শিক্ষার্থী',
    // TODO: replace with the confirmed enrolment figure. Do not invent a student count.
    value: null,
    pending: 'To be published',
  },
];

export type Program = {
  id: string;
  title: string;
  titleAr: string;
  titleBn: string;
  text: string;
};

export const programs: Program[] = [
  {
    id: 'english',
    title: 'English',
    titleAr: 'الإنجليزية',
    titleBn: 'ইংরেজি',
    text: 'English is both a subject and the language of the national curriculum here: reading, writing, and clear speech.',
  },
  {
    id: 'bangla',
    title: 'Bangla',
    titleAr: 'البنغالية',
    titleBn: 'বাংলা',
    text: 'Bangla, the mother tongue, read and written with care — so children speak, read, and write their own language well.',
  },
  {
    id: 'hifz',
    title: 'Hifz',
    titleAr: 'حفظ',
    titleBn: 'হিফজ',
    text: 'A Hifz department for children who are memorising the Qur’an, alongside their classes rather than apart from school.',
  },
  {
    id: 'arabic',
    title: 'Arabic',
    titleAr: 'العربية',
    titleBn: 'আরবি',
    text: 'Arabic, so recitation can grow into reading — at the pace each class can hold, from the early years upward.',
  },
];

export type DepartmentNews = {
  id: string;
  /** A programme id: 'english' | 'bangla' | 'hifz' | 'arabic' | 'islamic'. */
  department: string;
  date: string;
  title: string;
  body: string;
  photo?: { src: string; alt: string; width: number; height: number };
  /** Featured items also show on the home page. */
  featured?: boolean;
};

/**
 * TODO: add real department news supplied by the school.
 * Never invent a story, a name or a result.
 * The owner gave consent on 20 Nov 2026 to publish the school photographs of children on this site.
 */
export const departmentNews: DepartmentNews[] = [];

export const departmentsPage = {
  kicker: 'Department',
  intro: 'News, achievements and updates from this department are collected on this page.',
  updatesTitle: 'Department updates',
  updatesTitleBn: 'বিভাগের খবর',
  updatesEmpty: 'Updates from this department will appear here when the school publishes them. Nothing is listed until then.',
  othersTitle: 'Other departments',
  cardCta: 'Open department',
  featuredTitle: 'Featured news',
  featuredTitleBn: 'বিশেষ খবর',
  featuredEmpty: 'Featured news from the departments will appear here when the school publishes it — an achievement, a milestone, a story worth sharing.',
};

export type ClassBand = {
  id: string;
  name: string;
  stage: string;
  sections: string[];
  text: string;
  /** A real school photograph shown on the class card. Matched by us, not labelled by the school. */
  photo?: { src: string; srcSet: string; alt: string };
};

const classPhoto = (file: string, alt: string) => ({
  src: `/site/photos/${file}.webp`,
  srcSet: `/site/photos/sm/${file}.webp 640w, /site/photos/${file}.webp 960w`,
  alt,
});

export const classes: ClassBand[] = [
  {
    id: 'play',
    name: 'Play',
    stage: 'Early years',
    sections: ['Rawdah', 'Nabat'],
    text: 'The first step in. Children settle through play, routine, and the sounds of Arabic and English, with plenty of care around them.',
    photo: classPhoto('class-play', 'Young children sliding down a red slide in the play zone.'),
  },
  {
    id: 'nursery',
    name: 'Nursery',
    stage: 'Early years',
    sections: ['Alwan', 'Qamar'],
    text: 'Stories, colours, early letters and numbers, and short surahs — still a gentle day, with school habits beginning to hold.',
    photo: classPhoto('class-nursery', 'Small children smiling in a ball pool full of coloured balls.'),
  },
  {
    id: 'kg',
    name: 'KG',
    stage: 'Early years',
    sections: ['Marwa', 'Taqwa'],
    text: 'Readiness for Class 1: more confidence in speaking and early reading, and a full school-day rhythm.',
    photo: classPhoto('class-kg', 'Young children standing in a circle in a room decorated with a KG display.'),
  },
  {
    id: 'c1',
    name: 'Class 1',
    stage: 'Primary',
    sections: [],
    text: 'The primary years begin. The national curriculum in the English version, with Islamic studies, Arabic, and Hifz beside it.',
    photo: classPhoto('class-1', 'Boys working at a yellow desk while a teacher in a hijab leans in to help.'),
  },
  {
    id: 'c2',
    name: 'Class 2',
    stage: 'Primary',
    sections: [],
    text: 'Reading and number work deepen, and the habits of a primary classroom take root.',
    photo: classPhoto('class-2', 'Girls in white hijabs doing an activity at yellow desks, with a teacher beside them.'),
  },
  {
    id: 'c3',
    name: 'Class 3',
    stage: 'Primary',
    sections: [],
    text: 'A fuller primary day — subjects widen, and children are expected to work with more independence.',
    photo: classPhoto('class-3', 'Children seated around round tables in a bright classroom, facing a screen.'),
  },
  {
    id: 'c4',
    name: 'Class 4',
    stage: 'Primary',
    sections: [],
    text: 'Stronger writing, clearer reasoning, and steady Qur’an and Arabic practice through the week.',
    photo: classPhoto('class-4', 'Girls in hijab seated at desks watching a lesson on a projector screen.'),
  },
  {
    id: 'c5',
    name: 'Class 5',
    stage: 'Primary',
    sections: [],
    text: 'The upper primary year before Class 6, with more demand in both the curriculum and character.',
    photo: classPhoto('class-5', 'Boys at a row of desks in a classroom, some in white caps.'),
  },
  {
    id: 'c6',
    name: 'Class 6',
    stage: 'Primary',
    sections: [],
    text: 'The same blend continues — national curriculum, English version, with Islamic studies, Arabic, and Hifz.',
    photo: classPhoto('class-6', 'Girls in hijab seated in a classroom, facing a screen and their teacher.'),
  },
  {
    // TODO: confirm the Class 7 description with the school.
    id: 'c7',
    name: 'Class 7',
    stage: 'Primary',
    sections: [],
    text: 'The senior class of the school. The same blend — national curriculum, English version, with Islamic studies, Arabic, and Hifz.',
    photo: classPhoto('class-7', 'Older boys standing together holding their papers in front of a whiteboard.'),
  },
];

export const values = [
  { ar: 'إيمان', en: 'Iman', bn: 'ঈমান' },
  { ar: 'أدب', en: 'Adab', bn: 'আদব' },
  { ar: 'علم', en: 'Ilm', bn: 'ইলম' },
  { ar: 'أمانة', en: 'Amanah', bn: 'আমানত' },
  { ar: 'إخلاص', en: 'Ikhlas', bn: 'ইখলাস' },
  { ar: 'صبر', en: 'Sabr', bn: 'সবর' },
  { ar: 'شكر', en: 'Shukr', bn: 'শুকর' },
  { ar: 'تقوى', en: 'Taqwa', bn: 'তাকওয়া' },
  { ar: 'صدق', en: 'Sidq', bn: 'সিদক' },
  { ar: 'خدمة', en: 'Khidmah', bn: 'খেদমত' },
];

export type Photo = {
  id: string;
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
  category: 'campus' | 'people' | 'celebration';
};

/**
 * The owner gave consent on 20 Nov 2026 to publish these photographs of children.
 */
export const photos = {
  hero: {
    src: '/site/hero.webp',
    alt: 'The cream-coloured building of An-Noor International School, with palm leaves in the foreground and the school name on a blue sign.',
    width: 1920,
    height: 1072,
  },
  building: {
    src: '/site/building.webp',
    alt: 'Street view of An-Noor International School behind a patterned boundary wall.',
    width: 1600,
    height: 893,
  },
  office: {
    id: 'office',
    src: '/site/gallery-office.webp',
    alt: 'Principal Fatema Sultana Moona with colleagues in the school office, holding a crest, in front of a blue mural of stars and a crescent.',
    caption: 'The Principal with colleagues in the school office.',
    width: 1280,
    height: 960,
    category: 'people' as const,
  },
  celebration: {
    id: 'celebration',
    src: '/site/gallery-celebration.webp',
    alt: 'A large group of women teachers seated and standing with gift boxes, in a room decorated with paper fans and a graduation cap.',
    caption: 'A teachers’ celebration at school.',
    width: 1500,
    height: 1125,
    category: 'celebration' as const,
  },
  gathering: {
    id: 'gathering',
    src: '/site/gallery-gathering.webp',
    alt: 'Women and two children seated together on a green campus lawn in front of a tall hedge.',
    caption: 'A gathering on the campus green.',
    width: 1400,
    height: 788,
    category: 'people' as const,
  },
  sports: {
    id: 'sports',
    src: '/site/gallery-sports.webp',
    alt: 'Staff and guests posed outdoors in front of an An-Noor International School annual sports banner.',
    caption: 'Annual sports day.',
    width: 1600,
    height: 1067,
    category: 'celebration' as const,
  },
  pitha: {
    id: 'pitha',
    src: '/site/gallery-pitha.webp',
    alt: 'Teachers seated in a bright classroom beneath paper fans and a colourful Pitha Utshob display.',
    caption: 'Pitha Utshob in a school room.',
    width: 1500,
    height: 1125,
    category: 'celebration' as const,
  },
};

export type HeroSlide = {
  id: string;
  src: string;
  srcSet?: string;
  alt: string;
  width: number;
  height: number;
  objectPosition: string;
  /** Short name for the slide controls. */
  label: string;
};

/** First slide is the clean full-facade building shot. The others load after the page. */
export const heroSlides: HeroSlide[] = [
  {
    id: 'building',
    src: photos.hero.src,
    srcSet: '/site/hero-800.webp 960w, /site/hero.webp 1920w',
    alt: photos.hero.alt,
    width: photos.hero.width,
    height: photos.hero.height,
    objectPosition: 'center center',
    label: 'School building',
  },
  {
    id: 'hifz',
    src: '/site/photos/hero-real-hifz.webp',
    srcSet: '/site/photos/sm/hero-real-hifz.webp 960w, /site/photos/hero-real-hifz.webp 1920w',
    alt: 'Boys in white caps read the Qur’an on wooden stands, seated on a blue carpet with their teacher.',
    width: 1920,
    height: 1080,
    objectPosition: 'center 50%',
    label: 'Hifz',
  },
  {
    id: 'classroom',
    src: '/site/photos/hero-real-classroom.webp',
    srcSet: '/site/photos/sm/hero-real-classroom.webp 960w, /site/photos/hero-real-classroom.webp 1920w',
    alt: 'Children in uniform raise their hands in a bright classroom with drawings on the walls.',
    width: 1920,
    height: 1080,
    objectPosition: 'center 40%',
    label: 'Classroom',
  },
  {
    id: 'play',
    src: '/site/photos/hero-real-play-zone.webp',
    srcSet: '/site/photos/sm/hero-real-play-zone.webp 960w, /site/photos/hero-real-play-zone.webp 1920w',
    alt: 'Children play on see-saws and rockers in the indoor play zone, under a sign that reads Play, Learn, Grow Together.',
    width: 1920,
    height: 1080,
    objectPosition: 'center top',
    label: 'Play zone',
  },
  {
    id: 'assembly',
    src: '/site/photos/hero-real-assembly.webp',
    srcSet: '/site/photos/sm/hero-real-assembly.webp 960w, /site/photos/hero-real-assembly.webp 1920w',
    alt: 'Rows of children in uniform stretch their arms in the school hall, led by a teacher in a white cap.',
    width: 1920,
    height: 1080,
    objectPosition: 'center 55%',
    label: 'Assembly',
  },
];

const realMoment = (id: string, file: string, alt: string, caption: string): Photo => ({
  id,
  src: `/site/photos/${file}.webp`,
  alt,
  caption,
  width: 1200,
  height: 900,
  category: 'people',
});

/** Small photo grid beside the 'path' steps on the home page. */
export const pathMoments: Photo[] = [
  realMoment('m-hifz', 'real-hifz-01', 'Boys in white caps read the Qur’an on wooden stands, seated on a blue carpet with their teacher.', 'Hifz class'),
  realMoment('m-sadaqah', 'real-sadaqah-01', 'Boys hold up coins and notes around a table with a box labelled Sadaqah Box.', 'Giving sadaqah'),
  realMoment('m-play', 'real-play-01', 'Children on see-saws and rockers under a sign reading Play, Learn, Grow Together.', 'Play zone'),
  realMoment('m-class', 'real-class-02', 'Children at red desks hold up their drawings, with a teacher standing among them.', 'Showing their drawings'),
];

/** Home 'Life already happening here' carousel: children's own school day only, no staff-only photos. */
export const moments: Photo[] = [
  realMoment('l-play', 'real-play-02', 'Boys laughing in a ball pool full of coloured balls.', 'Ball pool in the play zone'),
  realMoment('l-hifz', 'real-hifz-02', 'Boys in white caps read at low wooden desks on a blue carpet, with a teacher among them.', 'Hifz class'),
  realMoment('l-class', 'real-class-06', 'Girls gathered around a table, working on an activity together.', 'Working together in class'),
  realMoment('l-tiffin', 'real-tiffin-01', 'Three boys smiling over their tiffin at a red table.', 'Tiffin time'),
  realMoment('l-exercise', 'real-assembly-05', 'Children raise their arms high in the hall, led by two teachers.', 'Morning exercise'),
  realMoment('l-balloons', 'real-class-13', 'Children play with balloons around a red table, with teachers beside them.', 'Balloon activity'),
  realMoment('l-friends', 'real-friends-03', 'Six boys smiling together beneath a wall reading Be Kind, Share, Care, Learn, Grow.', 'Friends'),
];

/** Staff gatherings, shown on the Teachers page. */
export const teacherMoments: Photo[] = [
  photos.office,
  photos.sports,
  photos.pitha,
  photos.celebration,
  photos.gathering,
];

export type PlaceholderKind = 'lesson' | 'hifz' | 'play' | 'arabic';

export type PhotoPlaceholder = {
  id: string;
  kind: 'placeholder';
  variant: PlaceholderKind;
  title: string;
  caption: string;
  /** Named photograph the school still needs to supply. */
  needed: string;
  category: 'needed';
};

/**
 * Not shown on the site. Classroom and Hifz photographs are published.
 * The owner gave consent on 20 Nov 2026 for the photographs of children on this site.
 */
export const photoPlaceholders: PhotoPlaceholder[] = [
  {
    id: 'need-lesson',
    kind: 'placeholder',
    variant: 'lesson',
    title: 'A lesson in progress',
    caption: 'Photograph needed — children learning in a classroom.',
    // TODO: photograph of a lesson in progress, with students.
    needed: 'Classroom lesson with students',
    category: 'needed',
  },
  {
    id: 'need-hifz',
    kind: 'placeholder',
    variant: 'hifz',
    title: 'Hifz',
    caption: 'Photograph needed — the Hifz circle.',
    // TODO: photograph of the Hifz department.
    needed: 'Hifz department',
    category: 'needed',
  },
  {
    id: 'need-play',
    kind: 'placeholder',
    variant: 'play',
    title: 'Play',
    caption: 'Photograph needed — the early-years play area.',
    // TODO: photograph of the Play / early-years play zone.
    needed: 'Early-years play zone',
    category: 'needed',
  },
  {
    id: 'need-arabic',
    kind: 'placeholder',
    variant: 'arabic',
    title: 'Arabic',
    caption: 'Photograph needed — an Arabic lesson.',
    // TODO: photograph of an Arabic lesson.
    needed: 'Arabic lesson',
    category: 'needed',
  },
];

export const home = {
  kicker: 'Chattogram · Estd. 2023',
  lede: 'An English and Arabic school for children from Play to Class 7, where Islamic character and the national curriculum share the same day — including a Hifz department.',
  primaryCta: 'Admission',
  primaryCtaBn: 'ভর্তি',
  secondaryCta: 'The school',
  programsKicker: 'What the day holds',
  programsKickerBn: 'পাঠ',
  programsTitle: 'Our departments, one school day',
  programsText:
    'English, Bangla, Hifz, and Arabic are not extras pasted on at the end. They are how An-Noor describes its education, next to the national curriculum in the English version.',
  pathKicker: 'A child’s path',
  pathKickerBn: 'পথ',
  pathTitle: 'From the first classroom to Class 7',
  pathText:
    'Three early-years classes, each with two named sections, then Class 1 through Class 7. The names below are the school’s own.',
  // TODO: publish a per-class subject list and age guide when the school provides them.
  pathFootnote: 'A subject list and age guide for each class will be added when the school provides them.',
  campusKicker: 'Facilities',
  campusTitle: 'Rooms at the school',
  campusText:
    'Classrooms, the early years room, the multipurpose hall, the seminar hall, the Hifz program, and the play zone.',
  campusCta: 'All facilities',
  pathGalleryTitle: 'School life in pictures',
  pathGalleryTitleBn: 'ছবিতে স্কুল',
  pathGalleryCta: 'Open the gallery',
  valuesKicker: 'What we hold',
  valuesTitle: 'The character the crest is for',
  momentsKicker: 'Moments',
  momentsKickerBn: 'মুহূর্ত',
  momentsTitle: 'Life already happening here',
  principalKicker: 'From the Principal’s office',
  principalTitle: 'Fatema Sultana Moona',
  // TODO: replace with Fatema Sultana Moona's own message. Do not present drafted sentences as her quotation.
  principalNote:
    'A message in the Principal’s own words will be published here. The portrait is hers; the sentences should be too.',
  admissionKicker: 'Admission Opens For 2027',
  admissionTitle: 'Admission Opens For 2027',
  admissionText:
    'Families may apply for Play through Class 7. Download the admission form, fill it in by hand, and bring it to the school office.',
};

/**
 * TODO: replace with the school's real daily timetable. These rows are placeholders, not a published schedule.
 */
export const dayAtSchool = {
  kicker: 'A day at An-Noor',
  kickerBn: 'একদিন আন-নূরে',
  title: 'How a school day might feel',
  note: 'The office has not confirmed the timetable. Nothing below is a bell time.',
  steps: [
    { label: 'Arrival', text: 'To be confirmed: how children are welcomed in.' },
    { label: 'Learning', text: 'To be confirmed: lessons, Arabic, and Islamic studies.' },
    { label: 'Salah & rest', text: 'To be confirmed: prayer, snack, and a break.' },
    { label: 'Home time', text: 'To be confirmed: how the day closes.' },
  ],
};

export const about = {
  kicker: 'The school',
  title: 'A young school with an old intention',
  titleBn: 'নৈতিক ভিত্তির স্কুল',
  lede: 'An-Noor International School was established in 2023 in Chattogram. The crest says the aim in one line: committed to building a moral foundation.',
  storyTitle: 'What we can say today',
  story: [
    'The school teaches in an English and Arabic frame, with Islamic values and modern academics together, and a Hifz department as part of the house — not a separate address.',
    'Across the building itself the school writes its curriculum in plain words: National Curriculum (English Version), blended with Islamic, moral and ethical values.',
  ],
  // TODO: replace with the school's own history, written by the people who founded it.
  historyTitle: 'History',
  historyNote:
    'The story of how An-Noor began — the first rooms, the first children, the reasons the founders gave — will be written here by the school. Established 2023 is what we can date with confidence.',
  // TODO: replace with the school's confirmed mission statement.
  missionTitle: 'Mission',
  missionNote: 'The school’s own mission statement will be placed here once it is confirmed.',
  // TODO: replace with the school's confirmed vision statement.
  visionTitle: 'Vision',
  visionNote: 'The school’s own vision statement will be placed here once it is confirmed.',
  leadershipTitle: 'Leadership',
  leadershipText: 'Two names the school has asked us to carry. Biographies will lengthen when they are written by the people themselves.',
  // TODO: add Md. Kamruzzaman's short biography when the school provides it.
  partnerNote: 'A short biography will be added when the school provides it.',
  boardTitle: 'Board of Directors',
  boardTitleBn: 'পরিচালনা পর্ষদ',
  // TODO: add each director's name, role, and photograph when the school provides them. Do not guess names.
  boardText:
    'The members of the Board of Directors, with their names and roles, will be listed here when the school provides them.',
};

export type JourneyMilestone = {
  no: string;
  year: string;
  title: string;
  text: string;
  /** True until the school replaces this card with its own account. */
  placeholder: boolean;
};

/**
 * Our Journey cards. A quiet vertical list. Copy below is not a finished history.
 *
 * TODO: owner — replace every card marked placeholder with the real year and story.
 * Keep `no` as 01, 02, 03… so the stack stays numbered. Add or remove cards freely.
 */
export const journey = {
  kicker: 'Our Journey',
  kickerBn: 'আমাদের পথচলা',
  title: 'Our Journey',
  lede: 'A place for the school’s own milestones. Cards marked “to be written” are waiting for dates and stories from the people who were there.',
  milestones: [
    {
      no: '01',
      year: '2023',
      title: 'The school is established',
      text: 'An-Noor International School opens in Chattogram, with the crest’s promise: committed to building a moral foundation.',
      placeholder: false,
    },
    {
      no: '02',
      year: '—',
      title: 'The first classrooms',
      // TODO: owner — year, and what the first term actually looked like.
      text: 'To be written by the school: the first rooms, the first children, and the first teachers.',
      placeholder: true,
    },
    {
      no: '03',
      year: '—',
      title: 'Hifz finds its place',
      // TODO: owner — when the Hifz department began, and how it sits beside the classes.
      text: 'To be written by the school: when memorisation joined the school day.',
      placeholder: true,
    },
    {
      no: '04',
      year: '—',
      title: 'A day the school remembers',
      // TODO: owner — a real gathering (sports day, Pitha Utshob, or another) with its date.
      text: 'To be written by the school: one celebration or first, with the date it happened.',
      placeholder: true,
    },
    {
      no: '05',
      year: '2027',
      title: 'Admission Opens For 2027',
      text: 'Families can apply now for Play through Class 7. The next chapter is the one they will write with the school.',
      placeholder: false,
    },
  ] as JourneyMilestone[],
};

export const academics = {
  kicker: 'Academics',
  title: 'Play to Class 7, in English and Arabic',
  titleBn: 'প্লে থেকে সপ্তম শ্রেণি',
  lede: 'Play, Nursery, KG, and Class 1 to 7. Six named sections in the early years. English, Bangla, Hifz, Arabic, and Islamic studies running with the national curriculum.',
  bannerTitle: 'As the school writes it on the building',
  classesTitle: 'Classes and sections',
  classesText: 'Play, Nursery, and KG each have two sections. Class 1 to Class 7 are listed as single classes.',
  // TODO: add the weekly subject grid and any Hifz timetable the school wants families to see.
  syllabusNote: 'A weekly subject grid, and the shape of the Hifz timetable, will be published when the school provides them.',
};

export const admission = {
  kicker: 'Admission',
  title: 'Admission Opens For 2027',
  titleBn: 'ভর্তি চলছে',
  lede: 'Apply for a place from Play through Class 7. Download the admission form, fill it in, and bring it to the office with the papers listed below.',
  // TODO: replace these steps with the office's exact admission procedure.
  stepsTitle: 'How to begin',
  stepsNote: 'An outline so families know where to start. The office’s exact procedure replaces this when they confirm it.',
  steps: [
    { title: 'Download', text: 'Download the admission form (PDF) from this page and print it, or collect a copy from the office.' },
    { title: 'Visit', text: 'See the building and meet the office. Bring the child if you can.' },
    { title: 'Form', text: 'Complete the admission form by hand with the child’s and guardian’s details, and sign it.' },
    { title: 'Papers', text: 'Bring the documents the office asks for. The list below is a draft, not a final demand.' },
    { title: 'Confirmation', text: 'The school confirms whether a place is offered, and what happens next.' },
  ],
  // TODO: replace with the office's official document checklist.
  documentsTitle: 'Documents to prepare',
  documentsNote:
    'A draft so families can start gathering papers. The office will confirm the final list. Do not treat a missing paper here as a reason you cannot apply.',
  documents: [
    'Child’s birth certificate',
    'Recent passport-size photographs of the child',
    'Guardian’s national identity card',
    'Previous school’s report or transfer paper, if the child has already been to school',
  ],
  feesTitle: 'Fees',
  feesHidden:
    'The fee schedule will be published on this page after the school confirms the figures. Until then, ask the office by phone or email.',
  feesVisibleNote: 'Figures published at the school’s confirmation. Ask the office before you pay anyone.',
  formTitle: 'Admission form',
  formText: 'There is no online form. Download the admission form (PDF), print it, fill it in by hand, and bring it to the school office with the documents listed on this page.',
  formCta: 'Download Admission Form (PDF)',
  formMeta: 'PDF · A4 · 2 pages',
};

export type FeeRow = {
  item: string;
  amount: number;
  applies: string;
};

export const fees: FeeRow[] = [
  { item: 'Admission form', amount: 300, applies: 'Once, when the form is collected' },
  { item: 'Admission fee', amount: 10_000, applies: 'All classes' },
  { item: 'Monthly tuition', amount: 4_500, applies: 'Play to Class 5' },
  { item: 'Monthly tuition', amount: 5_000, applies: 'Class 6' },
  { item: 'Digital fee', amount: 1_000, applies: 'As charged by the office' },
  { item: 'Extra-curricular', amount: 1_000, applies: 'As charged by the office' },
  { item: 'Photocopy', amount: 1_000, applies: 'As charged by the office' },
];

export type FacilityPhoto = {
  src: string;
  /** Smaller candidate for the card. The full file stays available. */
  srcSet?: string;
  alt: string;
  width: number;
  height: number;
  /** CSS object-position so faces stay in the frame. */
  objectPosition?: string;
};

export type FacilitySpot = {
  id: string;
  title: string;
  text: string;
  photo?: FacilityPhoto;
};

const facilitySrc = (file: string, small = 800) => ({
  src: `/site/photos/${file}.webp`,
  srcSet: `/site/photos/sm/${file}.webp ${small}w, /site/photos/${file}.webp ${file.startsWith('hero-') ? 1920 : 1200}w`,
});

export const facilities = {
  kicker: 'Facilities',
  title: 'A campus you can already see',
  titleBn: 'ক্যাম্পাস',
  lede: 'Photographs of the classrooms, the early years room, the multipurpose hall, the seminar hall, the Hifz program, and the play zone. CCTV and the library are named here; a picture is shown only where we have one.',
  spots: [
    {
      id: 'building',
      title: 'The building',
      text: 'A cream-coloured school building in Rahamotgonj, Chattogram, with the name and the curriculum line across the front.',
      photo: {
        src: photos.building.src,
        alt: photos.building.alt,
        width: photos.building.width,
        height: photos.building.height,
        objectPosition: 'center center',
      },
    },
    {
      id: 'classrooms',
      title: 'Classrooms',
      text: 'Classrooms with desks for lessons.',
      photo: {
        ...facilitySrc('facilities-real-classroom'),
        alt: 'Children seated at yellow desks in a classroom with a whiteboard, wall displays, and ceiling fans.',
        width: 1200,
        height: 800,
        objectPosition: 'center 45%',
      },
    },
    {
      id: 'early-years',
      title: 'Early years',
      text: 'The early years room.',
      photo: {
        ...facilitySrc('facilities-real-early-years'),
        alt: 'Young children at small red and yellow chairs in a colourful early years room, with a teacher nearby.',
        width: 1200,
        height: 800,
        objectPosition: 'center 45%',
      },
    },
    {
      id: 'hall',
      title: 'Multipurpose hall',
      text: 'The multipurpose hall.',
      photo: {
        ...facilitySrc('facilities-real-hall'),
        alt: 'Children in uniform gathered in the wide multipurpose hall with teachers standing among them.',
        width: 1200,
        height: 800,
        objectPosition: 'center 45%',
      },
    },
    {
      id: 'hifz',
      title: 'Hifz program',
      text: 'A Hifz program, alongside the classes.',
      photo: {
        ...facilitySrc('facilities-real-hifz'),
        alt: 'Boys in white caps read the Qur’an on low wooden desks, seated on a blue carpet with their teacher.',
        width: 1200,
        height: 800,
        objectPosition: 'center 45%',
      },
    },
    {
      id: 'play',
      title: 'Safe Play Zone',
      text: 'A play area at the school, with see-saws, rockers, slides, and a ball pool.',
      photo: {
        ...facilitySrc('facilities-real-play-zone'),
        alt: 'Children on see-saws and rockers on green flooring in the indoor play zone.',
        width: 1200,
        height: 800,
        objectPosition: 'center 45%',
      },
    },
    {
      id: 'seminar',
      title: 'Seminar hall',
      text: 'Used for seminars and teacher training.',
      photo: {
        ...facilitySrc('facilities-seminar-hall'),
        alt: 'A man speaking from a podium to women seated at red desks, in a room with a screen and wall displays.',
        width: 1200,
        height: 800,
        objectPosition: 'center 28%',
      },
    },
  ] as FacilitySpot[],
  namedTitle: 'Also on campus',
  namedText: 'Named here without a photograph.',
  named: [
    { id: 'cctv', title: 'CCTV', text: 'CCTV on campus.' },
    { id: 'library', title: 'Library', text: 'A school library.' },
  ] as FacilitySpot[],
};

/**
 * Faculty and staff cards on the public Teachers page, under the Principal.
 * Names and designations are exactly as printed on the school's staff directory sheets.
 * No blood group and no ID numbers are published. Non-teaching staff are listed with group 'staff'.
 *
 * To add a teacher:
 * 1. Export a 4:5 portrait as WebP, 400×500 px, cropped inside any frame (no border).
 * 2. Save it at public/site/teachers/<slug>.webp
 * 3. Append an entry. `photo` is the public URL of that file.
 *
 *    { name: 'Full Name', subject: 'Class Teacher', group: 'teachers', photo: '/site/teachers/full-name.webp' }
 *
 * `group` drives the filter tabs: 'coordinators' | 'teachers' | 'arabic-hifz' | 'staff'.
 * `photo` is optional. Omit it to show initials in the portrait frame until the file exists.
 * An empty array shows the "Our teachers" heading and four "Coming soon" frames.
 * The Managing Partner is not part of this list; that portrait stays on About.
 */
export type TeacherGroup = 'coordinators' | 'teachers' | 'arabic-hifz' | 'staff';

export type Teacher = {
  name: string;
  /** Designation shown under the name, for example "Class Teacher" or "Hifz Teacher". */
  subject: string;
  group?: TeacherGroup;
  photo?: string;
};

export const teachers: Teacher[] = [
  { name: 'Afroza Khanam', subject: 'Senior Teacher (KG), Section Marwa', group: 'teachers', photo: '/site/teachers/afroza-khanam.webp' },
  { name: 'Tusnuva Kamal Tofa', subject: 'Assistant Teacher', group: 'teachers', photo: '/site/teachers/tusnuva-kamal-tofa.webp' },
  { name: 'Rubi Akter', subject: 'Assistant Coordinator', group: 'coordinators', photo: '/site/teachers/rubi-akter.webp' },
  { name: 'Tahera Sultana', subject: 'Assistant Teacher', group: 'teachers', photo: '/site/teachers/tahera-sultana.webp' },
  { name: 'Jolekha Tul Ferdous', subject: 'Assistant Coordinator (Play)', group: 'coordinators', photo: '/site/teachers/jolekha-tul-ferdous.webp' },
  { name: 'Syeda Sumaia Mohiuddin', subject: 'Assistant Teacher', group: 'teachers', photo: '/site/teachers/syeda-sumaia-mohiuddin.webp' },
  { name: 'Fatema Fariha', subject: 'Class Teacher', group: 'teachers', photo: '/site/teachers/fatema-fariha.webp' },
  { name: 'Nure Jannat', subject: 'Assistant Teacher (Arabic)', group: 'arabic-hifz', photo: '/site/teachers/nure-jannat.webp' },
  { name: 'Swapnil Banik', subject: 'Art Teacher', group: 'teachers', photo: '/site/teachers/swapnil-banik.webp' },
  { name: 'Jenifa Haque Chowdhury', subject: 'Teacher', group: 'teachers', photo: '/site/teachers/jenifa-haque-chowdhury.webp' },
  { name: 'Nafisa Nawal Khan', subject: 'Teacher', group: 'teachers', photo: '/site/teachers/nafisa-nawal-khan.webp' },
  { name: 'Suraiatull Jannat Tapsin', subject: 'Arabic Assistant Teacher', group: 'arabic-hifz', photo: '/site/teachers/suraiatull-jannat-tapsin.webp' },
  { name: 'Fahmida Akter', subject: 'Arabic Coordinator', group: 'coordinators', photo: '/site/teachers/fahmida-akter.webp' },
  { name: 'Sumaiya Irfat Anika', subject: 'Assistant Coordinator (Class 1–6)', group: 'coordinators', photo: '/site/teachers/sumaiya-irfat-anika.webp' },
  { name: 'Raisa Hoque Bushra', subject: 'Teacher', group: 'teachers', photo: '/site/teachers/raisa-hoque-bushra.webp' },
  { name: 'Md. Eyasin Mridha Sazzad', subject: 'Manager', group: 'staff', photo: '/site/teachers/md-eyasin-mridha-sazzad.webp' },
  { name: 'Ruhul Amin', subject: 'Hifz Teacher', group: 'arabic-hifz', photo: '/site/teachers/ruhul-amin.webp' },
  { name: 'Sanzida Naznin', subject: 'Class Teacher (Nursery), Section Qamar', group: 'teachers', photo: '/site/teachers/sanzida-naznin.webp' },
  { name: 'Nusrat Jahan Rimi', subject: 'Assistant Teacher', group: 'teachers', photo: '/site/teachers/nusrat-jahan-rimi.webp' },
  { name: 'Shamima Siddiqua', subject: 'Class Teacher (Class 4)', group: 'teachers', photo: '/site/teachers/shamima-siddiqua.webp' },
  { name: 'Israt Jahan Mili', subject: 'Class Teacher (Class 3)', group: 'teachers', photo: '/site/teachers/israt-jahan-mili.webp' },
  { name: 'Rupa Chowdhury', subject: 'Assistant Teacher (Play)', group: 'teachers', photo: '/site/teachers/rupa-chowdhury.webp' },
  { name: 'Shaila Akther Nowrin', subject: 'Arabic Teacher (Nursery & Play)', group: 'arabic-hifz', photo: '/site/teachers/shaila-akther-nowrin.webp' },
  { name: 'Jisrat Alam Mumu', subject: 'Class Teacher (Class 5)', group: 'teachers', photo: '/site/teachers/jisrat-alam-mumu.webp' },
  { name: 'Nujhat Tabassum', subject: 'Assistant Teacher (Nursery)', group: 'teachers', photo: '/site/teachers/nujhat-tabassum.webp' },
  { name: 'Shahida Afrin', subject: 'Class Teacher (Play), Section Nabaat', group: 'teachers', photo: '/site/teachers/shahida-afrin.webp' },
  { name: 'Abhishek Sharma', subject: 'PT & Karate Teacher', group: 'teachers', photo: '/site/teachers/abhishek-sharma.webp' },
  { name: 'Mahmudul Hassan', subject: 'Arabic Teacher', group: 'arabic-hifz', photo: '/site/teachers/mahmudul-hassan.webp' },
  { name: 'Abrar Mohamed', subject: 'Arabic Teacher', group: 'arabic-hifz', photo: '/site/teachers/abrar-mohamed.webp' },
  { name: 'Sabnam Mostary', subject: 'Hafaza', group: 'arabic-hifz', photo: '/site/teachers/sabnam-mostary.webp' },
  { name: 'Tanzila Islam', subject: 'KG Class Teacher (Marwa)', group: 'teachers', photo: '/site/teachers/tanzila-islam.webp' },
  { name: 'Rishad Hossen', subject: 'Peon', group: 'staff', photo: '/site/teachers/rishad-hossen.webp' },
  { name: 'Nasar Uddin Shipon', subject: 'Manager', group: 'staff', photo: '/site/teachers/nasar-uddin-shipon.webp' },
  { name: 'Nanditha Dev', subject: 'Assistant Teacher (KG – Taqwa Section)', group: 'teachers', photo: '/site/teachers/nanditha-dev.webp' },
  { name: 'Amir Hamza', subject: 'Hafez', group: 'arabic-hifz', photo: '/site/teachers/amir-hamza.webp' },
  { name: 'Abdullah', subject: 'Hafez', group: 'arabic-hifz', photo: '/site/teachers/abdullah.webp' },
  { name: 'Nasrin Akter', subject: 'Bangla Teacher', group: 'teachers', photo: '/site/teachers/nasrin-akter.webp' },
  { name: 'Shuvrana Jahan', subject: 'Class Teacher (Class 1)', group: 'teachers', photo: '/site/teachers/shuvrana-jahan.webp' },
  { name: 'Zannatul Ferdous', subject: 'Arabic Teacher', group: 'arabic-hifz', photo: '/site/teachers/zannatul-ferdous.webp' },
  { name: 'Prianka Deb', subject: 'Assistant Teacher', group: 'teachers', photo: '/site/teachers/prianka-deb.webp' },
  { name: 'Rashedul Hoque Rafi', subject: 'Hafez', group: 'arabic-hifz', photo: '/site/teachers/rashedul-hoque-rafi.webp' },
  { name: 'Md. Sajjadur Rahman', subject: 'Executive', group: 'staff', photo: '/site/teachers/md-sajjadur-rahman.webp' },
  { name: 'Jeba Tasnia', subject: 'Assistant Teacher (Play)', group: 'teachers', photo: '/site/teachers/jeba-tasnia.webp' },
  { name: 'Kamrun Nahar', subject: 'Class Teacher (Class 1)', group: 'teachers', photo: '/site/teachers/kamrun-nahar.webp' },
  { name: 'Jabunnassa Tawva', subject: 'Class Teacher (KG – Taqwa Section)', group: 'teachers', photo: '/site/teachers/jabunnassa-tawva.webp' },
  { name: 'Zannatul Nyeem', subject: 'Class Teacher (Nursery), Section Alwan', group: 'teachers', photo: '/site/teachers/zannatul-nyeem.webp' },
  { name: 'Md. Anamul Haque Numan', subject: 'Arabic Coordinator', group: 'coordinators', photo: '/site/teachers/md-anamul-haque-numan.webp' },
  { name: 'Farzana Akter Marufa', subject: 'Assistant Teacher (Arabic)', group: 'arabic-hifz', photo: '/site/teachers/farzana-akter-marufa.webp' },
  { name: 'Yasmin Akter Rimi', subject: 'Assistant Coordinator (Nursery & KG)', group: 'coordinators', photo: '/site/teachers/yasmin-akter-rimi.webp' },
];

export const teachersPage = {
  kicker: 'Teachers',
  title: 'The people children will know',
  titleBn: 'শিক্ষকমণ্ডলী',
  lede: 'The Principal, the coordinators, the teachers, and the staff children will meet each day. The photographs further down are real gatherings.',
  directoryTitle: 'Our teachers & staff',
  directoryNote:
    'Coordinators, class teachers, Arabic and Hifz teachers, and staff of An-Noor International School, with the designation each one holds.',
  filters: [
    { id: 'all', label: 'All' },
    { id: 'coordinators', label: 'Coordinators' },
    { id: 'teachers', label: 'Teachers' },
    { id: 'arabic-hifz', label: 'Arabic & Hifz' },
    { id: 'staff', label: 'Staff' },
  ] as { id: 'all' | TeacherGroup; label: string }[],
  comingSoon: 'Coming soon',
  comingSoonBn: 'শিগগিরই',
  galleryTitle: 'Together',
};

export type Notice = {
  id: string;
  title: string;
  date: string;
  body: string;
  href?: string;
};

export const noticesPage = {
  kicker: 'Notices & events',
  title: 'What families need to know',
  titleBn: 'নোটিশ ও ইভেন্ট',
  lede: 'Admission Opens For 2027 is the notice we can publish today. Further notices, events, and calendar dates wait on the school.',
  notices: [
    {
      id: 'admission-2026',
      title: 'Admission Opens For 2027',
      date: 'Current',
      body: 'Families may apply for Play through Class 7. Download the admission form from the Admission page, or write to the school email. The office confirms documents and, once approved for the website, fees.',
      href: '/admission',
    },
  ] as Notice[],
  // TODO: add real notices (exams, holidays, parent meetings) supplied by the school. Do not invent dates.
  eventsTitle: 'Events',
  eventsNote: 'Dated events will appear here when the school publishes them. Nothing is listed until then.',
  // TODO: replace this shell with the school's academic calendar — terms, exams, holidays.
  calendarTitle: 'Academic calendar',
  calendarNote: 'Coming soon. Term dates, exams, and holidays will be published here when the school provides them.',
  months: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
};

export type GalleryEvent =
  | 'salah'
  | 'play'
  | 'assembly'
  | 'tiffin'
  | 'tree'
  | 'vegetables'
  | 'science'
  | 'sports'
  | 'parents'
  | 'training'
  | 'classroom'
  | 'school';

export type GalleryPhoto = {
  id: string;
  src: string;
  srcSet?: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
  event: GalleryEvent;
};

const galleryFile = (
  id: string,
  file: string,
  width: number,
  height: number,
  event: GalleryEvent,
  alt: string,
  caption: string,
  small = 640,
): GalleryPhoto => ({
  id,
  src: `/site/photos/${file}.webp`,
  srcSet: `/site/photos/sm/${file}.webp ${small}w, /site/photos/${file}.webp ${width}w`,
  alt,
  caption,
  width,
  height,
  event,
});

export const galleryPage = {
  kicker: 'Gallery',
  title: 'The school, in its own pictures',
  titleBn: 'ছবি',
  lede: 'Photographs from the school: salah and Hifz, classroom life, the play zone, morning exercise, tiffin time, tree planting, the vegetables display, science fair and prize giving, sports, a parent-teacher meeting, and teacher training.',
  filters: [
    { id: 'all', label: 'All' },
    { id: 'salah', label: 'Salah & Hifz' },
    { id: 'classroom', label: 'Classroom life' },
    { id: 'play', label: 'Play zone' },
    { id: 'assembly', label: 'Assembly & exercise' },
    { id: 'tiffin', label: 'Tiffin time' },
    { id: 'school', label: 'School life' },
    { id: 'tree', label: 'Tree Planting' },
    { id: 'vegetables', label: 'Vegetables Display 2024' },
    { id: 'science', label: 'Science Fair & Prize Giving' },
    { id: 'sports', label: 'Sports' },
    { id: 'parents', label: 'Parent-Teacher Meeting' },
    { id: 'training', label: 'Teacher Training' },
  ] as { id: 'all' | GalleryEvent; label: string }[],
};

export const galleryPhotos: GalleryPhoto[] = [
  galleryFile('salah-01', 'real-salah-01', 1200, 900, 'salah', 'Boys in white caps bow in prayer on a blue carpet, led by a man on a prayer mat.', 'Salah together'),
  galleryFile('salah-02', 'real-salah-02', 900, 1200, 'salah', 'Children bow in rows on a blue carpet behind a man on a prayer mat, in a bright room.', 'Salah together', 480),
  galleryFile('salah-03', 'real-salah-03', 1200, 900, 'salah', 'Girls in white hijabs sit in a row on a blue carpet, facing the wall.', 'Girls seated together on the carpet'),
  galleryFile('wudu-01', 'real-wudu-01', 1200, 900, 'salah', 'A boy in a white cap washes his hands at a basin, with another boy beside him.', 'Wudu before salah'),
  galleryFile('hifz-01', 'real-hifz-01', 1200, 900, 'salah', 'Boys in white caps read the Qur’an on wooden stands, seated on a blue carpet with their teacher.', 'Hifz class'),
  galleryFile('hifz-02', 'real-hifz-02', 1200, 900, 'salah', 'Boys in white caps read at low wooden desks on a blue carpet, with a teacher among them.', 'Hifz class'),
  galleryFile('sadaqah-01', 'real-sadaqah-01', 1200, 900, 'school', 'Boys hold up coins and notes around a table with a box labelled Sadaqah Box.', 'Giving sadaqah'),
  galleryFile('sadaqah-02', 'real-sadaqah-02', 1200, 900, 'school', 'Boys reach in together to put money into a Sadaqah box on a yellow table.', 'Giving sadaqah'),
  galleryFile('play-01', 'real-play-01', 1200, 900, 'play', 'Children on see-saws and rockers under a sign reading Play, Learn, Grow Together.', 'Play zone'),
  galleryFile('play-02', 'real-play-02', 1200, 900, 'play', 'Boys laughing in a ball pool full of coloured balls.', 'Ball pool'),
  galleryFile('play-03', 'real-play-03', 1200, 900, 'play', 'Small children smiling in a ball pool, with a giraffe drawn on the wall.', 'Ball pool'),
  galleryFile('play-04', 'real-play-04', 1200, 900, 'play', 'Children coming down a red slide on green flooring.', 'Slide time'),
  galleryFile('play-05', 'real-play-05', 1200, 900, 'play', 'Children climbing and sitting on a red slide.', 'Slide time'),
  galleryFile('play-06', 'real-play-06', 1200, 900, 'play', 'Children on see-saws and rockers in the play zone, with a teacher nearby.', 'Play zone'),
  galleryFile('play-07', 'real-play-07', 1200, 900, 'play', 'Children playing on rockers in the colourful play zone.', 'Play zone'),
  galleryFile('class-real-01', 'real-class-01', 1200, 900, 'classroom', 'Children in uniform raise their hands in a bright classroom.', 'Hands up in class'),
  galleryFile('class-real-02', 'real-class-02', 1200, 900, 'classroom', 'Children at red desks hold up their drawings, with a teacher standing among them.', 'Showing their drawings'),
  galleryFile('class-real-03', 'real-class-03', 1200, 900, 'classroom', 'Girls in white hijabs doing an activity at yellow desks, with a teacher beside them.', 'Classroom life'),
  galleryFile('class-real-04', 'real-class-04', 1200, 900, 'classroom', 'Girls in white hijabs working at yellow desks in a wide classroom.', 'Classroom life'),
  galleryFile('class-real-05', 'real-class-05', 1200, 900, 'classroom', 'Girls in hijab seated in a classroom, facing a screen and their teacher.', 'Classroom life'),
  galleryFile('class-real-06', 'real-class-06', 1200, 900, 'classroom', 'Girls gathered around a table, working on an activity together.', 'Working together'),
  galleryFile('class-real-07', 'real-class-07', 1200, 900, 'classroom', 'Young children at red and yellow chairs in a colourful classroom.', 'Early years room'),
  galleryFile('class-real-08', 'real-class-08', 1200, 900, 'classroom', 'Children seated around round tables in a bright classroom, facing a screen.', 'Classroom life'),
  galleryFile('class-real-09', 'real-class-09', 1200, 900, 'classroom', 'Boys working at a yellow desk while a teacher in a hijab leans in to help.', 'Classroom life'),
  galleryFile('class-real-10', 'real-class-10', 1200, 900, 'classroom', 'Children at yellow desks in a classroom with a whiteboard and ceiling fans.', 'Classroom life'),
  galleryFile('class-real-11', 'real-class-11', 1200, 900, 'classroom', 'Boys at a row of desks in a classroom, some in white caps.', 'Classroom life'),
  galleryFile('class-real-12', 'real-class-12', 1200, 900, 'classroom', 'Girls in hijab seated at desks watching a lesson on a projector screen.', 'Lesson on the screen'),
  galleryFile('class-real-13', 'real-class-13', 1200, 900, 'classroom', 'Children play with balloons around a red table, with teachers beside them.', 'Balloon activity'),
  galleryFile('class-real-14', 'real-class-14', 1200, 900, 'classroom', 'Children seen from above, sitting in a circle on the floor.', 'Circle time'),
  galleryFile('class-real-15', 'real-class-15', 1200, 900, 'classroom', 'Young children standing in a circle in a room decorated with a KG display.', 'KG'),
  galleryFile('assembly-01', 'real-assembly-01', 1200, 900, 'assembly', 'Rows of children stretch their arms in the school hall, led by a teacher in a white cap.', 'Morning exercise'),
  galleryFile('assembly-02', 'real-assembly-02', 1200, 900, 'assembly', 'Children in long lines stretch their arms in the wide hall, with teachers watching.', 'Morning exercise'),
  galleryFile('assembly-03', 'real-assembly-03', 1200, 900, 'assembly', 'Children gathered in the hall with teachers standing among them.', 'In the hall'),
  galleryFile('assembly-04', 'real-assembly-04', 1200, 900, 'assembly', 'Children in the hall raise their arms, following a teacher in a white cap.', 'Morning exercise'),
  galleryFile('assembly-05', 'real-assembly-05', 1200, 900, 'assembly', 'Children raise their arms high in the hall, led by two teachers.', 'Morning exercise'),
  galleryFile('tiffin-01', 'real-tiffin-01', 1200, 900, 'tiffin', 'Three boys smiling over their tiffin at a red table.', 'Tiffin time'),
  galleryFile('tiffin-02', 'real-tiffin-02', 1200, 900, 'tiffin', 'Girls eating together at a yellow table.', 'Tiffin time'),
  galleryFile('tiffin-03', 'real-tiffin-03', 1200, 900, 'tiffin', 'Boys sharing tiffin around a red table.', 'Tiffin time'),
  galleryFile('tiffin-04', 'real-tiffin-04', 1200, 900, 'tiffin', 'Children with lunch boxes and water bottles at a round red table.', 'Tiffin time'),
  galleryFile('tiffin-05', 'real-tiffin-05', 1200, 900, 'tiffin', 'Girls eating together at a yellow table under a striped wall display.', 'Tiffin time'),
  galleryFile('tiffin-06', 'real-tiffin-06', 1200, 900, 'tiffin', 'Girls with bowls and bottles at a yellow table.', 'Tiffin time'),
  galleryFile('arrival-01', 'real-arrival-01', 1200, 900, 'school', 'A man holds a school bag as a child climbs the stairs at the school entrance.', 'Arriving at school'),
  galleryFile('arrival-02', 'real-arrival-02', 1200, 900, 'school', 'A child and a woman in a hijab walk down a bright corridor with drawings on the wall.', 'In the corridor'),
  galleryFile('arrival-03', 'real-arrival-03', 1200, 900, 'school', 'Two men, a woman in a niqab, and children standing together in a decorated corridor.', 'Families at school'),
  galleryFile('arrival-04', 'real-arrival-04', 900, 1200, 'school', 'A woman in a hijab walks with a small child holding a pink school bag.', 'Arriving at school', 480),
  galleryFile('arrival-05', 'real-arrival-05', 1200, 900, 'school', 'Teachers in hijab greet girls in the corridor beside a space-themed wall.', 'In the corridor'),
  galleryFile('friends-01', 'real-friends-01', 1200, 900, 'school', 'Boys sitting together in front of a Shaheed Minar display.', 'At the Shaheed Minar display'),
  galleryFile('friends-02', 'real-friends-02', 1200, 900, 'school', 'Boys sitting in a row in front of a Shaheed Minar display.', 'At the Shaheed Minar display'),
  galleryFile('friends-03', 'real-friends-03', 1200, 900, 'school', 'Six boys smiling together beneath a wall reading Be Kind, Share, Care, Learn, Grow.', 'Friends'),
  galleryFile('friends-04', 'real-friends-04', 1200, 900, 'school', 'Older boys standing together holding their papers in front of a whiteboard.', 'Class together'),
  galleryFile('campus-street', 'real-campus-street', 1200, 900, 'school', 'The school building seen from the street, with its blue name sign above the entrance.', 'The campus from the street'),
  galleryFile('tree-01', 'gallery-tree-planting-01', 1200, 900, 'tree', 'Children and a teacher around a tray of small plants, one child holding a watering can.', 'Tree planting'),
  galleryFile('tree-02', 'gallery-tree-planting-02', 1200, 900, 'tree', 'Children leaning over a planter of soil and seedlings.', 'Tree planting'),
  galleryFile('tree-03', 'gallery-tree-planting-03', 1200, 900, 'tree', 'Girls in white uniforms and a teacher standing beside a small decorated tree.', 'Tree planting'),
  galleryFile('tree-04', 'gallery-tree-planting-04', 1200, 900, 'tree', 'Children and teachers posing with paper leaves and potted plants.', 'Tree planting'),
  galleryFile('tree-05', 'gallery-tree-planting-05', 1200, 900, 'tree', 'Boys in white shirts and a teacher behind trays of seedlings.', 'Tree planting'),
  galleryFile('tree-06', 'gallery-tree-planting-06', 1200, 900, 'tree', 'A teacher and three boys beside an easel of potted plants and a school sign.', 'Tree planting'),
  galleryFile('tree-07', 'gallery-tree-planting-07', 1200, 900, 'tree', 'Children holding seedlings, seated with a teacher.', 'Tree planting'),
  galleryFile('tree-08', 'gallery-tree-planting-08', 1200, 900, 'tree', 'A teacher seated beside two drawings of trees on easels.', 'Tree planting'),
  galleryFile('tree-09', 'gallery-tree-planting-09', 1200, 900, 'tree', 'Children standing in a wide circle in a hall.', 'Tree planting'),
  galleryFile('veg-01', 'gallery-veg-display-01', 1200, 900, 'vegetables', 'Baskets of vegetables with handwritten labels on a table, and writing on the wall behind.', 'Vegetables display'),
  galleryFile('veg-02', 'gallery-veg-display-02', 1200, 900, 'vegetables', 'Cucumber, carrots, cauliflower, tomato, and other vegetables on a tray with paper labels.', 'Vegetables display'),
  galleryFile('veg-03', 'gallery-veg-display-03', 1200, 900, 'vegetables', 'Children wearing paper vegetable hats and holding a sign that reads Vegetables.', 'Vegetables display'),
  galleryFile('veg-04', 'gallery-veg-display-04', 1200, 900, 'vegetables', 'Children in paper vegetable hats standing behind a table of vegetables.', 'Vegetables display'),
  galleryFile('veg-05', 'gallery-veg-display-05', 1200, 900, 'vegetables', 'Boys in white shirts behind trays of labelled vegetables.', 'Vegetables display'),
  galleryFile('veg-06', 'gallery-veg-display-06', 1200, 900, 'vegetables', 'A teacher and children wearing paper vegetable hats, with a Vegetables sign on the wall.', 'Vegetables display'),
  galleryFile('science-01', 'gallery-science-fair-01', 1200, 900, 'science', 'Students and teachers behind tables of science models, holding certificates, under a Science Fair banner.', 'Science fair'),
  galleryFile('science-02', 'gallery-science-fair-02', 1200, 900, 'science', 'Students posed in rows in front of a Science Fair display of models.', 'Science fair'),
  galleryFile('science-03', 'gallery-science-fair-03', 1200, 900, 'science', 'Students and a teacher with solar-system models under a Science Fair banner.', 'Science fair'),
  galleryFile('science-04', 'gallery-science-fair-04', 1200, 1600, 'science', 'Students holding certificates in front of a tall Science Fair frame.', 'Science fair'),
  galleryFile('prize-01', 'gallery-prize-giving-01', 1200, 1600, 'science', 'Students and teachers holding certificates under a Science Fair frame.', 'Prize giving'),
  galleryFile('prize-02', 'gallery-prize-giving-02', 1200, 1600, 'science', 'Three women holding a certificate under a Science Fair frame.', 'Prize giving'),
  galleryFile('prize-03', 'gallery-prize-giving-03', 1200, 1600, 'science', 'Students and a teacher holding certificates under a Science Fair frame.', 'Prize giving'),
  galleryFile('sports-01', 'gallery-sports-01', 1200, 900, 'sports', 'Children in blue football kits and medals, posed in two rows on a green pitch at night.', 'Sports'),
  galleryFile('sports-02', 'gallery-sports-02', 1200, 900, 'sports', 'Children in orange football kits and medals, with a trophy, posed on a green pitch at night.', 'Sports'),
  galleryFile('sports-trophies', 'facilities-sports-trophies', 1200, 800, 'sports', 'Gold trophies and medals on a table, with a fenced green pitch behind them.', 'Trophies and medals', 800),
  {
    id: photos.sports.id,
    src: photos.sports.src,
    alt: photos.sports.alt,
    caption: photos.sports.caption,
    width: photos.sports.width,
    height: photos.sports.height,
    event: 'sports',
  },
  galleryFile('ptm-01', 'gallery-parent-teacher-meeting-01', 1200, 900, 'parents', 'Women standing in a line in a decorated classroom.', 'Parent-teacher meeting'),
  galleryFile('ptm-02', 'gallery-parent-teacher-meeting-02', 1200, 900, 'parents', 'A woman speaking at a podium beside a banner that reads Parent-Teacher Meeting.', 'Parent-teacher meeting'),
  galleryFile('training-01', 'gallery-teacher-training-01', 1200, 900, 'training', 'Women and a man posed in front of a whiteboard in a training room.', 'Teacher training'),
  galleryFile('training-02', 'gallery-teacher-training-02', 1200, 900, 'training', 'A man speaking from a podium to women seated at red desks.', 'Teacher training'),
  galleryFile('class-01', 'gallery-classroom-01', 1200, 900, 'classroom', 'Young children in green and white uniforms sitting on small colourful chairs.', 'Classroom life'),
  galleryFile('class-02', 'gallery-classroom-02', 1200, 900, 'classroom', 'Children writing at yellow desks, with a teacher beside them.', 'Classroom life'),
  galleryFile('class-dua', 'gallery-dua-session-01', 1200, 900, 'classroom', 'Children sitting on a blue carpet with hands raised, adults seated along the wall.', 'Classroom life'),
  {
    id: 'campus',
    src: photos.building.src,
    alt: photos.building.alt,
    caption: 'The campus from the street.',
    width: photos.building.width,
    height: photos.building.height,
    event: 'school',
  },
  {
    id: photos.office.id,
    src: photos.office.src,
    alt: photos.office.alt,
    caption: photos.office.caption,
    width: photos.office.width,
    height: photos.office.height,
    event: 'school',
  },
  {
    id: photos.celebration.id,
    src: photos.celebration.src,
    alt: photos.celebration.alt,
    caption: photos.celebration.caption,
    width: photos.celebration.width,
    height: photos.celebration.height,
    event: 'school',
  },
  {
    id: photos.gathering.id,
    src: photos.gathering.src,
    alt: photos.gathering.alt,
    caption: photos.gathering.caption,
    width: photos.gathering.width,
    height: photos.gathering.height,
    event: 'school',
  },
  {
    id: photos.pitha.id,
    src: photos.pitha.src,
    alt: photos.pitha.alt,
    caption: photos.pitha.caption,
    width: photos.pitha.width,
    height: photos.pitha.height,
    event: 'school',
  },
];

export const campusPhoto: Photo = {
  id: 'campus',
  src: photos.building.src,
  alt: photos.building.alt,
  caption: 'The campus from the street.',
  width: photos.building.width,
  height: photos.building.height,
  category: 'campus',
};

export const contactPage = {
  kicker: 'Contact',
  title: 'Write to the school',
  titleBn: 'যোগাযোগ',
  lede: 'Call the office, write by email, or open the map. The school is near Goni Bakery, Rahamotgonj, Chattogram.',
  hoursTitle: 'Office hours',
  hoursNote: 'The office is open 8:00 am–2:30 pm, Saturday–Thursday.',
  schoolDaysNote: 'School days are Sunday–Thursday.',
  mapTitle: 'Map',
  mapNote: 'The pin opens the campus on Google Maps.',
  phoneLabel: 'Call: coming soon',
  phoneNote: 'The office number will be shown here after the school confirms it.',
};

export type InquiryInput = {
  guardian: string;
  child: string;
  className: string;
  phone: string;
  message: string;
};

export function classChoices(): string[] {
  return classes.flatMap((item) =>
    item.sections.length ? item.sections.map((section) => `${item.name} — ${section}`) : [item.name],
  );
}

export function formatBdt(amount: number): string {
  return `৳${amount.toLocaleString('en-BD')}`;
}

/** Opens WhatsApp when site.whatsapp is set; otherwise a mailto to the school. */
export function inquiryUrl(input: InquiryInput): { href: string; mode: 'whatsapp' | 'email' } {
  const lines = [
    `Admission inquiry — ${site.name}`,
    `Session: ${site.sessionLabel}`,
    `Guardian: ${input.guardian}`,
    `Child: ${input.child || '—'}`,
    `Class of interest: ${input.className}`,
    `Phone: ${input.phone}`,
    '',
    input.message.trim() || '(No extra message)',
  ];
  const text = lines.join('\n');
  if (site.whatsapp) {
    return {
      href: `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`,
      mode: 'whatsapp',
    };
  }
  const subject = encodeURIComponent(`Admission inquiry — ${input.guardian}`);
  return {
    href: `mailto:${site.email}?subject=${subject}&body=${encodeURIComponent(text)}`,
    mode: 'email',
  };
}

export function phoneDisplay(): string {
  return site.phone.trim() ? site.phone.trim() : contactPage.phoneLabel;
}
