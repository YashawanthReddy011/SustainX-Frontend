"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarDays, CheckCircle2, Clock3, RefreshCw, Search, Target, Trophy, Users } from "lucide-react";
import type { Challenge } from "../../../types";
import { getApiError, getChallenges, joinChallenge } from "../../../services/platform.service";
import { useAuth } from "../../../hooks/useAuth";
import { useChallengeRealtime } from "../../../hooks/useChallengeRealtime";

type ChallengeState = "AVAILABLE" | "FULL" | "JOINED" | "IN_PROGRESS" | "PENDING_REVIEW" | "CHANGES_REQUESTED" | "REJECTED" | "COMPLETED" | "EXPIRED" | "UPCOMING" | "PAUSED";
const tabs: Array<{ id: string; label: string }> = [
	{ id: "ALL", label: "All" }, { id: "AVAILABLE", label: "Available" }, { id: "JOINED", label: "Joined" },
	{ id: "IN_PROGRESS", label: "In Progress" }, { id: "PENDING_REVIEW", label: "Pending Review" },
	{ id: "CHANGES_REQUESTED", label: "Changes Requested" }, { id: "REJECTED", label: "Rejected" },
	{ id: "COMPLETED", label: "Completed" }, { id: "EXPIRED", label: "Expired" }, { id: "PAUSED", label: "Paused" }, { id: "FULL", label: "Full" },
];

