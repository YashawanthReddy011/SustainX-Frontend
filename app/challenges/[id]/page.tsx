"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, ClipboardCheck, FileCheck2, MessageCircle, RefreshCw, Target, Trophy, Users } from "lucide-react";
import type { Challenge } from "../../../types";
import { getApiError, getChallenge, joinChallenge, withdrawFromChallenge } from "../../../services/platform.service";
import { useAuth } from "../../../hooks/useAuth";
import { useChallengeRealtime } from "../../../hooks/useChallengeRealtime";
import { getSdgName } from "../../../lib/sdg-names";
import { getAdminPortalUrl } from "../../../lib/admin-portal";

export default function ChallengeDetailPage() {
	const { id } = useParams<{ id: string }>();
	const { user, isAuthenticated } = useAuth();
	const [challenge, setChallenge] = useState<Challenge | null>(null);
	const [loading, setLoading] = useState(true);
	const [working, setWorking] = useState(false);
	const [error, setError] = useState("");
	const [retryKey, setRetryKey] = useState(0);
	const [notice, setNotice] = useState("");
	const autoJoinAttempted = useRef(false);

	async function refreshChallenge() {
		const result = await getChallenge(id);
		setChallenge(result);
	}
	useChallengeRealtime(isAuthenticated, () => { void refreshChallenge(); }, id);

	useEffect(() => {
		let active = true;
		setLoading(true);
		setError("");
		getChallenge(id).then((item) => { if (active) setChallenge(item); }).catch((cause) => { if (active) setError(getApiError(cause, "Unable to load this challenge.")); }).finally(() => { if (active) setLoading(false); });
		return () => { active = false; };
	}, [id, retryKey]);

	async function join() {
		if (!challenge) return;
		if (user?.role !== "STUDENT") { setError("Use a student account to join this challenge."); return; }
		setWorking(true);
		setError("");
		try {
			const result = await joinChallenge(challenge.id);
			setNotice(result?.message || "Your participation has been registered. Open the workspace to start the challenge.");
			await refreshChallenge();
		}
		catch (cause) { setError(getApiError(cause, "Unable to join this challenge.")); }
		finally { setWorking(false); }
	}

	useEffect(() => {
		if (!isAuthenticated || user?.role !== "STUDENT" || !challenge || autoJoinAttempted.current) return;
		const url = new URL(window.location.href);
		if (url.searchParams.get("join") !== "1") return;
		autoJoinAttempted.current = true;
		url.searchParams.delete("join");
		window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
		if (user?.role === "STUDENT" && (challenge.computedStatus ?? challenge.status) === "ACTIVE" && !challenge.joined) void join();
	}, [isAuthenticated, user?.role, challenge]);

	async function withdraw() {
		if (!challenge) return;
		setWorking(true);
		setError("");
		try { await withdrawFromChallenge(challenge.id); await refreshChallenge(); }
		catch (cause) { setError(getApiError(cause, "Unable to withdraw from this challenge.")); }
		finally { setWorking(false); }
	}

	if (loading) return <section className="section bg-[#f7faf7]"><div className="page-container text-sm text-[#68776f]" role="status">Loading challenge…</div></section>;
	if (!challenge) return <section className="section bg-[#f7faf7]"><div className="page-container"><div role="alert" className="sustain-card p-6 text-sm text-[#a52b36]">{error || "Challenge not found."}</div>{error && <button onClick={() => setRetryKey((value) => value + 1)} className="btn-secondary mt-4 inline-flex items-center gap-2"><RefreshCw size={15} />Try again</button>}<Link href="/challenges" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#0f5132]"><ArrowLeft size={16} />Back to challenges</Link></div></section>;

	const sdgs = challenge.sdgNumbers?.length ? challenge.sdgNumbers : [challenge.sdgId];
	const progress = challenge.myProgress;
	const status = challenge.computedStatus ?? challenge.status ?? "ACTIVE";
	const latestSubmission = challenge.mySubmissions?.[0];
	const relatedProjectHref = `/projects?create=1&sdg=${challenge.sdgId}`;
	const publicChallengePath = `/challenges/${encodeURIComponent(challenge.slug || challenge.id)}`;
	const relatedProjects = challenge.relatedProjects?.length ? challenge.relatedProjects : challenge.relatedProject ? [challenge.relatedProject] : [];

	return <section className="section bg-[#f7faf7]"><div className="page-container max-w-5xl">
		<Link href="/challenges" className="mb-7 inline-flex items-center gap-2 text-sm font-bold text-[#0f5132]"><ArrowLeft size={16} />Back to challenges</Link>
		{error && <p role="alert" className="mb-5 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}
		{notice && <p role="status" className="mb-5 rounded-xl border border-[#cfe4d4] bg-[#eff8f1] p-3 text-sm text-[#285c36]">{notice}</p>}
		<header className="relative mb-6 overflow-hidden rounded-[2rem] bg-[#103f2b] text-white">{challenge.coverImageUrl ? <img src={challenge.coverImageUrl} alt={challenge.title} className="absolute inset-0 h-full w-full object-cover opacity-25" /> : null}<div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border-[30px] border-white/5" /><div className="relative p-6 sm:p-10"><div className="flex flex-wrap items-center justify-between gap-3"><span className={`rounded-full px-3 py-1 text-xs font-black uppercase tracking-wide ${status === "ACTIVE" ? "bg-[#dff2e3] text-[#255d37]" : status === "UPCOMING" ? "bg-[#e5efff] text-[#305f9b]" : status === "PAUSED" ? "bg-[#fff0d5] text-[#805916]" : "bg-white/15 text-white"}`}>{status.replaceAll("_", " ").toLowerCase()}</span><div className="flex items-center gap-2 text-sm text-[#d1e3d7]"><Users size={16} />{challenge.participants ?? 0}{challenge.maxParticipants ? ` / ${challenge.maxParticipants}` : ""} participants</div></div><div className="mt-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-[#c7efce]"><Trophy size={27} /></div><div className="mt-4 flex flex-wrap gap-2"><span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold">{categoryLabel(challenge.category)}</span><span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold">{difficultyLabel(challenge.difficulty)}</span><span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold">{challenge.durationDays ?? "—"} days</span></div><h1 className="mt-4 max-w-3xl text-3xl font-black leading-tight sm:text-4xl">{challenge.title}</h1><p className="mt-4 max-w-3xl whitespace-pre-wrap text-sm leading-7 text-[#d1e3d7] sm:text-base">{challenge.description}</p><div className="mt-5 flex flex-wrap gap-2">{sdgs.map((number) => <Link key={number} href={`/sdgs/${number}`} className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20">SDG {number}: {getSdgName(number)}</Link>)}</div></div></header>

		<div className="grid gap-5 lg:grid-cols-[1.1fr_.9fr]">
			<div className="space-y-5">
				<div className="sustain-card p-6 sm:p-8"><div className="mb-4 flex items-center gap-2"><Target size={19} className="text-[#0f5132]" /><h2 className="font-extrabold text-[#183829]">Objective and problem</h2></div><p className="text-xs font-black uppercase tracking-wider text-[#829088]">The problem</p><p className="mt-1 text-sm leading-6 text-[#52645a]">{challenge.description}</p>{challenge.objective && <><p className="mt-5 text-xs font-black uppercase tracking-wider text-[#829088]">Challenge objective</p><p className="mt-1 text-sm leading-6 text-[#52645a]">{challenge.objective}</p></>}</div>
				<div className="sustain-card p-6 sm:p-8"><div className="mb-5 flex items-center gap-2"><ClipboardCheck size={19} className="text-[#0f5132]" /><h2 className="font-extrabold text-[#183829]">Challenge instructions</h2></div>{challenge.objective && <p className="mb-4 rounded-xl bg-[#edf6ef] p-4 text-sm leading-6 text-[#405349]"><strong>Objective: </strong>{challenge.objective}</p>}{challenge.instructions?.length ? <ol className="space-y-3">{challenge.instructions.map((instruction, index) => <li key={`${index}-${instruction}`} className="flex gap-3 rounded-xl bg-[#f5f8f5] p-4"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e3f2e6] text-xs font-black text-[#0f5132]">{index + 1}</span><span className="text-sm leading-6 text-[#52645a]">{instruction}</span></li>)}</ol> : <p className="text-sm text-[#77847d]">Follow the challenge description and submit evidence of your work.</p>}{challenge.requirements?.length ? <><h3 className="mb-3 mt-7 text-sm font-extrabold text-[#183829]">Completion requirements</h3><ul className="space-y-2">{challenge.requirements.map((requirement) => <li key={requirement} className="flex items-start gap-2 text-sm leading-6 text-[#52645a]"><CheckCircle2 size={16} className="mt-1 shrink-0 text-[#49834f]" />{requirement}</li>)}</ul></> : null}{challenge.termsAndSafety && <div className="mt-6 rounded-xl border border-[#f1e8ce] bg-[#fffaf0] p-4"><h3 className="text-sm font-extrabold text-[#6e5627]">Terms and safety</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#78694b]">{challenge.termsAndSafety}</p></div>}</div>
				{challenge.tasks?.length ? <section className="sustain-card p-6 sm:p-8"><div className="mb-4"><h2 className="font-extrabold text-[#183829]">Daily activities</h2><p className="mt-1 text-xs text-[#718278]">Follow the configured activity list and record your progress in the student workspace.</p></div><ol className="space-y-3">{challenge.tasks.map((task, index) => <li key={task.id} className="flex gap-3 rounded-xl bg-[#f5f8f5] p-4"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e3f2e6] text-xs font-black text-[#0f5132]">{index + 1}</span><div><h3 className="text-sm font-extrabold text-[#30483b]">{task.title}</h3><p className="mt-1 text-sm leading-6 text-[#52645a]">{task.instructions}</p></div></li>)}</ol></section> : null}
				<div className="sustain-card p-6 sm:p-8"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-wider text-[#829088]">Your participation</p><h2 className="mt-1 text-lg font-extrabold text-[#183829]">Verified completion progress</h2></div><Target size={21} className="text-[#0f5132]" /></div>{!isAuthenticated ? <p className="mt-4 text-sm leading-6 text-[#718278]">Sign in and join this challenge to track submissions and progress.</p> : !challenge.joined ? <p className="mt-4 text-sm leading-6 text-[#718278]">Join the challenge to submit evidence and track verified progress.</p> : <><div className="mt-5 flex items-end justify-between gap-3"><p className="text-3xl font-black text-[#0f5132]">{progress?.completionPercent ?? 0}%</p><p className="text-right text-xs text-[#77847d]">{progress?.verified ?? 0} verified of {progress?.requiredSubmissions ?? challenge.requiredSubmissions ?? 1} required submissions</p></div><div className="mt-3 h-3 overflow-hidden rounded-full bg-[#e4ede7]"><div className="h-full rounded-full bg-[#4f9957] transition-all" style={{ width: `${Math.min(100, Math.max(0, progress?.completionPercent ?? 0))}%` }} /></div><div className="mt-4 grid grid-cols-2 gap-3"><ProgressMetric label="Submitted" value={progress?.submitted ?? 0} /><ProgressMetric label="Awaiting review" value={progress?.pending ?? 0} /></div></>}</div>
			</div>
			<aside className="space-y-5">
				<div className="sustain-card p-6 sm:p-7"><h2 className="font-extrabold text-[#183829]">Challenge details</h2><div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-1"><DetailMetric label="Category" value={categoryLabel(challenge.category)} /><DetailMetric label="Difficulty" value={difficultyLabel(challenge.difficulty)} /><DetailMetric label="Organizer" value={challenge.organizerName ?? "SustainX"} /><DetailMetric label="Evidence required" value={(challenge.evidenceType ?? "PHOTO_AND_DESCRIPTION").replaceAll("_", " ").toLowerCase()} /><DetailMetric label="Reward policy" value={`${challenge.points} points after admin approval`} /><DetailMetric label="Required submissions" value={String(challenge.requiredSubmissions ?? 1)} /><DetailMetric label="Starts" value={formatDate(challenge.startDate)} /><DetailMetric label="Ends" value={formatDate(challenge.endDate ?? challenge.deadline)} /><DetailMetric label="Participants" value={`${challenge.participants ?? 0}${challenge.maxParticipants ? ` / ${challenge.maxParticipants}` : ""}`} /></div></div>
				{relatedProjects.length > 0 && <div className="sustain-card overflow-hidden"><h2 className="px-6 pt-6 font-extrabold text-[#183829]">Related projects</h2><div className="divide-y divide-[#edf1ee] p-6 pt-3">{relatedProjects.map((project) => <article key={project.id} className="py-3 first:pt-0 last:pb-0">{project.imageUrl ? <img src={project.imageUrl} alt={project.title} className="mb-4 h-36 w-full rounded-xl object-cover" /> : null}<p className="text-sm font-bold text-[#405349]">{project.title}</p><p className="mt-1 line-clamp-3 text-xs leading-5 text-[#718278]">{project.description}</p><Link href={`/projects/${encodeURIComponent(project.id)}`} className="mt-3 inline-flex text-xs font-extrabold text-[#0f5132] hover:underline">Explore project <ArrowRight size={14} className="ml-1" /></Link></article>)}</div></div>}
				<div className="rounded-2xl bg-[#0f5132] p-6 text-white sm:p-7"><FileCheck2 size={24} /><h2 className="mt-4 text-xl font-black">Take your next step</h2><p className="mt-2 text-sm leading-6 text-[#c1d9c8]">Join this challenge, record your activities in your workspace, then submit evidence for admin verification.</p><div className="mt-5 grid gap-3">{challenge.joined ? <><Link href={`/challenges/${encodeURIComponent(challenge.id)}/workspace`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#0f5132]">{latestSubmission?.status === "PENDING" ? "View submission" : latestSubmission?.status === "NEEDS_INFO" ? "Edit and resubmit" : latestSubmission?.status === "REJECTED" ? "View review result" : latestSubmission?.status === "VERIFIED" && (progress?.completionPercent ?? 0) >= 100 ? "View completed challenge" : (progress?.completionPercent ?? 0) > 0 ? "Continue challenge" : "Start challenge"}<ArrowRight size={16} /></Link>{latestSubmission?.status === "VERIFIED" && (progress?.completionPercent ?? 0) >= 100 && <Link href="/certificates" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 px-4 py-3 text-sm font-bold text-white">View certificates<ArrowRight size={16} /></Link>}<Link href={`/chat?challengeId=${encodeURIComponent(challenge.id)}`} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 px-4 py-3 text-sm font-bold text-white"><MessageCircle size={16} />Open challenge discussion</Link>{status === "ACTIVE" && (progress?.completionPercent ?? 0) < 100 && latestSubmission?.status !== "PENDING" && <button onClick={() => void withdraw()} disabled={working} className="rounded-xl border border-white/20 px-4 py-3 text-sm font-bold text-white/80 hover:bg-white/10 disabled:opacity-60">{working ? "Updating participation…" : "Withdraw from challenge"}</button>}</> : isAuthenticated ? user?.role === "STUDENT" ? status === "ACTIVE" && !challenge.isFull ? <button onClick={() => void join()} disabled={working} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#0f5132] disabled:opacity-60">{working ? "Joining…" : "Join challenge"}<ArrowRight size={16} /></button> : <p className="rounded-xl bg-white/10 p-3 text-sm">{challenge.isFull ? "This challenge has reached its participant limit." : `This challenge is ${status.toLowerCase()} and is not accepting new participants.`}</p> : user?.role === "ADMIN" ? <a href={getAdminPortalUrl("challenges")} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#0f5132]">Open admin challenge management<ArrowRight size={16} /></a> : <p className="rounded-xl bg-white/10 p-3 text-sm">Only student accounts can join this challenge.</p> : status === "ACTIVE" && !challenge.isFull ? <Link href={`/login?portal=STUDENT&next=${encodeURIComponent(`${publicChallengePath}?join=1`)}`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#0f5132]">Log in to join this challenge<ArrowRight size={16} /></Link> : <p className="rounded-xl bg-white/10 p-3 text-sm">{challenge.isFull ? "This challenge has reached its participant limit." : `This challenge is ${status.toLowerCase()} and is not accepting new participants.`}</p>}{isAuthenticated && <Link href={relatedProjectHref} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 px-4 py-3 text-sm font-bold text-white">Create a related project<ArrowRight size={16} /></Link>}</div></div>
			</aside>
		</div>
	</div></section>;
}

function ProgressMetric({ label, value }: { label: string; value: number }) {
	return <div className="rounded-xl bg-[#f5f8f5] p-3"><p className="text-xs text-[#849087]">{label}</p><p className="mt-1 text-lg font-black text-[#173526]">{value.toLocaleString()}</p></div>;
}

function DetailMetric({ label, value }: { label: string; value: string }) {
	return <div className="flex items-start justify-between gap-3 border-b border-[#edf1ee] pb-3 last:border-0 last:pb-0"><p className="text-xs text-[#849087]">{label}</p><p className="text-right text-sm font-bold text-[#405349]">{value}</p></div>;
}

function formatDate(value?: string) {
	if (!value) return "Not set";
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? "Not set" : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function difficultyLabel(value?: string) {
	return value === "Easy" ? "Beginner" : value === "Medium" ? "Intermediate" : value === "Hard" ? "Advanced" : value ?? "Not set";
}

function categoryLabel(value?: string) {
	return value === "Water Conservation" ? "Water" : value ?? "Sustainability";
}
