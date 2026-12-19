import { Users } from 'lucide-react';
import { about, home, photos, seo, site } from '../content';
import { Seo } from '../seo';
import { JourneyTimeline } from '../components/JourneyTimeline';
import { CreamCard, PageHero, Reveal } from '../components/ui';

const portraitFrame =
  'relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-gradient-to-b from-[#e8ebf8] to-[#fff6df]';

export default function AboutPage() {
  return (
    <>
      <Seo title={seo.about.title} description={seo.about.description} path={seo.about.path} />
      <PageHero kicker={about.kicker} title={about.title} titleBn={about.titleBn} lede={about.lede} tone="navy" art="lantern" />
      <section className="mx-auto grid max-w-[1200px] gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div>
          <h2 className="text-2xl font-semibold text-navy-deep">{about.storyTitle}</h2>
          <div className="mt-4 space-y-4 text-base leading-relaxed text-navy-deep/85">
            {about.story.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <blockquote className="site-card mt-6 border-l-4 border-l-navy p-6">
            <p className="text-lg font-semibold text-navy-deep">{site.curriculumLine}</p>
            <p className="mt-2 text-base text-navy-deep/80">{site.curriculumBlend}</p>
          </blockquote>
        </div>
        <figure className="site-card">
          <img
            src={photos.building.src}
            alt={photos.building.alt}
            width={photos.building.width}
            height={photos.building.height}
            className="aspect-[16/10] w-full object-cover"
            loading="lazy"
          />
        </figure>
      </section>

      <JourneyTimeline />

      <section className="mx-auto grid max-w-[1200px] gap-4 px-4 sm:px-6 md:grid-cols-2">
        <Reveal>
          <CreamCard className="h-full">
            <h2 className="text-lg font-semibold text-navy-deep">{about.missionTitle}</h2>
            <p className="mt-3 text-base leading-relaxed text-navy-deep/85">{about.missionNote}</p>
          </CreamCard>
        </Reveal>
        <Reveal delay={0.08}>
          <CreamCard className="h-full">
            <h2 className="text-lg font-semibold text-navy-deep">{about.visionTitle}</h2>
            <p className="mt-3 text-base leading-relaxed text-navy-deep/85">{about.visionNote}</p>
          </CreamCard>
        </Reveal>
      </section>

      <section className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6">
        <h2 className="text-3xl font-semibold text-navy-deep">{about.leadershipTitle}</h2>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-navy-deep/85">{about.leadershipText}</p>
        <div className="mt-8 grid items-stretch gap-5 lg:grid-cols-2">
          <CreamCard className="flex h-full flex-col">
            <div className={portraitFrame}>
              <img
                src={site.managingPartner.photo}
                alt={`Portrait of ${site.managingPartner.name}, ${site.managingPartner.title}.`}
                width={site.managingPartner.photoWidth}
                height={site.managingPartner.photoHeight}
                className="absolute inset-0 h-full w-full object-cover object-[center_15%]"
                loading="lazy"
              />
            </div>
            <p className="mt-4 text-sm font-semibold text-navy">{site.managingPartner.title}</p>
            <h3 className="mt-1 text-2xl font-semibold text-navy-deep">{site.managingPartner.name}</h3>
            <p className="mt-3 text-base leading-relaxed text-navy-deep/85">{about.partnerNote}</p>
          </CreamCard>
          <CreamCard className="flex h-full flex-col">
            {/* Same 900×1158 frame as the cutout, so the full portrait shows (no face-only zoom). */}
            <div className="relative aspect-[900/1158] w-full overflow-hidden rounded-2xl bg-gradient-to-b from-[#e8ebf8] to-[#fff6df]">
              <img
                src="/site/principal-card.webp"
                alt={`Portrait of ${site.principal.name}, Principal.`}
                width={900}
                height={1158}
                className="absolute inset-0 h-full w-full object-contain object-top"
                loading="lazy"
              />
            </div>
            <p className="mt-4 text-sm font-semibold text-navy">{site.principal.title}</p>
            <h3 className="mt-1 text-2xl font-semibold text-navy-deep">{site.principal.name}</h3>
            <p className="mt-3 text-base leading-relaxed text-navy-deep/85">{home.principalNote}</p>
          </CreamCard>
        </div>
      </section>

      <section id="board" className="mx-auto max-w-[1200px] px-4 pb-16 sm:px-6">
        <div className="overflow-hidden rounded-[28px] border border-navy/10 bg-gradient-to-br from-[#E9EBFF] via-white to-[#FFF6D6] shadow-[0_14px_34px_rgba(42,44,137,0.12)]">
          <div className="h-1.5 bg-gradient-to-r from-navy via-sun to-orange" />
          <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-start sm:p-8">
            <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-navy text-sun shadow-[0_8px_18px_rgba(20,21,63,0.22)]">
              <Users size={26} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-3xl font-semibold text-navy-deep">{about.boardTitle}</h2>
              <p lang="bn" className="font-bn mt-1 text-lg font-semibold text-navy">{about.boardTitleBn}</p>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-navy-deep/85">{about.boardText}</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

