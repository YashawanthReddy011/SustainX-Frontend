"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Flag, Image as ImageIcon, RefreshCw, ShieldAlert, Trash2 } from "lucide-react";
import { adminError, getAdminChatReports, moderateAdminChatReport, type AdminChatReport } from "../../../lib/admin/admin.service";

export default function ChatModerationPage() {
	const [reports, setReports] = useState<AdminChatReport[]>([]);
	const [loading, setLoading] = useState(true);
	const [workingId, setWorkingId] = useState("");
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");

	const load = useCallback(async () => {
		setError("");
		try { setReports(await getAdminChatReports()); }
		catch (cause) { setError(adminError(cause, "Unable to load chat reports.")); }
		finally { setLoading(false); }
	}, []);
	useEffect(() => { void load(); }, [load]);

	async function moderate(report: AdminChatReport, action: "DISMISS" | "REMOVE_MESSAGE") {
		if (action === "REMOVE_MESSAGE" && !window.confirm("Remove this message from conversations?")) return;
		setWorkingId(report.id); setError(""); setNotice("");
		try {
			await moderateAdminChatReport(report.id, action);
			setReports((current) => current.filter((item) => item.id !== report.id));
			setNotice(action === "REMOVE_MESSAGE" ? "Message removed and report action recorded." : "Report dismissed.");
		} catch (cause) { setError(adminError(cause, "Unable to apply this moderation action.")); }
		finally { setWorkingId(""); }
	}

	return <section className="admin-content">
		<div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#668171]"><ShieldAlert size={15} />Community safety</p><h1 className="text-3xl font-black text-[#183529]">Chat moderation</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[#738178]">Review member reports and remove messages that violate community rules.</p></div><button onClick={() => { setLoading(true); void load(); }} className="flex items-center gap-2 rounded-xl border border-[#dfe8e2] bg-white px-4 py-2.5 text-sm font-bold text-[#355744]"><RefreshCw size={15} />Refresh</button></div>
		{error && <p role="alert" className="mb-5 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}
		{notice && <p role="status" className="mb-5 rounded-xl bg-[#eaf7ed] p-3 text-sm text-[#22623a]">{notice}</p>}
		{loading ? <div className="rounded-2xl border border-[#dfe8e2] bg-white p-8 text-sm text-[#738178]">Loading reports...</div> : reports.length === 0 ? <div className="rounded-2xl border border-[#dfe8e2] bg-white p-10 text-center"><CheckCircle2 size={32} className="mx-auto text-[#4c9a61]" /><h2 className="mt-3 font-black text-[#183529]">No open reports</h2><p className="mt-1 text-sm text-[#738178]">New chat reports will appear here for administrator review.</p></div> : <div className="space-y-4">{reports.map((report) => <article key={report.id} className="rounded-2xl border border-[#dfe8e2] bg-white p-5 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-4"><div><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#9b6a16]"><Flag size={14} />Reported message</div><p className="mt-2 text-xs text-[#839188]">{report.conversation} · {new Date(report.createdAt).toLocaleString()}</p></div><span className="rounded-full bg-[#fff5df] px-3 py-1 text-[11px] font-black text-[#946312]">Open</span></div><div className="mt-4 grid gap-4 lg:grid-cols-[1fr_280px]"><div><blockquote className="whitespace-pre-wrap break-words rounded-xl bg-[#f5f8f5] p-4 text-sm leading-6 text-[#405349]">{report.content || "[message unavailable]"}</blockquote>{report.attachmentUrl && <a href={report.attachmentUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-[#0f5132]"><ImageIcon size={15} />View attachment</a>}<div className="mt-4 rounded-xl border border-[#f0e6d1] bg-[#fffcf5] p-4"><p className="text-xs font-black uppercase text-[#8b6c35]">Report reason</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[#66583f]">{report.reason}</p></div></div><div className="rounded-xl border border-[#e6ece7] p-4 text-xs"><p className="font-black uppercase tracking-wide text-[#738178]">People</p><p className="mt-3 font-bold text-[#405349]">Message author</p><p>{report.author.name}</p><p className="text-[#87938c]">{report.author.email}</p><p className="mt-3 font-bold text-[#405349]">Reported by</p><p>{report.reporter.name}</p><p className="text-[#87938c]">{report.reporter.email}</p></div></div><div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-[#edf1ee] pt-4"><button onClick={() => void moderate(report, "DISMISS")} disabled={Boolean(workingId)} className="rounded-xl border border-[#dfe8e2] px-4 py-2 text-sm font-bold text-[#52645a] disabled:opacity-50">Dismiss report</button><button onClick={() => void moderate(report, "REMOVE_MESSAGE")} disabled={Boolean(workingId)} className="flex items-center gap-2 rounded-xl bg-[#a52b36] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{workingId === report.id ? <RefreshCw size={15} className="animate-spin" /> : <Trash2 size={15} />}Remove message</button></div></article>)}</div>}
	</section>;
}
