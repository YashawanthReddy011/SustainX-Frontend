"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Users,
  Leaf,
  Trophy,
  CheckCircle2,
  Globe2,
  Target,
  Sparkles,
  BarChart3,
} from "lucide-react";
import { getApiError, getPublicSummary } from "../../services/platform.service";
import { usePageVisibility } from "../navigation/PageVisibilityProvider";
import { getPublishedHomePage, type PublishedHomePage } from "../../lib/home-page";

const modules = [
  {
    title: "EduImpact",
    subtitle: "Student Development",
    description:
      "Learn SDGs, participate in challenges, build skills and transform learning into measurable action.",
    href: "/student",
    pageId: "student",
    icon: BookOpen,
    number: "01",
  },
  {
    title: "CivicConnect",
    subtitle: "Community Development",
    description:
      "Connect people with local initiatives, report community issues and collaborate on meaningful solutions.",
    href: "/community",
    pageId: "community",
    icon: Users,
    number: "02",
  },
  {
    title: "EcoGuard",
    subtitle: "Environment & Life",
    description:
      "Support biodiversity, tree plantation, waste reduction and environmental conservation activities.",
    href: "/ecoguard",
    pageId: "ecoguard",
    icon: Leaf,
    number: "03",
  },
];

const workflow = [
  "Learn SDGs",
  "Join Challenge",
  "Create Activity",
  "Submit Evidence",
  "Admin Review",
  "Impact Calculated",
  "Points + Badge",
  "Certificate",
];

