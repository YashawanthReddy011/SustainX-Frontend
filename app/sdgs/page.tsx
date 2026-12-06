"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Activity, ArrowRight, BookOpen, CheckCircle2, FolderKanban, Globe2, Heart, Leaf, Lightbulb, RefreshCw, Search, ShieldCheck, Target, TrendingUp, Users, Waves } from "lucide-react";
import ActivityCard from "../../components/activity-card";
import StudentSidebar from "../../components/dashboard/StudentSidebar";
import { useSdgLanguage } from "../../hooks/useSdgLanguage";
import { getPublicSdgSocket } from "../../lib/sdg-socket";
import { localizeSDG } from "../../lib/sdg-language";
import { useAuth } from "../../hooks/useAuth";
import { getChallenges, getDashboard, getProjects, getApiError, getPublicSummary } from "../../services/platform.service";
import { getSDGStats, getSDGs } from "../../services/sdg.service";
import type { Challenge, DashboardData, Project, SDG, SDGStats } from "../../types";

const categories = ["All", "People", "Planet", "Prosperity", "Peace", "Partnership"] as const;
const goalColors = ["#E5243B", "#DDA63A", "#4C9F38", "#C5192D", "#FF3A21", "#26BDE2", "#FCC30B", "#A21942", "#FD6925", "#DD1367", "#FD9D24", "#BF8B2E", "#3F7E44", "#0A97D9", "#56C02B", "#00689D", "#19486A"];

