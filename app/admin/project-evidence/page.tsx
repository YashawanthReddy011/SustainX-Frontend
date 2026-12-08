"use client";

import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, ExternalLink, FileCheck2, RefreshCw, XCircle } from "lucide-react";
import DemoDataBadge from "../../../components/navigation/DemoDataBadge";
import { adminError, getAdminProjectEvidence, reviewAdminProjectEvidence, type AdminProjectEvidence } from "../../../lib/admin/admin.service";

export default function ProjectEvidencePage() {
	const [items, setItems] = useState<AdminProjectEvidence[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");
	const [savingId, setSavingId] = useState("");
	const [comments, setComments] = useState<Record<string, string>>({});

	const load = useCallback(async () => {
		setLoading(true); setError("");
		try { setItems(await getAdminProjectEvidence({ status: "ALL" })); }
		catch (cause) { setError(adminError(cause, "Unable to load submitted project evidence.")); }
		finally { setLoading(false); }
	}, []);

	useEffect(() => { void load(); }, [load]);

	async function review(item: AdminProjectEvidence, status: "APPROVED" | "REJECTED") {
		setSavingId(item.id); setError(""); setNotice("");
		try {
			await reviewAdminProjectEvidence(item.id, status, comments[item.id] ?? "");
			setItems((current) => current.map((row) => row.id === item.id ? { ...row, status } : row));
			setNotice(status === "APPROVED" ? `Evidence for ${item.projectTitle} was verified.` : `Evidence for ${item.projectTitle} was returned for changes.`);
		} catch (cause) { setError(adminError(cause, "Unable to review this evidence.")); }
		finally { setSavingId(""); }
	}

	return <main className="admin-content"><div className="page-container">
		<div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-wider text-[#789087]">PROJECT ADMINISTRATION</p><h1 className="mt-2 text-3xl font-black text-[#183529]">Project evidence</h1><p className="mt-2 text-sm text-[#77847d]">Verify submitted work before it contributes to SustainX impact and rewards.</p></div><button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-[#d9e5dc] bg-white px-4 py-2.5 text-sm font-bold text-[#405349] disabled:opacity-60"><RefreshCw size={15} className={loading ? "animate-spin" : ""} />Refresh</button></div>
		<div className="admin-card mb-5 flex items-center gap-4 p-5"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e7f5ea] text-[#0f5132]"><FileCheck2 size={20} /></span><div><p className="text-2xl font-black text-[#183529]">{loading ? "…" : items.filter((item) => item.status === "PENDING").length}</p><p className="text-xs font-bold text-[#7b8881]">Pending evidence reviews</p></div></div>
		{error && <div role="alert" className="mb-4 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}<button type="button" onClick={() => void load()} className="ml-3 font-bold underline">Retry</button></div>}{notice && <p role="status" className="mb-4 rounded-xl bg-[#e8f5eb] p-3 text-sm text-[#28643a]">{notice}</p>}
        {loading ? <div className="admin-card p-6 text-sm text-[#7b8881]">Loading evidence submissions...</div> : !items.length ? <div className="admin-card p-10 text-center"><BadgeCheck size={28} className="mx-auto text-[#0f5132]" /><h2 className="mt-3 font-extrabold text-[#30483b]">No pending evidence</h2><p className="mt-1 text-sm text-[#7b8881]">New project submissions will appear here for verification.</p></div> : <div className="grid gap-5 xl:grid-cols-2">{items.map((item) => <article key={item.id} className="admin-card p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-wider text-[#789087]">{item.projectTitle}</p>{item.isDemo && <DemoDataBadge className="mt-1" /> }<h2 className="mt-2 text-lg font-black text-[#30483b]">Evidence submission</h2></div><span className="admin-status status-pending">{item.status.replaceAll("_", " ")}</span></div><p className="mt-3 text-sm leading-6 text-[#64736a]">{item.description}</p><div className="mt-4 grid gap-2 text-xs text-[#7b8881] sm:grid-cols-2"><p>Submitted by: <strong className="text-[#405349]">{item.submitterName}</strong></p><p>Submitted: <strong className="text-[#405349]">{formatDate(item.createdAt)}</strong></p>{item.sdgNumbers?.length ? <p className="sm:col-span-2">Goals: <strong className="text-[#405349]">{item.sdgNumbers.map((number) => `SDG ${number}`).join(" · ")}</strong></p> : null}</div><div className="mt-4 flex flex-wrap gap-2">{item.files?.map((file) => <a key={file.url} href={file.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-[#d9e5dc] px-3 py-2 text-xs font-bold text-[#0f5132]">View evidence <ExternalLink size={13} /></a>)}</div>{item.reviewComment && <p className="mt-4 rounded-lg bg-[#f5f8f6] p-3 text-xs text-[#64736a]">Review note: {item.reviewComment}</p>}{item.status === "PENDING" && <label className="mt-4 block text-xs font-bold text-[#58695f]">Review note<textarea value={comments[item.id] ?? ""} onChange={(event) => setComments((current) => ({ ...current, [item.id]: event.target.value }))} maxLength={1000} rows={2} className="mt-2 w-full rounded-xl border border-[#d9e5dc] bg-white p-3 text-sm font-normal" placeholder="Feedback for the submitter" /></label>}{item.status === "PENDING" && <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-[#e7ede8] pt-4"><button type="button" onClick={() => void review(item, "REJECTED")} disabled={savingId === item.id} className="inline-flex items-center gap-1.5 rounded-lg border border-[#edc4c7] px-3 py-2 text-xs font-bold text-[#a52b36] disabled:opacity-60"><XCircle size={14} />Request changes</button><button type="button" onClick={() => void review(item, "APPROVED")} disabled={savingId === item.id} className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f5132] px-3 py-2 text-xs font-bold text-white disabled:opacity-60"><BadgeCheck size={14} />Verify impact</button>{savingId === item.id && <span role="status" className="self-center text-xs text-[#718278]">Saving...</span>}</div>}</article>)}</div>}
	</div></main>;
}

function formatDate(value?: string) { if (!value) return "Not set"; const date = new Date(value); return Number.isNaN(date.getTime()) ? "Not set" : date.toLocaleString(); }
