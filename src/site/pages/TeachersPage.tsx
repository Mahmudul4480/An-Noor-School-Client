import { useMemo, useState } from 'react';
import { User } from 'lucide-react';
import { seo, site, teacherMoments, teachers, teachersPage, type Teacher, type TeacherGroup } from '../content';
import { Seo } from '../seo';
import { HoverCard } from '../components/kit';
import { CreamCard, PageHero } from '../components/ui';

/** Shown only while `teachers` is empty. These are not people. */
const COMING_SOON_FRAMES = 4;

/** Recommended source size, documented on `teachers` in content.ts. */
const TEACHER_PHOTO = { width: 400, height: 500 };

const portraitFrame =
  'relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-gradient-to-b from-[#e8ebf8] to-[#fff6df]';

/**
 * Crop tuned for /site/principal-card.webp so the face sits in the 4:5 frame.
 * Keep these offsets — object-cover recenters the face badly.
 */
const principalCrop = 'absolute left-[-21%] top-[2%] h-auto w-[154%] max-w-none';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  const chosen = parts.length === 1 ? [parts[0]] : [parts[0], parts[parts.length - 1]];
  return chosen
    .map((part) => Array.from(part)[0] ?? '')
    .join('')
    .toUpperCase();
}

function ComingSoonCard() {
  return (
    <HoverCard className="site-card h-full">
      <figure className="flex h-full flex-col">
        <div className="relative flex aspect-[4/5] w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#e8ebf8] to-[#fff6df]">
          <span
            className="flex h-16 w-16 items-center justify-center rounded-full bg-white/80 text-navy shadow-[0_8px_18px_rgba(42,44,137,0.12)]"
            aria-hidden="true"
          >
            <User size={32} strokeWidth={1.5} />
          </span>
        </div>
        <figcaption className="px-3 py-3 text-center">
          <p className="text-sm font-semibold text-navy-deep">{teachersPage.comingSoon}</p>
          <p lang="bn" className="font-bn text-sm text-navy">
            {teachersPage.comingSoonBn}
          </p>
        </figcaption>
      </figure>
    </HoverCard>
  );
}

function TeacherCard({ teacher }: { teacher: Teacher }) {
  const photo = teacher.photo?.trim();
  const letters = initials(teacher.name);
  return (
    <HoverCard className="site-card h-full">
      <figure className="flex h-full flex-col">
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-gradient-to-b from-[#e8ebf8] to-[#fff6df]">
          {photo ? (
            <img
              src={photo}
              alt={`Portrait of ${teacher.name}, ${teacher.subject}.`}
              width={TEACHER_PHOTO.width}
              height={TEACHER_PHOTO.height}
              className="absolute inset-0 h-full w-full object-cover object-top"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
              {letters ? (
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/80 text-lg font-semibold text-navy shadow-[0_8px_18px_rgba(42,44,137,0.12)]">
                  {letters}
                </span>
              ) : (
                <User size={32} strokeWidth={1.5} className="text-navy" />
              )}
            </span>
          )}
        </div>
        <figcaption className="px-3 py-3">
          <p className="text-sm font-semibold leading-snug text-navy-deep sm:text-base">{teacher.name}</p>
          <p className="mt-0.5 text-sm text-navy">{teacher.subject}</p>
        </figcaption>
      </figure>
    </HoverCard>
  );
}

export default function TeachersPage() {
  const faculty = useMemo(() => teachers.filter((teacher) => teacher.name.trim() && teacher.subject.trim()), []);
  const [filter, setFilter] = useState<'all' | TeacherGroup>('all');
  const visible = useMemo(
    () => (filter === 'all' ? faculty : faculty.filter((teacher) => teacher.group === filter)),
    [faculty, filter],
  );
  const countFor = (id: 'all' | TeacherGroup) =>
    id === 'all' ? faculty.length : faculty.filter((teacher) => teacher.group === id).length;
  return (
    <>
      <Seo title={seo.teachers.title} description={seo.teachers.description} path={seo.teachers.path} />
      <PageHero
        tone="sun"
        art="star"
        kicker={teachersPage.kicker}
        title={teachersPage.title}
        titleBn={teachersPage.titleBn}
        lede={teachersPage.lede}
      />

      <section className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6" aria-labelledby="principal-heading">
        <CreamCard className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <div className={`${portraitFrame} w-full max-w-lg`}>
            <img
              src="/site/principal-card.webp"
              alt={`Portrait of ${site.principal.name}, Principal.`}
              width={900}
              height={1158}
              className={principalCrop}
              loading="lazy"
              decoding="async"
            />
          </div>
          <p className="mt-5 text-sm font-semibold text-navy">{site.principal.title}</p>
          <h2 id="principal-heading" className="mt-1 text-3xl font-semibold text-navy-deep sm:text-4xl">
            {site.principal.name}
          </h2>
        </CreamCard>
      </section>

      <section className="mx-auto max-w-[1200px] px-4 pb-6 sm:px-6" aria-labelledby="faculty-heading">
        <h2 id="faculty-heading" className="text-2xl font-semibold text-navy-deep">
          {teachersPage.directoryTitle}
        </h2>
        <CreamCard className="mt-4">
          <p className="max-w-2xl text-base leading-relaxed text-navy-deep/85">{teachersPage.directoryNote}</p>
        </CreamCard>
        {faculty.length > 0 && (
          <div
            className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0"
            role="toolbar"
            aria-label="Filter teachers and staff"
          >
            {teachersPage.filters.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={filter === item.id}
                onClick={() => setFilter(item.id)}
                className={`min-h-11 shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${
                  filter === item.id ? 'bg-navy text-white' : 'border border-navy/15 bg-white text-navy'
                }`}
              >
                {item.label} <span className={filter === item.id ? 'text-white/75' : 'text-navy/60'}>({countFor(item.id)})</span>
              </button>
            ))}
          </div>
        )}
        <ul className="mt-6 grid list-none grid-cols-2 gap-3 p-0 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
          {faculty.length === 0
            ? Array.from({ length: COMING_SOON_FRAMES }, (_, index) => (
                <li key={`coming-soon-${index}`}>
                  <ComingSoonCard />
                </li>
              ))
            : visible.map((teacher, index) => (
                <li key={`${teacher.name}-${teacher.subject}-${index}`}>
                  <TeacherCard teacher={teacher} />
                </li>
              ))}
        </ul>
      </section>

      <section className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6" aria-labelledby="moments-heading">
        <h2 id="moments-heading" className="text-2xl font-semibold text-navy-deep">
          {teachersPage.galleryTitle}
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {teacherMoments.map((photo) => (
            <figure key={photo.id} className="site-card">
              <img
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                className="aspect-[16/10] w-full object-cover"
                loading="lazy"
                decoding="async"
              />
              <figcaption className="px-4 py-3 text-base text-navy-deep">{photo.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </>
  );
}
