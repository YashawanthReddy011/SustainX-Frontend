"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, CheckCircle2, Clock3, MapPin, ThumbsUp } from "lucide-react";
import { useAuth } from "../../../../hooks/useAuth";
import { addReporterInformation, getApiError, getCommunityReport, toggleReportUpvote } from "../../../../services/platform.service";
import type { CommunityReport } from "../../../../types";
import DemoDataBadge from "../../../../components/navigation/DemoDataBadge";

export default function CommunityReportDetailsPage() {
	const params = useParams<{ id: string }>();
	const { isAuthenticated } = useAuth();
	const [report, setReport] = useState<CommunityReport | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [description, setDescription] = useState("");
	const [additionalInformation, setAdditionalInformation] = useState("");
	const [working, setWorking] = useState(false);
	const [notice, setNotice] = useState("");
	const [photosUnavailable, setPhotosUnavailable] = useState(false);

	useEffect(() => {
		let active = true;
		setPhotosUnavailable(new URLSearchParams(window.location.search).get("photosUnavailable") === "1");
		getCommunityReport(params.id).then((value) => { if (active) { setReport(value); setDescription(value.description); } }).catch((cause) => { if (active) setError(getApiError(cause, "Unable to load this report.")); }).finally(() => { if (active) setLoading(false); });
		return () => { active = false; };
	}, [params.id]);

	async function supportReport() {
		if (!report || !isAuthenticated || !["APPROVED", "UNDER_INVESTIGATION", "RESOLVED"].includes(report.status)) return;
		setWorking(true); setError("");
		try { const result = await toggleReportUpvote(report.id); setReport((current) => current ? { ...current, ...result } : current); }
		catch (cause) { setError(getApiError(cause, "Unable to support this report.")); }
		finally { setWorking(false); }
	}

	async function submitReporterInformation(event: FormEvent<HTMLFormElement>) {
		event.preventDefault(); if (!report || description.trim().length < 10 || additionalInformation.trim().length < 5) return;
		setWorking(true); setError("");
		try { setReport(await addReporterInformation(report.id, description.trim(), additionalInformation.trim())); setAdditionalInformation(""); setNotice("Your information was sent to the reviewer."); }
		catch (cause) { setError(getApiError(cause, "Unable to submit the requested information.")); }
		finally { setWorking(false); }
	}

	if (loading) return <section className="section"><div className="page-container text-sm text-[#68776f]" role="status">Loading report...</div></section>;
	if (error && !report) return <section className="section"><div className="page-container"><p role="alert" className="sustain-card p-6 text-sm text-[#a52b36]">{error}</p><Link href="/community" className="btn-secondary mt-4">Back to Community</Link></div></section>;
	if (!report) return <section className="section"><div className="page-container">Report not found.</div></section>;

	return <section className="section bg-[#f7faf7]"><div className="page-container max-w-5xl"><Link href="/community" className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-[#0f5132]"><ArrowLeft size={16} />Back to Community reports</Link>{error && <p role="alert" className="mb-4 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}{notice && <p role="status" className="mb-4 rounded-xl bg-[#e8f5eb] p-3 text-sm text-[#28643a]">{notice}</p>}{photosUnavailable && <p role="status" className="mb-4 rounded-xl bg-[#fff8eb] p-3 text-sm text-[#745b2d]">Your report was submitted, but some or all selected photos could not be attached because image storage is unavailable.</p>}
		<div className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]"><article className="sustain-card p-6 sm:p-8"><div className="flex flex-wrap items-center gap-2"><Status status={report.status} />{report.isDemo && <DemoDataBadge /> }<span className="badge badge-blue">{report.category}</span></div><h1 className="mt-4 text-3xl font-black text-[#173526]">{report.title}</h1><p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-[#58685e]">{report.description}</p><p className="mt-5 flex items-center gap-2 text-sm text-[#718078]"><MapPin size={16} />{report.location}</p>{report.createdAt && <p className="mt-2 text-xs text-[#87938c]">Submitted {new Date(report.createdAt).toLocaleString()}</p>}
			{report.imageUrls?.length ? <div className="mt-6 grid gap-3 sm:grid-cols-2">{report.imageUrls.map((url) => <a key={url} href={url} target="_blank" rel="noreferrer"><img src={url} alt="Report evidence available to the reporter and reviewers" className="h-48 w-full rounded-xl object-cover" /></a>)}</div> : null}
			<div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#e7eee9] pt-4"><span className="text-xs text-[#87938c]">{report.upvotes ?? 0} community supports</span>{["APPROVED", "UNDER_INVESTIGATION", "RESOLVED"].includes(report.status) ? isAuthenticated ? <button type="button" onClick={() => void supportReport()} disabled={working} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold ${report.upvoted ? "bg-[#e7f5ea] text-[#0f5132]" : "border border-[#d9e5dc] text-[#65736c]"}`}><ThumbsUp size={15} />{report.upvoted ? "Supported" : "Support this report"}</button> : <span className="text-sm text-[#748179]">Sign in to support this report.</span> : <span className="text-xs text-[#748179]">Support opens after report approval.</span>}</div>
		</article>
		<aside className="space-y-6"><section className="sustain-card p-6"><div className="mb-4 flex items-center gap-2"><Clock3 size={19} className="text-[#0f5132]" /><h2 className="font-extrabold text-[#173526]">Report timeline</h2></div>{report.statusHistory?.length ? <div className="space-y-4">{report.statusHistory.map((entry, index) => <div key={`${entry.createdAt}-${index}`} className="border-l-2 border-[#b8d8c0] py-1 pl-4"><p className="text-sm font-bold text-[#405349]">{labelStatus(entry.status)}</p><p className="mt-1 text-[11px] text-[#87938c]">{entry.changedByName ?? "Community member"} · {new Date(entry.createdAt).toLocaleString()}</p>{entry.note && <p className="mt-2 text-xs leading-5 text-[#68776f]">{entry.note}</p>}</div>)}</div> : <p className="border-l-2 border-[#b8d8c0] py-1 pl-4 text-sm font-bold text-[#405349]">{labelStatus(report.status)} · Current status</p>}
			{report.updates?.length ? <div className="mt-5 border-t border-[#e7eee9] pt-4"><p className="mb-2 text-xs font-bold uppercase text-[#718078]">Investigation updates</p>{report.updates.map((entry) => <div key={entry.id} className="border-t border-[#edf1ee] py-2 first:border-0"><p className="text-[11px] text-[#87938c]">{entry.status ? `${labelStatus(entry.status)} · ` : ""}{new Date(entry.createdAt).toLocaleString()}</p><p className="mt-1 whitespace-pre-wrap text-sm text-[#53635a]">{entry.message}</p></div>)}</div> : null}
			{report.resolutionDetails && <div className="mt-5 rounded-xl bg-[#f1f8f3] p-4"><p className="text-xs font-bold uppercase text-[#718078]">Verified resolution</p><p className="mt-2 whitespace-pre-wrap text-sm text-[#53635a]">{report.resolutionDetails}</p>{report.resolutionEvidenceUrl && <a href={report.resolutionEvidenceUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm font-bold text-[#0f5132] underline">View public resolution evidence</a>}</div>}</section>
			{report.sdgNumbers?.length ? <section className="sustain-card p-6"><h2 className="font-extrabold text-[#173526]">Related Sustainable Development Goals</h2><div className="mt-3 flex flex-wrap gap-2">{report.sdgNumbers.map((number) => <Link key={number} href={`/sdgs/${number}`} className="badge badge-green hover:underline">SDG {number}</Link>)}</div><div className="mt-4 flex flex-wrap gap-3 text-xs font-bold text-[#0f5132]"><Link href={`/challenges?sdg=${report.sdgNumbers[0]}`}>Find related challenges →</Link><Link href={`/projects?sdg=${report.sdgNumbers[0]}&create=1`}>Start an impact project →</Link></div></section> : null}
		</aside></div>
		{report.relatedProjectIds?.length || report.relatedChallengeIds?.length ? <section className="sustain-card mt-6 p-6"><h2 className="font-extrabold text-[#173526]">Community response links</h2><div className="mt-3 flex flex-wrap gap-3">{report.relatedProjectIds?.map((id) => <Link key={id} href={`/projects/${encodeURIComponent(id)}`} className="rounded-xl border border-[#d9e5dc] bg-white px-4 py-2 text-sm font-bold text-[#0f5132]">Explore related project</Link>)}{report.relatedChallengeIds?.map((id) => <Link key={id} href={`/challenges/${encodeURIComponent(id)}`} className="rounded-xl border border-[#d9e5dc] bg-white px-4 py-2 text-sm font-bold text-[#0f5132]">Explore related challenge</Link>)}</div></section> : null}
		{isAuthenticated && report.status === "NEEDS_INFO" && <section className="sustain-card mt-6 p-6"><h2 className="font-extrabold text-[#173526]">Additional information requested</h2><p className="mt-2 text-sm text-[#718078]">Update your report details and tell the reviewer what you added. It returns to review after you send it.</p><form onSubmit={submitReporterInformation} className="mt-4 space-y-3"><label className="block text-sm font-bold text-[#405349]">Updated report description<textarea required minLength={10} maxLength={2000} rows={4} value={description} onChange={(event) => setDescription(event.target.value)} className="mt-2 w-full rounded-xl border border-[#d9e5dc] p-3 text-sm" /></label><label className="block text-sm font-bold text-[#405349]">Information added<textarea required minLength={5} maxLength={1500} rows={2} value={additionalInformation} onChange={(event) => setAdditionalInformation(event.target.value)} className="mt-2 w-full rounded-xl border border-[#d9e5dc] p-3 text-sm" /></label><button disabled={working} className="btn-primary">Send requested information</button></form></section>}
	</div></section>;
}

function labelStatus(status: string) { return status.toLowerCase().replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase()); }
function Status({ status }: { status: CommunityReport["status"] }) { const cls = status === "RESOLVED" ? "badge badge-green" : status === "APPROVED" ? "badge badge-blue" : status === "REJECTED" ? "badge badge-red" : "badge badge-yellow"; return <span className={cls}>{labelStatus(status)}</span>; }