export default function MyChallengesPage() {
	const router = useRouter();
	const { user, isAuthenticated, loading: authLoading } = useAuth();
	const [items, setItems] = useState<Challenge[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");
	const [search, setSearch] = useState("");
	const [tab, setTab] = useState("ALL");
	const [workingId, setWorkingId] = useState("");
	const [retryKey, setRetryKey] = useState(0);

	const refresh = useCallback(async () => {
		if (!isAuthenticated || user?.role !== "STUDENT") return;
		setLoading(true);
		setError("");
		try {
			const [mine, available] = await Promise.all([
				getChallenges({ mine: true, page: 1, limit: 100, sort: "newest" }),
				getChallenges({ page: 1, limit: 100, sort: "newest" }),
			]);
			const byId = new Map<string, Challenge>();
			for (const challenge of available.items) byId.set(challenge.id, challenge);
			for (const challenge of mine.items) byId.set(challenge.id, { ...byId.get(challenge.id), ...challenge });
			setItems([...byId.values()]);
		} catch (cause) {
			setError(getApiError(cause, "Unable to load your challenges."));
		} finally {
			setLoading(false);
		}
	}, [isAuthenticated, user?.role]);

	useEffect(() => {
		if (authLoading) return;
		if (!isAuthenticated) {
			router.replace(`/login?portal=STUDENT&next=${encodeURIComponent("/challenges/mine")}`);
			return;
		}
		if (user?.role !== "STUDENT") {
			router.replace("/dashboard");
			return;
		}
		void refresh();
	}, [authLoading, isAuthenticated, user?.role, router, refresh, retryKey]);

	useChallengeRealtime(isAuthenticated, () => { setRetryKey((key) => key + 1); }, undefined);

	const classified = useMemo(() => items.map((challenge) => ({ challenge, state: getChallengeState(challenge) })), [items]);
	const counts = useMemo(() => Object.fromEntries(tabs.map(({ id }) => [id, id === "ALL" ? items.length : classified.filter((item) => item.state === id).length])), [classified, items.length]);
	const visible = classified.filter(({ challenge, state }) => {
		if (tab !== "ALL" && state !== tab) return false;
		const text = `${challenge.title} ${challenge.description} ${challenge.category ?? ""}`.toLowerCase();
		return !search.trim() || text.includes(search.trim().toLowerCase());
	});

	async function onJoin(challenge: Challenge) {
		setWorkingId(challenge.id);
		setError("");
		try {
			const result = await joinChallenge(challenge.id);
			setNotice(result.message || "Your participation has been registered.");
			await refresh();
		} catch (cause) {
			setError(getApiError(cause, "Unable to join this challenge."));
		} finally {
			setWorkingId("");
		}
	}

	if (authLoading || (!isAuthenticated && loading)) return <section className="section bg-[#f7faf7]"><div className="page-container text-sm text-[#68776f]" role="status">Loading your challenges…</div></section>;

	return <section className="section bg-[#f7faf7]"><div className="page-container">
		<header className="relative mb-7 overflow-hidden rounded-[2rem] bg-[#103f2b] px-6 py-8 text-white sm:px-10 sm:py-10"><div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border-[28px] border-white/5" /><div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#c7efce]"><Target size={14} />Student dashboard</div><h1 className="mt-4 text-3xl font-black sm:text-4xl">My Challenges</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[#d1e3d7]">Join sustainability activities, track your own progress and see what still needs review.</p></div><label className="relative block w-full sm:w-72"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#829187]" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search challenges" aria-label="Search challenges" className="h-11 w-full rounded-xl bg-white pl-10 pr-3 text-sm text-[#173526] outline-none placeholder:text-[#89958e]" /></label></div></header>

		{notice && <div role="status" className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-[#cfe4d4] bg-[#eff8f1] p-3 text-sm text-[#285c36]">{notice}<button type="button" onClick={() => setNotice("")} className="font-bold underline">Dismiss</button></div>}
		{error && <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f1d1d3] bg-white p-3 text-sm text-[#9b343b]">{error}<button type="button" onClick={() => setRetryKey((key) => key + 1)} className="inline-flex items-center gap-1 font-bold"><RefreshCw size={14} />Retry</button></div>}

		<div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
			<Summary icon={Trophy} label="Available" value={counts.AVAILABLE ?? 0} />
			<Summary icon={Users} label="Joined" value={counts.JOINED ?? 0} />
			<Summary icon={Clock3} label="Pending verification" value={counts.PENDING_REVIEW ?? 0} />
			<Summary icon={CheckCircle2} label="Completed" value={counts.COMPLETED ?? 0} />
		</div>

		<div className="sustain-card mb-5 overflow-hidden"><div role="tablist" aria-label="Filter my challenges" className="flex gap-1 overflow-x-auto p-2">{tabs.map((item) => <button key={item.id} role="tab" aria-selected={tab === item.id} onClick={() => setTab(item.id)} className={`whitespace-nowrap rounded-xl px-3 py-2.5 text-xs font-extrabold transition ${tab === item.id ? "bg-[#0f5132] text-white" : "text-[#607267] hover:bg-[#f1f7f2]"}`}>{item.label}<span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] ${tab === item.id ? "bg-white/15" : "bg-[#edf3ee]"}`}>{counts[item.id] ?? 0}</span></button>)}</div></div>

		<div className="mb-4 flex items-end justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-widest text-[#789087]">YOUR PARTICIPATION</p><h2 className="mt-1 text-2xl font-black text-[#153426]">{tabs.find((item) => item.id === tab)?.label ?? "Challenges"}</h2><p className="mt-1 text-sm text-[#738178]">{loading ? "Loading challenges…" : `${visible.length} ${visible.length === 1 ? "challenge" : "challenges"}`}</p></div><button type="button" onClick={() => setRetryKey((key) => key + 1)} className="btn-secondary inline-flex items-center gap-2"><RefreshCw size={14} />Refresh</button></div>

		{loading ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <div key={index} className="h-72 animate-pulse rounded-2xl border border-[#e1e9e3] bg-white" />)}</div> : visible.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{visible.map(({ challenge, state }) => <ChallengeCard key={challenge.id} challenge={challenge} state={state} working={workingId === challenge.id} onJoin={() => void onJoin(challenge)} />)}</div> : <div className="rounded-2xl border border-dashed border-[#cad9cd] bg-white px-6 py-12 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#edf6ef] text-[#0f5132]"><Target size={21} /></div><h3 className="mt-4 text-lg font-black text-[#173526]">No challenges in this view</h3><p className="mt-2 text-sm text-[#718278]">Join an available challenge or choose a different tab.</p><Link href="/challenges" className="btn-primary mt-5 inline-flex">Explore challenges<ArrowRight size={15} /></Link></div>}
	</div></section>;
}

function getChallengeState(challenge: Challenge): ChallengeState {
	const completed = challenge.myParticipationStatus === "COMPLETED" || (challenge.myProgress?.completionPercent ?? 0) >= 100;
	if (completed) return "COMPLETED";
	const latest = challenge.mySubmissions?.[0];
	if (latest?.status === "NEEDS_INFO") return "CHANGES_REQUESTED";
	if (latest?.status === "PENDING") return "PENDING_REVIEW";
	if (latest?.status === "REJECTED") return "REJECTED";
	if (challenge.computedStatus === "PAUSED") return "PAUSED";
	if (challenge.computedStatus === "COMPLETED" || challenge.status === "COMPLETED") return "EXPIRED";
	if (challenge.computedStatus === "UPCOMING") return "UPCOMING";
	if (challenge.myParticipationStatus === "IN_PROGRESS" || (challenge.myProgress?.verified ?? 0) > 0) return "IN_PROGRESS";
	if (challenge.joined) return "JOINED";
	if (challenge.computedStatus === "ACTIVE" && challenge.isFull) return "FULL";
	return challenge.computedStatus === "ACTIVE" ? "AVAILABLE" : "EXPIRED";
}

function ChallengeCard({ challenge, state, working, onJoin }: { challenge: Challenge; state: ChallengeState; working: boolean; onJoin: () => void }) {
	const progress = Math.max(0, Math.min(100, challenge.myProgress?.completionPercent ?? 0));
	const latest = challenge.mySubmissions?.[0];
	const workspace = `/challenges/${encodeURIComponent(challenge.id)}/workspace`;
	const statusLabel = state === "PENDING_REVIEW" ? "Awaiting admin review" : state === "CHANGES_REQUESTED" ? "Changes requested" : state === "REJECTED" ? "Submission rejected" : state === "EXPIRED" ? "Challenge closed" : state.replaceAll("_", " ").toLowerCase();
	return <article className="sustain-card flex min-w-0 flex-col overflow-hidden"><div className="relative h-36 overflow-hidden bg-gradient-to-br from-[#0b4b3b] via-[#2c8e74] to-[#70bd79]">{challenge.coverImageUrl ? <img src={challenge.coverImageUrl} alt={challenge.title} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-white/90"><Trophy size={38} strokeWidth={1.4} /></div>}<span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-black uppercase text-[#245638]">{statusLabel}</span><span className="absolute right-3 top-3 rounded-full bg-[#fff5df] px-2.5 py-1 text-[10px] font-black text-[#8b641d]">{challenge.points} pts</span></div><div className="flex flex-1 flex-col p-5"><div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#74847a]"><span>{challenge.category ?? "Sustainability"} · SDG {challenge.sdgId}</span><span className="inline-flex items-center gap-1"><Users size={12} />{challenge.participants ?? 0}</span></div><h3 className="mt-2 text-lg font-black text-[#173526]">{challenge.title}</h3><p className="mt-2 line-clamp-2 flex-1 text-sm leading-6 text-[#68776f]">{challenge.description}</p><p className="mt-3 flex items-center gap-1.5 text-xs text-[#718278]"><CalendarDays size={14} />Deadline {formatDate(challenge.endDate ?? challenge.deadline)}</p>{challenge.joined && <div className="mt-4"><div className="flex justify-between text-[11px] font-bold text-[#718278]"><span>Verified completion</span><span>{progress}%</span></div><div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#e3ece5]"><div className="h-full rounded-full bg-[#4f9957]" style={{ width: `${progress}%` }} /></div></div>}{latest?.reviewNote && <p className="mt-3 line-clamp-2 rounded-lg bg-[#fff7e8] p-2.5 text-xs text-[#765723]">Admin feedback: {latest.reviewNote}</p>}
		<div className="mt-5">{state === "AVAILABLE" ? <button type="button" onClick={onJoin} disabled={working} className="btn-primary w-full justify-center">{working ? "Joining…" : "Join challenge"}<ArrowRight size={15} /></button> : state === "PENDING_REVIEW" ? <Link href={`${workspace}#submission`} className="btn-secondary w-full justify-center">View submission<Clock3 size={15} /></Link> : state === "CHANGES_REQUESTED" ? <Link href={`${workspace}#submission`} className="btn-primary w-full justify-center">Edit and resubmit<ArrowRight size={15} /></Link> : state === "REJECTED" ? <Link href={`${workspace}#submission`} className="btn-secondary w-full justify-center">View rejection reason<ArrowRight size={15} /></Link> : state === "COMPLETED" ? <div className="rounded-xl bg-[#edf6ef] p-3 text-center text-xs font-bold text-[#285d37]">Completed · {challenge.challengePointsEarned ?? 0} points earned</div> : state === "EXPIRED" ? <div className="rounded-xl bg-[#f3f5f3] p-3 text-center text-xs font-bold text-[#68776f]">Challenge closed</div> : state === "PAUSED" ? <Link href={workspace} className="btn-secondary w-full justify-center">Challenge paused · View status</Link> : state === "FULL" ? <div className="rounded-xl bg-[#f3f5f3] p-3 text-center text-xs font-bold text-[#68776f]">Participant limit reached</div> : state === "UPCOMING" ? <div className="rounded-xl bg-[#f1f5fb] p-3 text-center text-xs font-bold text-[#4b6386]">Opens {formatDate(challenge.startDate)}</div> : <Link href={workspace} className="btn-primary w-full justify-center">{state === "IN_PROGRESS" ? "Continue challenge" : "Start challenge"}<ArrowRight size={15} /></Link>}</div>
		</div></article>;
}

function Summary({ icon: Icon, label, value }: { icon: typeof Trophy; label: string; value: number }) {
	return <article className="sustain-card p-4"><div className="flex items-center justify-between"><p className="text-xs font-bold text-[#718278]">{label}</p><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#edf6ef] text-[#0f5132]"><Icon size={17} /></span></div><p className="mt-3 text-2xl font-black text-[#173526]">{value.toLocaleString()}</p></article>;
}

function formatDate(value?: string) {
	if (!value) return "not set";
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? "not set" : date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}