export default function HomePageClient({ initialHomePage }: { initialHomePage: PublishedHomePage | null }) {
  const { isVisible } = usePageVisibility();
  const [homePage, setHomePage] = useState(initialHomePage);
  const [homePageError, setHomePageError] = useState<string | null>(initialHomePage ? null : "Published homepage content is unavailable. Showing the platform overview while it reconnects.");
  const [summary, setSummary] = useState<Awaited<ReturnType<typeof getPublicSummary>> | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const refreshSummary = useCallback(async () => {
    setSummaryLoading(true);
    setSummaryError(null);
    try { setSummary(await getPublicSummary()); }
    catch (error) {
      setSummary(null);
      setSummaryError(getApiError(error, "Live impact data is unavailable. Check your connection and try again."));
    }
    finally { setSummaryLoading(false); }
  }, []);
  useEffect(() => { void refreshSummary(); }, [refreshSummary]);
  useEffect(() => {
    let active = true;
    getPublishedHomePage().then((content) => {
      if (active) { setHomePage(content); setHomePageError(null); }
    }).catch((error) => {
      if (active) setHomePageError(getApiError(error, "Unable to load published homepage content."));
    });
    return () => { active = false; };
  }, []);
  const sectionSettings = homePage?.sections ?? [];
  const sectionVisible = (key: string) => sectionSettings.find((section) => section.key === key)?.visible ?? true;
  const sectionOrder = (key: string) => sectionSettings.find((section) => section.key === key)?.order ?? 100;
  const sectionStyle = (key: string) => ({ order: sectionOrder(key) });
  const displayStat = (value: number | undefined) => {
    if (summaryError) return "Unavailable";
    if (summaryLoading) return "Loading…";
    return typeof value === "number" ? value.toLocaleString() : "Unavailable";
  };
  const statValues = {
    sdgsCovered: summary?.sdgsCovered,
    activeChallenges: summary?.activeChallenges,
    verifiedActions: summary?.verifiedActions,
    impactProjects: summary?.impactProjects,
    resolvedIssues: summary?.resolvedIssues,
    participants: summary?.participants,
    impactPoints: summary?.impactPoints,
  };
  const defaultStats = [
    { key: "sdgsCovered", label: "SDGs with verified impact", visible: true, order: 0 },
    { key: "activeChallenges", label: "Active challenges", visible: true, order: 1 },
    { key: "verifiedActions", label: "Verified actions", visible: true, order: 2 },
    { key: "impactProjects", label: "Impact projects", visible: true, order: 3 },
    { key: "resolvedIssues", label: "Resolved issues", visible: true, order: 4 },
    { key: "participants", label: "Project participants", visible: true, order: 5 },
    { key: "impactPoints", label: "Impact points awarded", visible: true, order: 6 },
  ] as const;
  const stats = (homePage?.impactStatistics ?? defaultStats)
    .filter((stat) => stat.visible)
    .sort((a, b) => a.order - b.order)
    .map((stat) => ({ value: displayStat(statValues[stat.key]), label: stat.label }));
  const hasDemoSamples = Boolean(homePage?.projects.some((project) => project.isDemo) || homePage?.challenges.some((challenge) => challenge.isDemo));
  return (
    <div className="home-page-shell flex flex-col">
      {hasDemoSamples && <p role="note" className="page-container mt-4 rounded-xl border border-[#e7d8a8] bg-[#fff9e8] p-3 text-sm text-[#755a1b]">Development demo content: sample projects and challenges are illustrative. Verified actions and impact totals only include genuine, reviewed records.</p>}
      {homePageError && <p role="status" className="page-container mt-4 rounded-xl bg-[#fff7e6] p-3 text-sm text-[#755a1b]">{homePageError}</p>}
      {sectionVisible("hero") && <section style={{ ...sectionStyle("hero"), ...(homePage?.hero.backgroundImageUrl ? { backgroundImage: `linear-gradient(90deg, rgba(247,250,247,.92), rgba(247,250,247,.6)), url("${homePage.hero.backgroundImageUrl}")`, backgroundPosition: "center", backgroundSize: "cover" } : {}) }} className="home-hero relative overflow-hidden">
        <div className="home-forest-art" aria-hidden="true">
          <div className="home-forest-sun" />
          <div className="home-forest-canopy" />
          <div className="home-forest-trees">
            {Array.from({ length: 8 }, (_, index) => <span key={index} />)}
          </div>
          <div className="home-forest-floor" />
        </div>
        <div className="home-hero-orb home-hero-orb-one" aria-hidden="true" />
        <div className="home-hero-orb home-hero-orb-two" aria-hidden="true" />

        <div className="page-container relative z-10 py-20 md:py-28">
          <div className="grid items-center gap-14 lg:grid-cols-[1.15fr_.85fr]">
            <div className="fade-up">
              <div className="section-label mb-6">
                <Sparkles size={14} />
                SDG ACTION PLATFORM
              </div>

              <h1 className="max-w-4xl whitespace-pre-line text-5xl font-black leading-[1.02] tracking-tight text-[#102b1e] md:text-7xl">
                {homePage?.hero.title ?? "Students.\nSociety.\nEarth."}
              </h1>

              <p className="mt-7 max-w-2xl text-lg leading-8 text-[#64746b] md:text-xl">
                {homePage?.hero.subtitle ?? "SustainX transforms SDG learning into real-world action. Learn, collaborate, create activities, measure impact and build a stronger future."}
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                {isVisible("sdgs") && <Link href="/sdgs" className="btn-primary">
                  Explore SDGs
                  <ArrowRight size={17} />
                </Link>}

                {isVisible("challenges") && <Link href="/challenges" className="btn-secondary">
                  Join a Challenge
                </Link>}
              </div>

              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold text-[#68776f]">
                {["Learn", "Act", "Connect", "Measure"].map((item) => (
                  <span key={item} className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-[#3e8b4e]" />
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="fade-up delay-2">
              <div className="relative mx-auto max-w-[500px]">
                <div className="absolute inset-8 rounded-full bg-[#a8d5b1] opacity-30 blur-3xl" />

                <div className="relative rounded-[30px] border border-[#cfe2d4] bg-white p-5 shadow-2xl shadow-[#0f5132]/10">
                  <div className="rounded-[22px] bg-[#0b4129] p-6 text-white">
                    <div className="mb-8 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-widest text-[#a9cbb5]">
                          SUSTAINX
                        </p>
                        <h2 className="mt-2 text-2xl font-black">
                          Impact starts with action.
                        </h2>
                      </div>
                      <Globe2 size={35} className="text-[#84c58d]" />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {[
                        [displayStat(summary?.verifiedActions), "Verified actions"],
                        [displayStat(summary?.activeChallenges), "Active challenges"],
                        [displayStat(summary?.impactProjects), "Impact projects"],
                        [displayStat(summary?.participants), "Project participants"],
                      ].map(([value, label]) => (
                        <div
                          key={label}
                          className="rounded-2xl border border-white/10 bg-white/10 p-4"
                        >
                          <div className="text-2xl font-black">{value}</div>
                          <div className="mt-1 text-xs text-[#b4d1bd]">
                            {label}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 rounded-2xl bg-[#75b97c] p-4">
                      <div className="flex items-center gap-3">
                        <Trophy size={22} />
                        <div>
                          <p className="text-sm font-extrabold">
                            Create measurable impact
                          </p>
                          <p className="text-xs text-white/80">
                            Every verified action counts.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>}

      {summaryLoading && <span role="status" className="sr-only">Loading live SustainX impact data.</span>}
      {summaryError && <div role="alert" className="page-container mt-6 flex flex-col gap-3 rounded-xl bg-[#fff0f1] p-4 text-sm text-[#a52b36] sm:flex-row sm:items-center sm:justify-between"><span>{summaryError}</span><button onClick={() => void refreshSummary()} className="font-bold underline">Try again</button></div>}

      {sectionVisible("impactStatistics") && <section style={sectionStyle("impactStatistics")} className="home-stats-band border-y border-[#dce7df]">
        <div className="page-container grid grid-cols-2 divide-x divide-y divide-[#e3ebe5] sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
          {stats.map((stat) => (
            <div key={stat.label} className="px-5 py-8 text-center">
              <div className="stat-number">{stat.value}</div>
              <div className="mt-2 text-xs font-bold uppercase tracking-wider text-[#7b8981]">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </section>}

      {!summaryLoading && !summaryError && summary?.verifiedActions === 0 && <div className="page-container mt-5 rounded-xl bg-[#eef8f1] p-4 text-center text-sm text-[#42644c]">No activities have been approved yet. Verified action and points totals update after an administrator approves a submission.</div>}

      {homePage?.announcements.some((item) => item.published) && sectionVisible("announcements") && <section style={sectionStyle("announcements")} className="home-surface-section section"><div className="page-container"><div className="grid gap-3 md:grid-cols-2">{homePage.announcements.filter((item) => item.published).map((item, index) => <article key={`${item.title}-${index}`} className="sustain-card border-l-4 border-[#327742] p-5"><p className="text-xs font-black uppercase tracking-wider text-[#668171]">ANNOUNCEMENT</p><h2 className="mt-2 text-lg font-black text-[#173526]">{item.title}</h2><p className="mt-2 text-sm leading-6 text-[#68776f]">{item.body}</p></article>)}</div></div></section>}
      {homePage && homePage.sdgs.length > 0 && sectionVisible("featuredSdgs") && <section style={sectionStyle("featuredSdgs")} className="home-surface-section section"><div className="page-container"><SectionTitle title="Featured SDGs" /><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{homePage.sdgs.map((item) => <Link key={item.id} href={`/sdgs/${item.id}`} className="sustain-card p-5"><p className="text-xs font-black uppercase text-[#668171]">SDG {item.id}</p><h2 className="mt-2 font-black text-[#173526]">{item.title}</h2><p className="mt-2 line-clamp-3 text-sm text-[#68776f]">{item.shortDescription ?? item.description}</p></Link>)}</div></div></section>}
      {homePage && homePage.projects.length > 0 && sectionVisible("featuredProjects") && <section style={sectionStyle("featuredProjects")} className="home-surface-section section"><div className="page-container"><SectionTitle title="Featured projects" /><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{homePage.projects.map((item) => <Link key={item.id} href={`/projects/${encodeURIComponent(item.id)}`} className="sustain-card overflow-hidden">{item.imageUrl && <img src={item.imageUrl} alt="" className="h-40 w-full object-cover" />}<div className="p-5"><h2 className="font-black text-[#173526]">{item.title}</h2><p className="mt-2 line-clamp-3 text-sm text-[#68776f]">{item.description}</p></div></Link>)}</div></div></section>}
      {homePage && homePage.challenges.length > 0 && sectionVisible("featuredChallenges") && <section style={sectionStyle("featuredChallenges")} className="home-surface-section section"><div className="page-container"><SectionTitle title="Featured challenges" /><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{homePage.challenges.map((item) => <Link key={item.id} href={`/challenges/${encodeURIComponent(item.id)}`} className="sustain-card overflow-hidden">{item.coverImageUrl && <img src={item.coverImageUrl} alt="" className="h-40 w-full object-cover" />}<div className="p-5"><h2 className="font-black text-[#173526]">{item.title}</h2><p className="mt-2 line-clamp-3 text-sm text-[#68776f]">{item.description}</p></div></Link>)}</div></div></section>}
      {homePage && homePage.communityHighlights.length > 0 && sectionVisible("communityHighlights") && <HighlightSection title="Community highlights" items={homePage.communityHighlights} order={sectionOrder("communityHighlights")} />}
      {homePage && homePage.ecoGuardHighlights.length > 0 && sectionVisible("ecoGuardHighlights") && <HighlightSection title="EcoGuard highlights" items={homePage.ecoGuardHighlights} order={sectionOrder("ecoGuardHighlights")} />}

      {sectionVisible("modules") && <section style={sectionStyle("modules")} className="home-surface-section section">
        <div className="page-container">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <div className="section-label">
              <Target size={14} />
              ONE PLATFORM • THREE DIRECTIONS
            </div>
            <h2 className="mt-5 text-3xl font-black tracking-tight text-[#163526] md:text-5xl">
              Turn knowledge into impact.
            </h2>
            <p className="mt-4 text-base leading-7 text-[#6b7a71]">
              SustainX connects student development, community action and
              environmental responsibility inside one platform.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {modules.filter((module) => isVisible(module.pageId)).map((module) => {
              const Icon = module.icon;
              return (
                <Link
                  href={module.href}
                  key={module.title}
                  className="sustain-card sustain-card-hover group p-7"
                >
                  <div className="mb-7 flex items-center justify-between">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e5f4e9] text-[#0f5132]">
                      <Icon size={25} />
                    </div>
                    <span className="text-sm font-black text-[#b0bdb5]">
                      {module.number}
                    </span>
                  </div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#779085]">
                    {module.subtitle}
                  </p>
                  <h3 className="mt-2 text-2xl font-black text-[#173526]">
                    {module.title}
                  </h3>
                  <p className="mt-4 text-sm leading-7 text-[#6c7972]">
                    {module.description}
                  </p>
                  <div className="mt-7 flex items-center gap-2 text-sm font-bold text-[#0f5132]">
                    Explore module
                    <ArrowRight
                      size={16}
                      className="transition group-hover:translate-x-1"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>}

      {summary && sectionVisible("impactOverview") && (
        <section style={sectionStyle("impactOverview")} className="home-surface-section section">
          <div className="page-container">
            <div className="mb-8 flex flex-col justify-between gap-3 md:flex-row md:items-end">
              <div>
                <div className="section-label"><BarChart3 size={14} />LIVE IMPACT OVERVIEW</div>
                <h2 className="mt-4 text-3xl font-black text-[#163526]">SustainX in action</h2>
              </div>
              {isVisible("impact-map") && <Link href="/impact-map" className="inline-flex items-center gap-2 text-sm font-bold text-[#0f5132]">Explore the impact map <ArrowRight size={15} /></Link>}
            </div>
            <div className="grid gap-5 lg:grid-cols-3">
              {isVisible("sdgs") && <div className="sustain-card p-6">
                <h3 className="font-extrabold text-[#173526]">Top-performing SDGs</h3>
                <div className="mt-5 space-y-3">
                  {summary.topSdgs.length ? summary.topSdgs.map((item) => (
                    <Link key={item.number} href={`/sdgs/${item.number}`} className="flex items-center justify-between rounded-xl bg-[#f2f8f4] px-4 py-3 text-sm">
                      <span className="font-bold text-[#405349]">SDG {item.number}</span>
                      <span className="font-black text-[#0f5132]">{item.count} actions</span>
                    </Link>
                  )) : <p className="text-sm text-[#7d8a82]">Verified SDG activity will appear here.</p>}
                </div>
              </div>}
              <div className="sustain-card p-6">
                <h3 className="font-extrabold text-[#173526]">Community leaderboard</h3>
                <div className="mt-5 space-y-3">
                  {summary.leaderboard.length ? summary.leaderboard.map((member) => (
                    <div key={member.id} className="flex items-center justify-between border-b border-[#edf2ee] pb-3 last:border-0">
                      <div className="flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e5f4e9] text-xs font-black text-[#0f5132]">{member.rank}</span><span className="text-sm font-bold text-[#405349]">{member.name}</span></div>
                      <span className="text-sm font-black text-[#0f5132]">{member.points} pts</span>
                    </div>
                  )) : <p className="text-sm text-[#7d8a82]">Community points will appear here.</p>}
                </div>
              </div>
              {isVisible("projects") && <div className="sustain-card p-6">
                <h3 className="font-extrabold text-[#173526]">Recent impact projects</h3>
                <div className="mt-5 space-y-3">
                  {summary.recentProjects.length ? summary.recentProjects.map((project) => (
                    <Link key={project.id} href={`/projects/${encodeURIComponent(project.id)}`} className="block rounded-xl border border-[#e2ebe5] p-4 hover:bg-[#f7faf7]">
                      <p className="text-sm font-extrabold text-[#173526]">{project.title}</p>
                      <p className="mt-1 text-xs text-[#7d8a82]">SDG {project.sdgId} • {project.progress ?? 0}% complete</p>
                    </Link>
                  )) : <p className="text-sm text-[#7d8a82]">Published projects will appear here.</p>}
                </div>
              </div>}
            </div>
            <div className="mt-5 grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
              <div className="sustain-card p-6">
                <h3 className="font-extrabold text-[#173526]">Monthly impact summary</h3>
                <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-6">
                  {summary.monthlyImpact.map((item) => (
                    <div key={item.month} className="rounded-xl bg-[#f2f8f4] px-3 py-4 text-center">
                      <div className="text-xl font-black text-[#0f5132]">{item.activities}</div>
                      <div className="mt-1 text-xs font-bold text-[#7d8a82]">{item.month}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="sustain-card p-6">
                <h3 className="font-extrabold text-[#173526]">Recent community activities</h3>
                <div className="mt-4 space-y-3">
                  {summary.recentActivities.length ? summary.recentActivities.slice(0, 3).map((activity) => (
                    <Link key={activity.id} href={isVisible("impact-map") ? "/impact-map" : "/"} className="block border-b border-[#edf2ee] pb-3 last:border-0">
                      <p className="text-sm font-bold text-[#405349]">{activity.title}</p>
                      <p className="mt-1 text-xs text-[#87948d]">{activity.location || "Community"} • SDG {activity.sdgId}</p>
                    </Link>
                  )) : <p className="text-sm text-[#7d8a82]">Verified community actions will appear here.</p>}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {sectionVisible("workflow") && <section style={sectionStyle("workflow")} className="home-process-section section text-white">
        <div className="page-container">
          <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr]">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-xs font-bold text-[#b7d6c1]">
                <Target size={14} />
                SUSTAINX IMPACT ENGINE
              </div>
              <h2 className="mt-6 text-4xl font-black tracking-tight md:text-5xl">
                From learning
                <br />
                to real impact.
              </h2>
              <p className="mt-5 max-w-lg text-sm leading-7 text-[#b8d0c0]">
                Every action follows a transparent workflow so activities can
                be submitted, verified and converted into measurable impact.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {workflow.map((item, index) => (
                <div
                  key={item}
                  className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#6eaf75] text-sm font-black">
                    {String(index + 1).padStart(2, "0")}
                  </div>
                  <span className="text-sm font-bold text-[#e4f1e8]">
                    {item}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>}

      {sectionVisible("callToAction") && <section style={sectionStyle("callToAction")} className="home-surface-section section">
        <div className="page-container">
          <div className="overflow-hidden rounded-[28px] bg-[#e9f6ec] p-8 md:p-12">
            <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
              <div>
                <div className="flex items-center gap-2 text-sm font-bold text-[#0f5132]">
                  <Leaf size={17} />
                  YOUR ACTION MATTERS
                </div>
                <h2 className="mt-3 text-3xl font-black text-[#153426] md:text-4xl">
                  Start your SustainX journey today.
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-[#63736a]">
                  Learn about the SDGs, discover challenges, create projects
                  and turn your actions into measurable impact.
                </p>
              </div>
              <Link href="/register" className="btn-primary">
                Get Started
                <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </div>
      </section>}
    </div>
  );
}

function SectionTitle({ title }: { title: string }) {
	return <h2 className="mb-6 text-2xl font-black text-[#163526] md:text-3xl">{title}</h2>;
}

function HighlightSection({ title, items, order }: { title: string; items: PublishedHomePage["communityHighlights"]; order: number }) {
	return <section style={{ order }} className="home-surface-section section"><div className="page-container"><SectionTitle title={title} /><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((item, index) => {
		const card = <article className="sustain-card overflow-hidden">{item.imageUrl && <img src={item.imageUrl} alt="" className="h-40 w-full object-cover" />}<div className="p-5"><h3 className="font-black text-[#173526]">{item.title}</h3><p className="mt-2 text-sm leading-6 text-[#68776f]">{item.description}</p></div></article>;
		return item.href ? <Link key={`${item.title}-${index}`} href={item.href}>{card}</Link> : <div key={`${item.title}-${index}`}>{card}</div>;
	})}</div></div></section>;
}
