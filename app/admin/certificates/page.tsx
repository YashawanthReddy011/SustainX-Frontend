"use client";

import { useEffect, useState } from "react";
import { Award, CheckCircle2, Clock3, XCircle } from "lucide-react";
import {
	adminError,
	getAdminCertificates,
	reviewAdminCertificate,
	type AdminCertificate,
} from "../../../lib/admin/admin.service";

const statuses = ["PENDING", "ACTIVE", "REJECTED", "REVOKED", "ALL"];

export default function AdminCertificatesPage() {
	const [items, setItems] = useState<AdminCertificate[]>([]);
	const [status, setStatus] = useState("PENDING");
	const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
	const [savingId, setSavingId] = useState("");
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");

	useEffect(() => {
		let active = true;
		setLoading(true);
		setError("");
		getAdminCertificates(status).then((certificates) => { if (active) setItems(certificates); })
			.catch((cause) => { if (active) setError(adminError(cause, "Unable to load certificate requests.")); })
			.finally(() => { if (active) setLoading(false); });
		return () => { active = false; };
	}, [status]);

	async function review(certificate: AdminCertificate, decision: "APPROVE" | "REJECT") {
		setSavingId(certificate.id);
		setError("");
		setNotice("");
		try {
			const updated = await reviewAdminCertificate(certificate.id, decision, reviewNotes[certificate.id] ?? "");
			setItems((current) => status === "ALL" ? current.map((item) => item.id === updated.id ? { ...item, ...updated } : item) : current.filter((item) => item.id !== updated.id));
			setNotice(`${certificate.title} ${decision === "APPROVE" ? "approved" : "rejected"}.`);
		} catch (cause) {
			setError(adminError(cause, "Unable to review this certificate."));
		} finally {
			setSavingId("");
		}
	}

	const pendingCount = items.filter((item) => item.status === "PENDING").length;

	return <main className="admin-content"><div className="page-container">
		<div className="mb-7"><p className="text-xs font-black uppercase tracking-wider text-[#789087]">ACHIEVEMENT REVIEW</p><h1 className="mt-2 text-3xl font-black text-[#183529]">Certificate Approval</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[#77847d]">Review certificates created after activity verification. Approved certificates appear in the student’s account and public verification page.</p></div>
		<div className="grid gap-4 sm:grid-cols-3"><Summary icon={Clock3} label="Pending in view" value={pendingCount} /><Summary icon={CheckCircle2} label="Approved in view" value={items.filter((item) => item.status === "ACTIVE").length} /><Summary icon={Award} label="Certificates in view" value={items.length} /></div>
		<div className="mt-6 flex flex-wrap gap-2" aria-label="Filter certificate requests by status">{statuses.map((option) => <button type="button" key={option} onClick={() => setStatus(option)} className={`rounded-full px-4 py-2 text-xs font-bold ${status === option ? "bg-[#0f5132] text-white" : "border border-[#d9e5dc] bg-white text-[#587064]"}`}>{option === "ALL" ? "All" : option.charAt(0) + option.slice(1).toLowerCase()}</button>)}</div>
		{error && <p role="alert" className="mt-4 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}
		{notice && <p role="status" className="mt-4 rounded-xl bg-[#e8f5eb] p-3 text-sm text-[#28643a]">{notice}</p>}
		{loading ? <div className="admin-card mt-5 p-6 text-sm text-[#7b8881]">Loading certificate requests…</div> : items.length === 0 ? <div className="admin-card mt-5 p-10 text-center"><Award size={30} className="mx-auto text-[#4c9a61]" /><h2 className="mt-3 font-black text-[#183529]">No certificates in this view</h2><p className="mt-1 text-sm text-[#738178]">New requests appear here after an activity is verified.</p></div> : <div className="mt-5 space-y-4">{items.map((certificate) => <article key={certificate.id} className="admin-card p-5 sm:p-6"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className={`admin-status ${certificate.status === "ACTIVE" ? "status-verified" : certificate.status === "REJECTED" || certificate.status === "REVOKED" ? "status-rejected" : "status-pending"}`}>{certificate.status}</span><span className="text-xs text-[#829087]">{certificate.certificateNumber}</span></div><h2 className="mt-3 text-lg font-black text-[#30483b]">{certificate.title}</h2><p className="mt-1 text-sm text-[#64736a]">Activity: {certificate.activityTitle}</p><p className="mt-3 text-xs text-[#7b8881]">Student: <strong className="text-[#405349]">{certificate.student}</strong>{certificate.email && <> · {certificate.email}</>} · Requested {new Date(certificate.createdAt ?? certificate.issuedAt).toLocaleDateString()}</p>{certificate.reviewNote && <p className="mt-3 rounded-lg bg-[#f5f8f5] p-3 text-xs text-[#64736a]">Review note: {certificate.reviewNote}</p>}</div>{certificate.status === "PENDING" && <div className="flex shrink-0 gap-2"><button type="button" disabled={savingId === certificate.id} onClick={() => void review(certificate, "REJECT")} className="admin-btn-danger"><XCircle size={15} />Reject</button><button type="button" disabled={savingId === certificate.id} onClick={() => void review(certificate, "APPROVE")} className="admin-btn-primary"><CheckCircle2 size={15} />Approve</button></div>}</div>{certificate.status === "PENDING" && <label className="mt-4 block text-xs font-bold text-[#58695f]">Review note (optional)<textarea value={reviewNotes[certificate.id] ?? ""} onChange={(event) => setReviewNotes((notes) => ({ ...notes, [certificate.id]: event.target.value }))} maxLength={1000} rows={2} className="mt-2 w-full rounded-xl border border-[#d9e5dc] bg-white p-3 text-sm font-normal" placeholder="Add a note for the student, especially when rejecting." /></label>}</article>)}</div>}
	</div></main>;
}

function Summary({ icon: Icon, label, value }: { icon: typeof Award; label: string; value: number }) {
	return <div className="admin-card p-5"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e7f5ea] text-[#0f5132]"><Icon size={18} /></div><div className="mt-4 text-2xl font-black text-[#183529]">{value.toLocaleString()}</div><p className="mt-1 text-xs font-bold text-[#7b8881]">{label}</p></div>;
}