export default function SDGsPage() {
	const { user, loading: authLoading, isAuthenticated, logout } = useAuth();
	const { language, setLanguage } = useSdgLanguage();
	const isStudent = isAuthenticated && user?.role === "STUDENT";
	const [sdgs, setSdgs] = useState<SDG[]>([]);
	const [stats, setStats] = useState<SDGStats | null>(null);
	const [impactSummary, setImpactSummary] = useState<Awaited<ReturnType<typeof getPublicSummary>> | null>(null);
	const [impactLoading, setImpactLoading] = useState(true);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [search, setSearch] = useState("");
	const [category, setCategory] = useState<(typeof categories)[number]>("All");
	const [reloadKey, setReloadKey] = useState(0);
	const [studentData, setStudentData] = useState<DashboardData | null>(null);
	const [projects, setProjects] = useState<Project[]>([]);
	const [challenges, setChallenges] = useState<Challenge[]>([]);
	const [studentLoading, setStudentLoading] = useState(true);
	const [studentError, setStudentError] = useState("");
	const [studentReloadKey, setStudentReloadKey] = useState(0);

	useEffect(() => {
		const socket = getPublicSdgSocket();
		if (!socket) return;
		const refresh = () => setReloadKey((value) => value + 1);
		socket.on("sdg:published", refresh);
		socket.on("sdg:archived", refresh);
		return () => { socket.off("sdg:published", refresh); socket.off("sdg:archived", refresh); };
	}, []);

	useEffect(() => {
		let active = true;
		setLoading(true);
		setError("");
		Promise.allSettled([getSDGs(), getSDGStats()]).then(([goalsResult, statsResult]) => {
			if (!active) return;
			if (goalsResult.status === "fulfilled") setSdgs(goalsResult.value);
			else setError(getApiError(goalsResult.reason, "We couldn't load the published SDGs. Check your connection and try again."));
			if (statsResult.status === "fulfilled") setStats(statsResult.value);
		}).finally(() => { if (active) setLoading(false); });
		return () => { active = false; };
	}, [reloadKey]);

	useEffect(() => {
		let active = true;
		setImpactLoading(true);
		getPublicSummary().then((summary) => { if (active) setImpactSummary(summary); }).catch(() => { if (active) setImpactSummary(null); }).finally(() => { if (active) setImpactLoading(false); });
		return () => { active = false; };
	}, [reloadKey]);

	useEffect(() => {
		if (authLoading) return;
		if (!isStudent) {
			setStudentData(null); setProjects([]); setChallenges([]); setStudentLoading(false); setStudentError("");
			return;
		}
		let active = true;
		setStudentLoading(true); setStudentError("");
		Promise.allSettled([
			getDashboard("STUDENT"),
			getProjects({ status: "ACTIVE", limit: 12 }).then((result) => result.items),
			getChallenges({ status: "active", limit: 12 }).then((result) => result.items),
		]).then(([dashboardResult, projectsResult, challengesResult]) => {
			if (!active) return;
			const errors: unknown[] = [];
			if (dashboardResult.status === "fulfilled") setStudentData(dashboardResult.value); else errors.push(dashboardResult.reason);
			if (projectsResult.status === "fulfilled") setProjects(projectsResult.value); else errors.push(projectsResult.reason);
			if (challengesResult.status === "fulfilled") setChallenges(challengesResult.value); else errors.push(challengesResult.reason);
			if (errors.length > 0) setStudentError(getApiError(errors[0], "Some personalized SDG information could not be loaded."));
		}).finally(() => { if (active) setStudentLoading(false); });
		return () => { active = false; };
	}, [authLoading, isStudent, studentReloadKey]);

	const localizedSdgs = useMemo(() => sdgs.map((sdg) => localizeSDG(sdg, language)), [sdgs, language]);
	const filteredSdgs = useMemo(() => localizedSdgs.filter((sdg) => {
		if (category !== "All" && sdg.category !== category) return false;
		const query = search.trim().toLowerCase();
		const english = sdgs.find((item) => item.id === sdg.id);
		return !query || `${sdg.id} ${sdg.title} ${sdg.shortDescription} ${english?.title ?? ""} ${english?.shortDescription ?? ""} ${sdg.category ?? ""}`.toLowerCase().includes(query);
	}), [localizedSdgs, category, search]);
	const goalGridClass = isStudent
		? "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6"
		: "grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6 xl:grid-cols-9";

	const progressByGoal = useMemo(() => {
		const submitted = new Map<number, number>();
		const verified = new Map<number, number>();
		for (const activity of studentData?.activities ?? []) submitted.set(activity.sdgId, (submitted.get(activity.sdgId) ?? 0) + 1);
		for (const impact of studentData?.sdgImpact ?? []) {
			const number = Number(impact.name.match(/\d+/)?.[0]);
			if (Number.isInteger(number) && number >= 1 && number <= 17) verified.set(number, impact.value);
		}
		return { submitted, verified };
	}, [studentData]);

	const associatedGoals = useMemo(() => localizedSdgs.filter((sdg) => (progressByGoal.submitted.get(sdg.id) ?? 0) > 0 || (progressByGoal.verified.get(sdg.id) ?? 0) > 0), [localizedSdgs, progressByGoal]);
	const recentActivities = studentData?.activities.slice(0, 4) ?? [];
	const displayedProjects = projects.slice(0, 4);
	const displayedChallenges = challenges.slice(0, 4);

	const learnContent = <>
		<SdgBanner />
		<header className="mb-7 mt-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-black uppercase tracking-[.17em] text-[#568064]">{isStudent ? "Student learning · Learn SDGs" : "Public SDG overview"}</p><h1 className="mt-2 text-3xl font-black text-[#173526] sm:text-4xl">Explore all 17 goals</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-[#68776f]">The Sustainable Development Goals are a shared call to end poverty, protect the planet, and improve lives. Explore each goal and discover ways to contribute.</p></div><div className="flex flex-wrap items-center gap-2"><LanguageToggle language={language} onChange={setLanguage} /><SummaryPill icon={Target} value="17" label="Global goals" /><SummaryPill icon={CheckCircle2} value={loading ? "…" : String(stats?.totalGoals ?? "—")} label="Published" /></div></header>
		{language === "kn" && sdgs.some((sdg) => !sdg.kannadaContent?.title) && <p role="status" className="-mt-4 mb-5 text-xs text-[#718278]">Some SDG fields do not have Kannada translations yet, so they are shown in English.</p>}

		<div className="mb-6 rounded-2xl border border-[#dce7df] bg-white p-4 shadow-sm sm:p-5"><div className="flex flex-col gap-3 lg:flex-row"><label className="relative flex-1"><Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#849087]" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by goal number or name" aria-label="Search goals" className="h-12 w-full rounded-xl border border-[#d8e4dc] bg-[#fbfdfb] pl-11 pr-4 text-sm outline-none transition focus:border-[#74a980] focus:ring-4 focus:ring-[#74a980]/10" /></label><div className="flex flex-wrap gap-2" aria-label="Filter goals by category">{categories.map((item) => <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)} className={`rounded-full px-4 py-2.5 text-xs font-extrabold transition ${category === item ? "bg-[#0f5132] text-white" : "bg-[#f0f5f1] text-[#506157] hover:bg-[#e4f0e7]"}`}>{item === "All" ? "All goals" : item}</button>)}</div></div></div>

		<section aria-labelledby="all-goals-title"><div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><h2 id="all-goals-title" className="text-xl font-black text-[#173526]">All Sustainable Development Goals</h2><p className="mt-1 text-sm text-[#738178]">{loading ? "Loading published goals…" : `${filteredSdgs.length} ${filteredSdgs.length === 1 ? "goal" : "goals"} shown`}</p></div><span className="text-xs font-semibold text-[#849087]">Select a goal to learn and take action</span></div>
			{error ? <div role="alert" className="rounded-2xl border border-[#f3cfd2] bg-white p-8 text-center"><p className="font-bold text-[#8e2c35]">{error}</p><button type="button" onClick={() => setReloadKey((value) => value + 1)} className="btn-secondary mt-4 inline-flex items-center gap-2"><RefreshCw size={15} />Retry</button></div> : loading ? <div className={goalGridClass}>{Array.from({ length: 12 }, (_, i) => <div key={i} className="aspect-square animate-pulse rounded-sm bg-white" />)}</div> : <div className={goalGridClass}>{filteredSdgs.map((sdg) => <GoalTile key={sdg.id} sdg={sdg} progress={{ submitted: progressByGoal.submitted.get(sdg.id) ?? 0, verified: progressByGoal.verified.get(sdg.id) ?? 0 }} />)}{category === "All" && !search && <div className="flex aspect-square items-center justify-center bg-[#f0f0f0] p-5"><GoalWheel size="clamp(80px, 12vw, 150px)" /></div>}</div>}
		</section>

		{isStudent ? <>
			{studentError && <div className="mt-8"><InlineNotice text={studentError} onRetry={() => setStudentReloadKey((value) => value + 1)} /></div>}
			<section className="mt-10" aria-labelledby="my-sdg-progress"><SectionHeading id="my-sdg-progress" icon={Target} title="My SDG Progress" subtitle="Your submitted activities and verified contributions by goal." action={<Link href="/dashboard" className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0f5132]">Full dashboard<ArrowRight size={14} /></Link>} />
				{studentLoading ? <LoadingRow /> : studentError && !studentData ? <InlineNotice text={studentError} onRetry={() => setStudentReloadKey((value) => value + 1)} /> : associatedGoals.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{associatedGoals.map((sdg) => <Link key={sdg.id} href={`/sdgs/${sdg.id}`} className="sustain-card sustain-card-hover flex items-center gap-3 p-4"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-lg font-black text-white" style={{ backgroundColor: sdg.color ?? goalColors[sdg.id - 1] }}>{sdg.id}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-extrabold text-[#30483b]">{sdg.title}</span><span className="mt-1 block text-xs text-[#718278]">{progressByGoal.submitted.get(sdg.id) ?? 0} submitted · {progressByGoal.verified.get(sdg.id) ?? 0} verified contributions</span></span><ArrowRight size={15} className="shrink-0 text-[#568064]" /></Link>)}</div> : <EmptyCard title="Your SDG journey starts here" text="Submit an activity or join a project to start tracking contributions to a goal." href="/sdgs/6" linkText="Explore a goal" />}
			</section>

			<div className="mt-10 grid gap-8 xl:grid-cols-2">
				<section aria-labelledby="recommended-projects"><SectionHeading id="recommended-projects" icon={FolderKanban} title="Recommended Projects" subtitle="Published projects currently open for participation." action={<Link href="/projects" className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0f5132]">Browse projects<ArrowRight size={14} /></Link>} />
					{studentLoading ? <LoadingRow /> : displayedProjects.length ? <div className="grid gap-3 sm:grid-cols-2">{displayedProjects.map((project) => <ProjectCard key={project.id} project={project} />)}</div> : <EmptyCard title="No active projects yet" text="Check back soon or explore goals to find a project idea to start." href="/projects" linkText="Explore projects" />}
				</section>
				<section aria-labelledby="related-challenges"><SectionHeading id="related-challenges" icon={Lightbulb} title="Related Challenges" subtitle="Active challenges connected to the Sustainable Development Goals." action={<Link href="/challenges" className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0f5132]">Browse challenges<ArrowRight size={14} /></Link>} />
					{studentLoading ? <LoadingRow /> : displayedChallenges.length ? <div className="space-y-3">{displayedChallenges.map((challenge) => <ChallengeCard key={challenge.id} challenge={challenge} />)}</div> : <EmptyCard title="No active challenges yet" text="New challenges will show here when they are published." href="/challenges" linkText="Explore challenges" />}
				</section>
			</div>

			<section className="mt-10" aria-labelledby="my-sdg-activities"><SectionHeading id="my-sdg-activities" icon={Activity} title="My Activities" subtitle="Your recent activity submissions and review status." action={<Link href="/dashboard#submissions" className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0f5132]">All submissions<ArrowRight size={14} /></Link>} />
				{studentLoading ? <LoadingRow /> : recentActivities.length ? <div className="grid gap-3 lg:grid-cols-2">{recentActivities.map((activity) => <ActivityCard key={activity.id} activity={activity} />)}</div> : <EmptyCard title="No activities submitted" text="Choose a goal, take a practical action, and submit evidence to track your contribution." href="/sdgs" linkText="Choose a goal" />}
			</section>
		</> : <PublicOverview sdgs={localizedSdgs} impact={impactSummary} loading={impactLoading} />}
	</>;
	return <section lang={language} className="min-h-screen bg-[#f7faf7] py-7 sm:py-10"><div className="page-container">{isStudent ? <div className="grid items-start gap-6 lg:grid-cols-[245px_minmax(0,1fr)]"><StudentSidebar name={studentData?.user?.name ?? user?.name ?? "Student"} onLogout={() => { void logout(); }} /><div className="min-w-0">{learnContent}</div></div> : learnContent}</div></section>;
}

function SdgBanner() {
	return <div className="rounded-[1.7rem] border border-[#e1edf2] bg-white px-5 py-7 shadow-sm sm:px-9 sm:py-9"><div className="mx-auto flex max-w-5xl flex-col items-center justify-center gap-5 text-center sm:flex-row sm:text-left"><UnitedNationsMark /><div className="flex flex-col items-center text-[#00a3d9] sm:items-start"><span className="text-3xl font-black leading-none tracking-[-.055em] sm:text-5xl">SUSTAINABLE</span><span className="mt-1 flex flex-wrap items-center justify-center gap-x-2 text-xl font-black leading-none tracking-[-.045em] sm:justify-start sm:text-4xl"><span>DEVELOPMENT</span><span className="inline-flex items-center gap-1">G<GoalWheel size="1.12em" />ALS</span></span><span className="mt-3 text-[10px] font-extrabold uppercase tracking-[.24em] text-[#668392]">17 goals · one shared future</span></div></div></div>;
}

function PublicOverview({ sdgs, impact, loading }: { sdgs: SDG[]; impact: Awaited<ReturnType<typeof getPublicSummary>> | null; loading: boolean }) {
	const featuredIds = [1, 6, 13, 17];
	const featured = featuredIds.map((id) => sdgs.find((sdg) => sdg.id === id)).filter((sdg): sdg is SDG => Boolean(sdg));
	const value = (number?: number) => loading ? "…" : typeof number === "number" ? number.toLocaleString() : "—";
	return <>
		<section className="mt-10" aria-labelledby="featured-goals"><div className="mb-4"><p className="text-xs font-black uppercase tracking-[.16em] text-[#789087]">Start exploring</p><h2 id="featured-goals" className="mt-1 text-2xl font-black text-[#173526]">Featured goals</h2><p className="mt-1 text-sm text-[#738178]">A few published goals to begin with. Open any goal to see its full information and related actions.</p></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{featured.map((sdg) => <FeaturedGoal key={sdg.id} sdg={sdg} />)}</div></section>
		<section className="mt-10" aria-labelledby="verified-impact"><div className="mb-4"><p className="text-xs font-black uppercase tracking-[.16em] text-[#789087]">Live platform data</p><h2 id="verified-impact" className="mt-1 text-2xl font-black text-[#173526]">Verified SDG impact</h2><p className="mt-1 text-sm text-[#738178]">Impact figures are read from verified activity and published project records.</p></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><ImpactStat icon={Target} label="SDGs with verified impact" value={value(impact?.sdgsCovered)} /><ImpactStat icon={CheckCircle2} label="Verified actions" value={value(impact?.verifiedActions)} /><ImpactStat icon={Lightbulb} label="Active challenges" value={value(impact?.activeChallenges)} /><ImpactStat icon={FolderKanban} label="Published impact projects" value={value(impact?.impactProjects)} /></div></section>
	</>;
}

function FeaturedGoal({ sdg }: { sdg: SDG }) { return <Link href={goalHref(sdg)} className="sustain-card sustain-card-hover flex items-start gap-3 p-4"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-lg font-black text-white" style={{ backgroundColor: sdg.color ?? goalColors[sdg.id - 1] }}>{sdg.id}</span><span className="min-w-0"><span className="block text-[10px] font-black uppercase tracking-wide text-[#789087]">{sdg.category}</span><span className="mt-1 block font-extrabold text-[#30483b]">{sdg.title}</span><span className="mt-1 block line-clamp-2 text-xs leading-5 text-[#718278]">{sdg.shortDescription}</span><span className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-[#0f5132]">Explore goal<ArrowRight size={13} /></span></span></Link>; }

function ImpactStat({ icon: Icon, label, value }: { icon: typeof Target; label: string; value: string }) { return <article className="rounded-2xl border border-[#dce7df] bg-white p-5 shadow-sm"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#edf6ef] text-[#0f5132]"><Icon size={18} /></span><p className="mt-4 text-2xl font-black text-[#173526]">{value}</p><p className="mt-1 text-xs font-semibold leading-5 text-[#718278]">{label}</p></article>; }

function UnitedNationsMark() {
	return <svg viewBox="0 0 100 100" role="img" aria-label="United Nations inspired globe emblem" className="h-[74px] w-[74px] shrink-0 text-[#00a3d9] sm:h-24 sm:w-24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="50" cy="49" r="28" /><ellipse cx="50" cy="49" rx="12" ry="28" /><ellipse cx="50" cy="49" rx="28" ry="11" /><path d="M24 42h52M24 56h52M50 21v56" /><path d="M35 80c-11-5-20-15-24-28m14 34C13 77 5 63 4 47m25 43C16 84 7 72 2 59M65 80c11-5 20-15 24-28M86 86c12-9 20-23 21-39M71 90c13-6 22-18 27-31" strokeWidth="3" strokeLinecap="round" /><path d="M50 18v-7m-4 0h8" strokeWidth="2.5" strokeLinecap="round" /></svg>;
}

function GoalWheel({ size = "72px" }: { size?: string }) {
	return <span aria-label="Sustainable Development Goals color wheel" role="img" className="inline-flex shrink-0 items-center justify-center rounded-full" style={{ width: size, height: size, background: "conic-gradient(#e5243b 0deg 21deg,#dda63a 21deg 42deg,#4c9f38 42deg 63deg,#c5192d 63deg 84deg,#ff3a21 84deg 105deg,#26bde2 105deg 126deg,#fcc30b 126deg 147deg,#a21942 147deg 168deg,#fd6925 168deg 189deg,#dd1367 189deg 210deg,#fd9d24 210deg 231deg,#bf8b2e 231deg 252deg,#3f7e44 252deg 273deg,#0a97d9 273deg 294deg,#56c02b 294deg 315deg,#00689d 315deg 336deg,#19486a 336deg 360deg)" }}><span className="h-[54%] w-[54%] rounded-full bg-white" /></span>;
}

function GoalTile({ sdg, progress }: { sdg: SDG; progress: { submitted: number; verified: number } }) {
	const color = sdg.color ?? goalColors[sdg.id - 1] ?? "#0f5132";
	return <Link href={goalHref(sdg)} className="group relative flex aspect-square flex-col overflow-hidden p-3 text-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#0f5132] sm:p-4" style={{ backgroundColor: color }} aria-label={`SDG ${sdg.id}: ${sdg.title}`}>
		<div className="flex items-start gap-2"><span className="text-3xl font-black leading-none tracking-tight sm:text-4xl">{sdg.id}</span><span className="line-clamp-3 pt-0.5 text-[10px] font-black uppercase leading-[1.15] sm:text-xs">{sdg.title}</span></div>
		<div className="flex flex-1 items-center justify-center"><GoalPictogram goal={sdg.id} /></div>
		<div className="mt-auto flex items-end justify-between gap-1"><span className="line-clamp-2 text-[9px] font-semibold leading-3 text-white/90 sm:text-[10px]">{sdg.shortDescription}</span><ArrowRight size={15} className="mb-0.5 shrink-0 transition group-hover:translate-x-1" /></div>
		{progress.submitted > 0 || progress.verified > 0 ? <span className="absolute right-2 top-2 rounded-full bg-white/95 px-2 py-1 text-[9px] font-black text-[#30483b]">{progress.verified > 0 ? `${progress.verified} verified` : `${progress.submitted} submitted`}</span> : null}
	</Link>;
}

function goalHref(sdg: SDG) { return `/sdgs/${sdg.id}`; }

function GoalPictogram({ goal }: { goal: number }) {
	const icons = [Users, Leaf, Heart, BookOpen, Users, Globe2, Lightbulb, TrendingUp, Target, Users, Globe2, Leaf, Globe2, Waves, Leaf, ShieldCheck, Users];
	const Icon = icons[goal - 1] ?? Target;
	return <Icon aria-hidden="true" size="clamp(38px, 5vw, 68px)" strokeWidth={1.8} className="drop-shadow-sm" />;
}

function SummaryPill({ icon: Icon, value, label }: { icon: typeof Target; value: string; label: string }) { return <div className="flex min-w-[105px] items-center gap-2 rounded-xl bg-white px-3 py-2 shadow-sm ring-1 ring-[#e2ebe4]"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#edf6ef] text-[#0f5132]"><Icon size={16} /></span><span><span className="block text-sm font-black text-[#173526]">{value}</span><span className="block text-[10px] text-[#718278]">{label}</span></span></div>; }

function LanguageToggle({ language, onChange }: { language: "en" | "kn"; onChange: (language: "en" | "kn") => void }) { return <div className="flex h-10 items-center gap-1 rounded-xl border border-[#dce7df] bg-white p-1" aria-label="Content language"><span className="px-2 text-[10px] font-bold text-[#718278]">Language</span><button type="button" onClick={() => onChange("en")} aria-pressed={language === "en"} className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${language === "en" ? "bg-[#0f5132] text-white" : "text-[#506157]"}`}>English</button><button type="button" onClick={() => onChange("kn")} aria-pressed={language === "kn"} className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${language === "kn" ? "bg-[#0f5132] text-white" : "text-[#506157]"}`}>ಕನ್ನಡ</button></div>; }

function SectionHeading({ id, icon: Icon, title, subtitle, action }: { id: string; icon: typeof Target; title: string; subtitle: string; action?: ReactNode }) { return <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div className="flex items-start gap-3"><span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-[#e8f5eb] text-[#0f5132]"><Icon size={18} /></span><span><h2 id={id} className="text-xl font-black text-[#173526]">{title}</h2><p className="mt-1 text-xs leading-5 text-[#738178]">{subtitle}</p></span></div>{action}</div>; }

function ProjectCard({ project }: { project: Project }) { const numbers = project.sdgNumbers?.length ? project.sdgNumbers : [project.sdgId]; return <article className="sustain-card flex flex-col p-4"><div className="flex flex-wrap gap-1.5">{numbers.slice(0, 3).map((number) => <Link key={number} href={`/sdgs/${number}`} className="rounded-full bg-[#edf6ef] px-2 py-1 text-[10px] font-black text-[#316143]">SDG {number}</Link>)}</div><h3 className="mt-3 line-clamp-2 font-extrabold text-[#30483b]">{project.title}</h3><p className="mt-2 line-clamp-3 flex-1 text-xs leading-5 text-[#718278]">{project.description}</p><div className="mt-4 flex items-center justify-between gap-2"><span className="text-[10px] font-semibold text-[#849087]">{project.participantCount ?? 0} participants</span><Link href={`/projects/${encodeURIComponent(project.id)}`} className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0f5132]">View &amp; join<ArrowRight size={13} /></Link></div></article>; }

function ChallengeCard({ challenge }: { challenge: Challenge }) { const numbers = challenge.sdgNumbers?.length ? challenge.sdgNumbers : [challenge.sdgId]; return <article className="sustain-card flex items-center gap-3 p-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fff5df] text-[#90631b]"><Lightbulb size={18} /></span><span className="min-w-0 flex-1"><Link href={`/challenges/${encodeURIComponent(challenge.id)}`} className="block truncate text-sm font-extrabold text-[#30483b] hover:text-[#0f5132]">{challenge.title}</Link><span className="mt-1 block truncate text-[11px] text-[#77857d]">{numbers.map((number) => `SDG ${number}`).join(" · ")} · {challenge.points} points</span></span><Link href={`/challenges/${encodeURIComponent(challenge.id)}`} aria-label={`Open ${challenge.title}`} className="rounded-lg bg-[#edf6ef] p-2 text-[#0f5132]"><ArrowRight size={15} /></Link></article>; }

function EmptyCard({ title, text, href, linkText }: { title: string; text: string; href: string; linkText: string }) { return <div className="sustain-card p-5"><h3 className="font-extrabold text-[#30483b]">{title}</h3><p className="mt-1 text-sm leading-6 text-[#718278]">{text}</p><Link href={href} className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-[#0f5132]">{linkText}<ArrowRight size={14} /></Link></div>; }
function InlineNotice({ text, onRetry }: { text: string; onRetry: () => void }) { return <div role="alert" className="sustain-card flex flex-wrap items-center justify-between gap-3 p-4 text-sm text-[#a52b36]">{text}<button type="button" onClick={onRetry} className="inline-flex items-center gap-1 font-bold text-[#0f5132]"><RefreshCw size={14} />Retry</button></div>; }
function LoadingRow() { return <div className="h-28 animate-pulse rounded-2xl border border-[#e1e9e3] bg-white" aria-label="Loading student data" />; }
