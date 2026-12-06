"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Lightbulb, Plus, RefreshCw, Target } from "lucide-react";
import { getSDG } from "../../../services/sdg.service";
import { getPublicSdgSocket } from "../../../lib/sdg-socket";
import { useAuth } from "../../../hooks/useAuth";
import { useSdgLanguage } from "../../../hooks/useSdgLanguage";
import StudentSidebar from "../../../components/dashboard/StudentSidebar";
import { localizeSDG } from "../../../lib/sdg-language";
import type { SDG } from "../../../types";
import ActivitySubmitModal from "../../../components/forms/ActivitySubmitModal";

export default function SDGDetailPage() {
	const params = useParams<{ id: string }>();
	const routeValue = String(params.id ?? "");
	const goalNumber = routeValue.match(/^(\d+)(?:-|$)/)?.[1] ?? routeValue;
	const id = Number(goalNumber);
	const [data, setData] = useState<SDG | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [retryKey, setRetryKey] = useState(0);
	const [showActivity, setShowActivity] = useState(false);
	const { language, setLanguage } = useSdgLanguage();
	const { user, isAuthenticated, logout } = useAuth();
	const isStudent = user?.role === "STUDENT";

	useEffect(() => {
		if (!Number.isInteger(id) || id < 1 || id > 17) {
			setError("This SDG number is not valid.");
			setLoading(false);
			return;
		}
		let active = true;
		setLoading(true);
		setError("");
		getSDG(id)
			.then((result) => { if (active) setData(result); })
			.catch(() => { if (active) { setData(null); setError("This SDG could not be loaded. Check your connection and try again."); } })
			.finally(() => { if (active) setLoading(false); });
		return () => { active = false; };
	}, [id, retryKey]);

	useEffect(() => {
		const socket = getPublicSdgSocket();
		if (!socket) return;
		const refreshGoal = (event: { id?: number }) => { if (event.id === id) setRetryKey((value) => value + 1); };
		socket.on("sdg:published", refreshGoal);
		socket.on("sdg:archived", refreshGoal);
		return () => { socket.off("sdg:published", refreshGoal); socket.off("sdg:archived", refreshGoal); };
	}, [id]);

	if (loading) return <section className="section bg-[#f7faf7]"><div className="page-container text-sm text-[#68776f]">Loading SDG…</div></section>;
	if (error || !data) return <section className="section bg-[#f7faf7]"><div className="page-container"><div role="alert" className="sustain-card p-6 text-sm text-[#a52b36]">{error || "SDG not found."}</div>{error && <button onClick={() => setRetryKey((value) => value + 1)} className="btn-secondary mt-4 inline-flex items-center gap-2"><RefreshCw size={15} />Try again</button>}<Link href="/sdgs" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#0f5132]"><ArrowLeft size={16} />Back to all goals</Link></div></section>;

	const content = localizeSDG(data, language);
	const actions = content.solutions?.length ? content.solutions : content.actions?.length ? content.actions : ["Learn about this goal", "Plan a local activity", "Share results with your community"];
	const color = data.color ?? "#0f5132";
	const detailSections: Array<[string, string[]]> = [
		["Real-world problems", content.problems ?? []], ["Relevant examples", content.examples ?? []],
		["Causes", content.causes ?? []], ["Affected groups", content.affectedGroups ?? []],
		["Consequences", content.consequences ?? []],
	];

	const detailContent = <>
		<div className="mb-5 flex flex-wrap items-center justify-between gap-3"><Link href="/sdgs" className="inline-flex items-center gap-2 text-sm font-bold text-[#0f5132]"><ArrowLeft size={16} />Back to all goals</Link><LanguageToggle language={language} onChange={setLanguage} /></div>
		{language === "kn" && !data.kannadaContent?.title && <p role="status" className="-mt-3 mb-5 text-xs text-[#718278]">Kannada content has not been added for this goal yet; English is shown.</p>}
		<header className="relative mb-7 overflow-hidden rounded-[2rem] bg-[#103f2b] p-6 text-white sm:p-10">
			{data.bannerImageUrl && <><img src={data.bannerImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-20" /><div className="absolute inset-0 bg-gradient-to-r from-[#103f2b] via-[#103f2b]/90 to-[#103f2b]/35" /></>}
			<div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border-[30px] border-white/5" />
			<div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
				<div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-2xl font-black text-white shadow-lg" style={{ backgroundColor: color }}>{data.id}</div>
				<div><div className="flex flex-wrap items-center gap-2"><span className="text-xs font-bold uppercase tracking-[0.16em] text-[#c7efce]">Sustainable Development Goal {data.id}</span>{data.category && <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold">{data.category}</span>}</div><h1 className="mt-2 text-3xl font-black leading-tight sm:text-4xl">{content.title}</h1><p className="mt-3 max-w-3xl text-sm leading-7 text-[#d1e3d7]">{content.shortDescription || content.description}</p></div>
			</div>
		</header>

		<div className="space-y-5">
			<div className="sustain-card p-6 sm:p-8"><div className="mb-3 flex items-center gap-2"><BookOpen size={19} className="text-[#0f5132]" /><h2 className="font-extrabold text-[#183829]">About this goal</h2></div><p className="whitespace-pre-line text-sm leading-7 text-[#596a60]">{content.overview || content.description || content.shortDescription}</p></div>
			{detailSections.some(([, items]) => items.length > 0) && <div className="grid gap-4 sm:grid-cols-2">{detailSections.map(([title, items]) => items.length ? <ContentList key={title} title={title} items={items} /> : null)}</div>}
			{content.whyItMatters && <div className="sustain-card p-6 sm:p-8"><div className="mb-3 flex items-center gap-2"><Lightbulb size={19} className="text-[#0f5132]" /><h2 className="font-extrabold text-[#183829]">Why this goal matters</h2></div><p className="whitespace-pre-line text-sm leading-7 text-[#596a60]">{content.whyItMatters}</p></div>}
			<div className="sustain-card p-6 sm:p-8"><div className="mb-5 flex items-center gap-2"><CheckCircle2 size={19} className="text-[#0f5132]" /><h2 className="font-extrabold text-[#183829]">Possible solutions and actions</h2></div><div className="grid gap-3 sm:grid-cols-2">{actions.map((action, index) => <div key={`${index}-${action}`} className="flex items-start gap-3 rounded-xl bg-[#f1f8f3] p-4"><CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#3e8b4e]" /><span className="text-sm font-semibold leading-6 text-[#43554b]">{action}</span></div>)}</div></div>
			{content.projectIdeas?.length ? <ContentList title="Student project ideas" items={content.projectIdeas} icon="idea" /> : <div className="sustain-card p-5"><h2 className="font-extrabold text-[#183829]">Student project ideas</h2><p className="mt-2 text-sm text-[#718278]">Project ideas for this goal are being prepared.</p></div>}
		</div>

		<section className="mt-9"><div className="mb-4"><p className="text-xs font-bold uppercase tracking-widest text-[#789087]">Explore ways to participate</p><h2 className="mt-1 text-2xl font-black text-[#153426]">Related opportunities</h2></div><div className="grid gap-5 lg:grid-cols-2">
			<RelatedList title="Related active challenges" items={data.relatedChallenges?.map((item) => ({ name: item.title, href: `/challenges/${encodeURIComponent(item.id)}` })) ?? []} empty="No active challenges are connected yet." />
			<RelatedList title="Related published impact projects" items={data.relatedProjects?.map((item) => ({ name: item.title, href: `/projects/${encodeURIComponent(item.id)}` })) ?? []} empty="No published projects are connected yet." />
		</div></section>

		<section className="mt-8 rounded-2xl bg-[#0f5132] p-6 text-white sm:p-8"><div className="flex flex-col justify-between gap-5 md:flex-row md:items-center"><div><p className="text-xs font-black uppercase tracking-[.16em] text-[#b9d9c0]">Take action</p><h2 className="mt-2 text-2xl font-black">Turn this goal into local impact</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-[#d1e3d7]">Join an eligible project or challenge, submit evidence of your work, and build verified progress.</p></div><div className="flex flex-wrap gap-2">{isAuthenticated ? <button onClick={() => setShowActivity(true)} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#0f5132]"><Plus size={16} />Submit an activity</button> : <Link href={`/login?next=${encodeURIComponent(`/sdgs/${data.id}`)}`} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#0f5132]">Sign in to participate<ArrowRight size={15} /></Link>}<Link href={`/challenges?sdg=${data.id}`} className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-3 text-sm font-bold text-white">Explore challenges<ArrowRight size={15} /></Link><Link href={`/projects?sdg=${data.id}`} className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-3 text-sm font-bold text-white">Explore projects<ArrowRight size={15} /></Link></div></div><div className="mt-6 max-w-xl"><div className="mb-2 flex justify-between gap-3 text-xs font-bold text-[#d1e3d7]"><span>Verified SustainX activity</span><span>{data.progress ?? 0}%</span></div><div className="h-2.5 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-[#8bd393]" style={{ width: `${Math.min(100, Math.max(0, data.progress ?? 0))}%` }} /></div><p className="mt-2 text-xs text-[#c1d9c8]">{data.completedActions ?? 0} verified of {data.totalActions ?? 0} submitted actions</p></div></section>

		<section className="mt-8 grid gap-5 lg:grid-cols-[.7fr_1.3fr]"><div className="sustain-card p-6"><div className="flex items-center gap-2"><Target size={20} className="text-[#0f5132]" /><h2 className="font-extrabold text-[#183829]">Official UN targets</h2></div><p className="mt-4 text-3xl font-black text-[#0f5132]">{typeof data.targetCount === "number" ? data.targetCount : "—"}</p>{content.targets?.length ? <ul className="mt-4 space-y-2">{content.targets.map((target, index) => <li key={`${index}-${target}`} className="text-sm leading-6 text-[#596a60]">{target}</li>)}</ul> : <p className="mt-2 text-sm text-[#718278]">Official targets for this goal.</p>}</div><div className="sustain-card p-6"><h2 className="font-extrabold text-[#183829]">Official UN references</h2>{content.references?.length ? <ul className="mt-3 space-y-2">{content.references.map((reference) => <li key={reference}><a href={reference} target="_blank" rel="noreferrer" className="break-all text-sm font-semibold text-[#0f5132] underline">{reference}</a></li>)}</ul> : <a href={`https://sdgs.un.org/goals/${data.id}`} target="_blank" rel="noreferrer" className="mt-3 inline-block break-all text-sm font-semibold text-[#0f5132] underline">United Nations Sustainable Development Goal {data.id}</a>}</div></section>

		<nav aria-label="Previous and next Sustainable Development Goals" className="mt-8 flex items-center justify-between gap-3"><div>{data.id > 1 ? <Link href={`/sdgs/${data.id - 1}`} className="inline-flex items-center gap-2 rounded-xl border border-[#d8e4dc] bg-white px-4 py-2.5 text-sm font-bold text-[#405349] hover:border-[#78ad84]"><ArrowLeft size={15} /><span><span className="block text-[10px] uppercase tracking-wide text-[#849087]">Previous Goal</span>SDG {data.id - 1}</span></Link> : <span />}</div><span className="hidden text-xs font-bold text-[#849087] sm:block">Goal {data.id} of 17</span><div>{data.id < 17 ? <Link href={`/sdgs/${data.id + 1}`} className="inline-flex items-center gap-2 rounded-xl border border-[#d8e4dc] bg-white px-4 py-2.5 text-right text-sm font-bold text-[#405349] hover:border-[#78ad84]"><span><span className="block text-[10px] uppercase tracking-wide text-[#849087]">Next Goal</span>SDG {data.id + 1}</span><ArrowRight size={15} /></Link> : <span />}</div></nav>
		{showActivity && <ActivitySubmitModal defaultSdgId={data.id} onClose={() => setShowActivity(false)} onCreated={() => {}} />}
	</>;
	return <section lang={language} className="section bg-[#f7faf7]"><div className="page-container">{isStudent ? <div className="grid items-start gap-6 lg:grid-cols-[245px_minmax(0,1fr)]"><StudentSidebar name={user?.name ?? "Student"} onLogout={() => { void logout(); }} /><div className="min-w-0">{detailContent}</div></div> : detailContent}</div></section>;
}

function RelatedList({ title, items, empty }: { title: string; items: Array<{ name: string; href: string }>; empty: string }) {
	return <div className="sustain-card p-6"><h2 className="font-extrabold text-[#183829]">{title}</h2><div className="mt-4 space-y-2">{items.length ? items.map((item) => <Link key={item.name} href={item.href} className="block rounded-xl bg-[#f2f8f4] px-4 py-3 text-sm font-bold text-[#405349] hover:text-[#0f5132]">{item.name}<ArrowRight size={14} className="float-right mt-0.5" /></Link>) : <p className="text-sm text-[#87938d]">{empty}</p>}</div></div>;
}

function ContentList({ title, items, icon }: { title: string; items: string[]; icon?: "idea" }) {
	const Icon = icon === "idea" ? Lightbulb : CheckCircle2;
	return <div className="sustain-card p-5"><h2 className="font-extrabold text-[#183829]">{title}</h2><ul className="mt-3 space-y-2">{items.map((item, index) => <li key={`${title}-${index}`} className="flex items-start gap-2 text-sm leading-6 text-[#596a60]"><Icon size={15} className="mt-1 shrink-0 text-[#3e8b4e]" />{item}</li>)}</ul></div>;
}

function LanguageToggle({ language, onChange }: { language: "en" | "kn"; onChange: (language: "en" | "kn") => void }) {
	return <div className="flex h-10 items-center gap-1 rounded-xl border border-[#dce7df] bg-white p-1" aria-label="Content language"><span className="px-2 text-[10px] font-bold text-[#718278]">Language</span><button type="button" onClick={() => onChange("en")} aria-pressed={language === "en"} className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${language === "en" ? "bg-[#0f5132] text-white" : "text-[#506157]"}`}>English</button><button type="button" onClick={() => onChange("kn")} aria-pressed={language === "kn"} className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${language === "kn" ? "bg-[#0f5132] text-white" : "text-[#506157]"}`}>ಕನ್ನಡ</button></div>;
}
