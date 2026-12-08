"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock3, Eye, MapPin, RefreshCw, Search, X } from "lucide-react";
import DemoDataBadge from "../../../components/navigation/DemoDataBadge";
import { adminError, getAdminChallenges, getAdminCommunityReportStats, getAdminProjects, getAdminReports, reopenAdminReport, updateAdminReportLifecycle, type AdminChallenge, type AdminProject, type AdminReport } from "../../../lib/admin/admin.service";
import api from "../../../lib/admin/api";

const pageSize = 10;
const statuses = ["ALL", "PENDING_REVIEW", "NEEDS_INFO", "APPROVED", "UNDER_INVESTIGATION", "RESOLVED", "REJECTED"];
type ReviewStatus = Exclude<(AdminReport["status"]), "SUBMITTED" | "UNDER_REVIEW" | "INVESTIGATING">;

export default function ReportsPage() {
	const [reports, setReports] = useState<AdminReport[]>([]);
	const [projectOptions, setProjectOptions] = useState<AdminProject[]>([]);
	const [challengeOptions, setChallengeOptions] = useState<AdminChallenge[]>([]);
	const [pagination, setPagination] = useState({ page: 1, limit: pageSize, total: 0, totalPages: 0 });
	const [stats, setStats] = useState<{ total: number; pendingReview: number; needsInfo: number; approved: number; underInvestigation: number; resolved: number; rejected: number; resolutionRate: number } | null>(null);
	const [selected, setSelected] = useState<AdminReport | null>(null);
	const [statusFilter, setStatusFilter] = useState("ALL");
	const [search, setSearch] = useState("");
	const [reviewStatus, setReviewStatus] = useState<ReviewStatus>("APPROVED");
	const [note, setNote] = useState("");
	const [resolutionDetails, setResolutionDetails] = useState("");
	const [resolutionEvidenceUrl, setResolutionEvidenceUrl] = useState("");
	const [resolutionVerificationReason, setResolutionVerificationReason] = useState("");
	const [resolutionEvidencePublic, setResolutionEvidencePublic] = useState(false);
	const [publicUpdate, setPublicUpdate] = useState("");
	const [publicUpdateVisible, setPublicUpdateVisible] = useState(false);
	const [assignedTeam, setAssignedTeam] = useState("");
	const [assignedToName, setAssignedToName] = useState("");
	const [publicLocation, setPublicLocation] = useState("");
	const [relatedProjectIds, setRelatedProjectIds] = useState<string[]>([]);
	const [relatedChallengeIds, setRelatedChallengeIds] = useState<string[]>([]);
	const [reopenReason, setReopenReason] = useState("");
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [uploadingResolutionEvidence, setUploadingResolutionEvidence] = useState(false);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");
	const [retryKey, setRetryKey] = useState(0);

	useEffect(() => {
		let active = true;
		const timer = window.setTimeout(() => {
			setLoading(true); setError("");
			Promise.all([
				getAdminReports({ status: statusFilter, search: search.trim(), page: pagination.page, limit: pageSize }),
				getAdminCommunityReportStats(),
			]).then(([result, data]) => {
				if (active) { setReports(result.items); setPagination(result.pagination); setStats(data); }
			}).catch((cause) => { if (active) setError(adminError(cause, "Unable to load community reports.")); })
			.finally(() => { if (active) setLoading(false); });
		}, 180);
		return () => { active = false; window.clearTimeout(timer); };
	}, [statusFilter, search, pagination.page, retryKey]);
	useEffect(() => { const timer = window.setInterval(() => setRetryKey((value) => value + 1), 15000); return () => window.clearInterval(timer); }, []);
	useEffect(() => { let active = true; Promise.all([getAdminProjects("ALL"), getAdminChallenges()]).then(([projects, challenges]) => { if (active) { setProjectOptions(projects.filter((item) => ["PUBLISHED", "ACTIVE", "COMPLETED"].includes(String(item.status)) && item.visibility !== "PRIVATE")); setChallengeOptions(challenges.filter((item) => ["ACTIVE", "PUBLISHED"].includes(String(item.status)))); } }).catch(() => undefined); return () => { active = false; }; }, []);
	function toggleRelatedId(current: string[], setCurrent: (value: string[]) => void, id: string) { setCurrent(current.includes(id) ? current.filter((value) => value !== id) : [...current, id]); }

	async function saveStatus() {
		if (!selected) return;
		if (reviewStatus === "RESOLVED" && resolutionDetails.trim().length < 10) { setError("Add at least 10 characters of resolution details before resolving this report."); return; }
		if (reviewStatus === "RESOLVED" && !resolutionEvidenceUrl.trim() && resolutionVerificationReason.trim().length < 10) { setError("Add resolution evidence or a verification reason of at least 10 characters."); return; }
		if (reviewStatus === "REJECTED" && note.trim().length < 5) { setError("Add a reason before rejecting this report."); return; }
		if (reviewStatus === "NEEDS_INFO" && note.trim().length < 5) { setError("Explain what additional information is needed."); return; }
		setSaving(true); setError(""); setNotice("");
		try {
			const updated = await updateAdminReportLifecycle(selected.id, { status: reviewStatus, reviewNote: note, publicUpdate, publicUpdateVisible, assignedTeam, assignedToName, publicLocation, relatedProjectIds, relatedChallengeIds, resolutionDetails, resolutionEvidenceUrl: reviewStatus === "RESOLVED" ? resolutionEvidenceUrl : undefined, resolutionVerificationReason, resolutionEvidencePublic });
			setSelected(updated); setNotice("Report status updated and the reporter was notified."); setRetryKey((value) => value + 1);
		} catch (cause) { setError(adminError(cause, "Unable to update report status.")); }
		finally { setSaving(false); }
	}

	async function uploadResolutionEvidence(file?: File) {
		if (!file) return;
		if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type) || file.size > 5 * 1024 * 1024) { setError("Choose a JPEG, PNG, WebP, or GIF image no larger than 5 MB."); return; }
		setUploadingResolutionEvidence(true); setError(""); setNotice("");
		try {
			const body = new FormData(); body.append("file", file);
			const response = await api.post("/media", body, { headers: { "Content-Type": "multipart/form-data" } });
			setResolutionEvidenceUrl(response.data.media.url);
			setNotice("Resolution evidence uploaded. Save the report review to attach it.");
		} catch (cause) { setError(adminError(cause, "Unable to upload resolution evidence.")); }
		finally { setUploadingResolutionEvidence(false); }
	}

	async function reopenSelected() {
		if (!selected || reopenReason.trim().length < 5) return;
		setSaving(true); setError(""); setNotice("");
		try {
			const updated = await reopenAdminReport(selected.id, reopenReason.trim());
			setSelected(updated); setNotice("Report reopened and returned to investigation."); setRetryKey((value) => value + 1);
		} catch (cause) { setError(adminError(cause, "Unable to reopen this report.")); }
		finally { setSaving(false); }
	}

	function openReport(report: AdminReport) {
		setSelected(report);
		setReviewStatus((getReportTransitions(report.status)[0] ?? canonicalReportStatus(report.status)) as ReviewStatus);
		setNote(report.reviewNote ?? ""); setResolutionDetails(report.resolutionDetails ?? ""); setResolutionEvidenceUrl(report.resolutionEvidenceUrl ?? ""); setResolutionVerificationReason(report.resolutionVerificationReason ?? "");
		setPublicUpdate(""); setPublicUpdateVisible(false); setAssignedTeam(report.assignedTeam ?? ""); setAssignedToName(report.assignedToName ?? ""); setPublicLocation(report.publicLocation ?? ""); setRelatedProjectIds(report.relatedProjectIds ?? []); setRelatedChallengeIds(report.relatedChallengeIds ?? []); setResolutionEvidencePublic(Boolean(report.resolutionEvidencePublic)); setReopenReason("");
		setError(""); setNotice("");
	}

	return <main className="admin-content"><div className="page-container">
		<header className="mb-7"><p className="text-xs font-black uppercase tracking-wider text-[#789087]">COMMUNITY / REPORTS</p><h1 className="mt-2 text-3xl font-black text-[#183529]">Community Reports</h1><p className="mt-2 text-sm text-[#77847d]">Review local problems, assign follow-up and verify documented resolutions.</p></header>
		<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><ReportStat icon={MapPin} value={stats?.total} label="Total reports" /><ReportStat icon={AlertTriangle} value={stats?.pendingReview} label="Pending review" /><ReportStat icon={Clock3} value={stats?.underInvestigation} label="Under investigation" /><ReportStat icon={CheckCircle2} value={stats?.resolved} label="Verified resolutions" /></div>
		<div className="admin-card mt-6 grid gap-3 p-4 md:grid-cols-[1fr_240px]"><label className="relative block"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#849087]" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPagination((current) => ({ ...current, page: 1 })); }} placeholder="Search reports, reporter or location" aria-label="Search reports" className="h-11 w-full rounded-xl border border-[#d9e5dc] bg-white pl-9 pr-3 text-sm" /></label><select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPagination((current) => ({ ...current, page: 1 })); }} aria-label="Filter reports by status" className="h-11 rounded-xl border border-[#d9e5dc] bg-white px-3 text-sm">{statuses.map((status) => <option key={status} value={status}>{status === "ALL" ? "All reports" : labelStatus(status)}</option>)}</select></div>
		{error && <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}<button type="button" onClick={() => setRetryKey((value) => value + 1)} className="inline-flex items-center gap-2 font-bold underline"><RefreshCw size={14} />Retry</button></div>}
		{notice && <p role="status" className="mt-4 rounded-xl bg-[#e8f5eb] p-3 text-sm text-[#28643a]">{notice}</p>}
		<div className="mt-5 space-y-3">{loading ? <div className="admin-card p-6 text-sm text-[#7b8881]">Loading community reports...</div> : error ? null : reports.length === 0 ? <div className="admin-card p-8 text-center text-sm text-[#7b8881]">No reports match this view.</div> : reports.map((report) => <article key={report.id} className="admin-card flex flex-col justify-between gap-4 p-5 md:flex-row md:items-center"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><ReportStatus status={report.status} />{report.isDemo && <DemoDataBadge />}<span className="rounded-full bg-[#f2f4f2] px-2.5 py-1 text-[11px] font-bold text-[#68776f]">{report.category}</span><span className="rounded-full bg-[#fff6e6] px-2.5 py-1 text-[11px] font-bold text-[#82611e]">{report.priority ?? "MEDIUM"}</span><span className="text-xs text-[#87938c]">{formatDate(report.createdAt)}</span></div><h2 className="mt-3 text-base font-black text-[#30483b]">{report.title}</h2><p className="mt-1 line-clamp-2 text-sm text-[#68776f]">{report.description}</p><p className="mt-2 flex items-center gap-1 text-xs text-[#7b8881]"><MapPin size={13} />{report.location}</p><p className="mt-1 text-xs text-[#7b8881]">Reported by {report.reporterName ?? "Community member"} · {report.assignedTeam ? "Assigned: " + report.assignedTeam : "Unassigned"}</p></div><button type="button" onClick={() => openReport(report)} className="admin-btn-secondary shrink-0"><Eye size={14} />Review report</button></article>)}</div>
		{!loading && !error && pagination.totalPages > 1 && <nav aria-label="Report pages" className="mt-6 flex items-center justify-center gap-4"><button type="button" disabled={pagination.page <= 1} onClick={() => setPagination((current) => ({ ...current, page: current.page - 1 }))} className="admin-btn-secondary disabled:opacity-50">Previous</button><span className="text-sm text-[#66766d]">Page {pagination.page} of {pagination.totalPages}</span><button type="button" disabled={pagination.page >= pagination.totalPages} onClick={() => setPagination((current) => ({ ...current, page: current.page + 1 }))} className="admin-btn-secondary disabled:opacity-50">Next</button></nav>}
	</div>
	{selected && <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#082f1e]/60 p-4"><section role="dialog" aria-modal="true" aria-labelledby="review-report-title" className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl"><div className="flex items-center justify-between border-b p-5"><div><p className="text-xs font-bold uppercase text-[#829087]">REPORT REVIEW · {selected.id}</p><h2 id="review-report-title" className="mt-1 text-xl font-black text-[#183529]">{selected.title}</h2></div><button type="button" onClick={() => setSelected(null)} aria-label="Close" className="rounded-lg bg-[#f1f4f2] p-2"><X size={18} /></button></div><div className="max-h-[78vh] space-y-4 overflow-y-auto p-5"><div className="flex flex-wrap items-center gap-2"><ReportStatus status={selected.status} /><span className="rounded-full bg-[#f2f4f2] px-2.5 py-1 text-[11px] font-bold text-[#68776f]">{selected.category}</span><span className="rounded-full bg-[#fff6e6] px-2.5 py-1 text-[11px] font-bold text-[#82611e]">{selected.priority ?? "MEDIUM"} priority</span></div><p className="whitespace-pre-wrap text-sm leading-6 text-[#65736c]">{selected.description}</p><p className="flex items-center gap-2 text-sm text-[#65736c]"><MapPin size={15} />{selected.location}{typeof selected.latitude === "number" && typeof selected.longitude === "number" ? " · Exact coordinates: " + selected.latitude + ", " + selected.longitude : ""}</p><div className="grid gap-2 rounded-xl bg-[#f6faf7] p-4 text-sm sm:grid-cols-2"><p>Reporter: <strong>{selected.reporterName ?? "Community member"}</strong></p><p>Email: <strong>{selected.reporterEmail ?? "Unavailable"}</strong></p><p>Submitted: <strong>{formatDate(selected.createdAt)}</strong></p><p>Assigned team: <strong>{selected.assignedTeam || "Not assigned"}</strong></p></div>{selected.sdgNumbers?.length ? <p className="text-xs font-bold text-[#0f5132]">Related goals: {selected.sdgNumbers.map((number) => "SDG " + number).join(" · ")}</p> : null}{selected.imageUrls?.length ? <div className="grid grid-cols-2 gap-3">{selected.imageUrls.map((url) => <a key={url} href={url} target="_blank" rel="noreferrer"><img src={url} alt="Submitted report evidence" className="h-32 w-full rounded-lg object-cover" /></a>)}</div> : null}
			<div className="rounded-xl bg-[#f6faf7] p-4"><p className="mb-2 text-sm font-bold text-[#405349]">Report timeline</p>{selected.statusHistory?.length ? <div className="space-y-2">{selected.statusHistory.map((entry, index) => <div key={String(entry.createdAt) + String(index)} className="border-l-2 border-[#b5d4bd] py-1 pl-3"><p className="text-xs font-bold text-[#405349]">{labelStatus(entry.status)} · {entry.changedByName ?? "Community member"} · {formatDate(entry.createdAt)}</p>{entry.note && <p className="mt-1 text-xs text-[#718078]">{entry.note}</p>}</div>)}</div> : <p className="text-xs text-[#718078]">No status changes yet.</p>}</div>
			{selected.updates?.length ? <div className="rounded-xl border border-[#e6ece7] p-4"><p className="mb-2 text-sm font-bold text-[#405349]">Investigation updates</p>{selected.updates.map((update) => <div key={update.id} className="border-t border-[#edf1ee] py-2 first:border-0"><p className="text-xs text-[#87938c]">{update.isPublic ? "Public update" : "Reporter-only update"} · {formatDate(update.createdAt)}</p><p className="mt-1 whitespace-pre-wrap text-sm text-[#52645a]">{update.message}</p></div>)}</div> : null}
			<div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-bold text-[#405349]">Assign team<input value={assignedTeam} onChange={(event) => setAssignedTeam(event.target.value)} maxLength={120} className="mt-2 h-11 w-full rounded-xl border border-[#d9e5dc] px-3 text-sm" placeholder="Community response team" /></label><label className="text-sm font-bold text-[#405349]">Responsible person<input value={assignedToName} onChange={(event) => setAssignedToName(event.target.value)} maxLength={120} className="mt-2 h-11 w-full rounded-xl border border-[#d9e5dc] px-3 text-sm" placeholder="Name or role" /></label><label className="text-sm font-bold text-[#405349]">General area visible publicly<input value={publicLocation} onChange={(event) => setPublicLocation(event.target.value)} maxLength={180} className="mt-2 h-11 w-full rounded-xl border border-[#d9e5dc] px-3 text-sm" placeholder="North campus / west park area" /></label></div>
			<fieldset className="rounded-xl border border-[#e5ece6] p-4"><legend className="px-1 text-sm font-bold text-[#405349]">Related published projects</legend><div className="grid gap-2 sm:grid-cols-2">{projectOptions.map((project) => <label key={project.id} className="flex items-start gap-2 text-xs text-[#53645b]"><input type="checkbox" checked={relatedProjectIds.includes(project.id)} onChange={() => toggleRelatedId(relatedProjectIds, setRelatedProjectIds, project.id)} className="mt-0.5 accent-[#0f5132]" />{project.title}</label>)}</div>{projectOptions.length === 0 && <p className="text-xs text-[#7b8881]">No published public projects are available.</p>}<p className="mb-2 mt-4 text-sm font-bold text-[#405349]">Related published challenges</p><div className="grid gap-2 sm:grid-cols-2">{challengeOptions.map((challenge) => <label key={challenge.id} className="flex items-start gap-2 text-xs text-[#53645b]"><input type="checkbox" checked={relatedChallengeIds.includes(challenge.id)} onChange={() => toggleRelatedId(relatedChallengeIds, setRelatedChallengeIds, challenge.id)} className="mt-0.5 accent-[#0f5132]" />{challenge.title}</label>)}</div>{challengeOptions.length === 0 && <p className="text-xs text-[#7b8881]">No published challenges are available.</p>}</fieldset>
			{getReportTransitions(selected.status).length > 0 && <><label className="block text-sm font-bold text-[#405349]">Next status<select value={reviewStatus} onChange={(event) => setReviewStatus(event.target.value as ReviewStatus)} className="mt-2 h-11 w-full rounded-xl border border-[#d9e5dc] bg-white px-3">{getReportTransitions(selected.status).map((status) => <option key={status} value={status}>{labelStatus(status)}</option>)}</select></label><label className="block text-sm font-bold text-[#405349]">Feedback visible to the reporter / request or rejection reason<textarea rows={3} value={note} onChange={(event) => setNote(event.target.value)} maxLength={1000} className="mt-2 w-full rounded-xl border border-[#d9e5dc] p-3 text-sm" placeholder="Explain the decision or the information the reporter should add." /></label><label className="block text-sm font-bold text-[#405349]">Investigation or community update<textarea rows={3} value={publicUpdate} onChange={(event) => setPublicUpdate(event.target.value)} maxLength={2000} className="mt-2 w-full rounded-xl border border-[#d9e5dc] p-3 text-sm" placeholder="Add a concise progress update." /></label><label className="flex items-start gap-2 text-xs text-[#607067]"><input type="checkbox" checked={publicUpdateVisible} onChange={(event) => setPublicUpdateVisible(event.target.checked)} className="mt-0.5 accent-[#0f5132]" />Share this update with the public on approved report pages.</label>{reviewStatus === "RESOLVED" && <div className="space-y-3 rounded-xl border border-[#e3ece5] p-4"><label className="block text-sm font-bold text-[#405349]">Resolution details<textarea minLength={10} rows={3} value={resolutionDetails} onChange={(event) => setResolutionDetails(event.target.value)} className="mt-2 w-full rounded-xl border border-[#d9e5dc] p-3 text-sm" placeholder="Describe how the problem was resolved." /></label><div><label className="block text-sm font-bold text-[#405349]">Resolution evidence (optional image, up to 5 MB)<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={uploadingResolutionEvidence} onChange={(event) => { void uploadResolutionEvidence(event.target.files?.[0]); event.currentTarget.value = ""; }} className="mt-2 block w-full text-xs text-[#63736a] file:mr-3 file:rounded-lg file:border-0 file:bg-[#e7f4e9] file:px-3 file:py-2 file:font-bold file:text-[#0f5132]" /></label>{uploadingResolutionEvidence && <p role="status" className="mt-1 text-xs text-[#718078]">Uploading evidence...</p>}{resolutionEvidenceUrl && <p className="mt-1 break-all text-[11px] text-[#718078]">Evidence uploaded: {resolutionEvidenceUrl}</p>}</div><label className="block text-sm font-bold text-[#405349]">Verification reason if there is no evidence<textarea rows={2} value={resolutionVerificationReason} onChange={(event) => setResolutionVerificationReason(event.target.value)} className="mt-2 w-full rounded-xl border border-[#d9e5dc] p-3 text-sm" placeholder="Explain why the resolution is verified without attached evidence." /></label><label className="flex items-start gap-2 text-xs text-[#607067]"><input type="checkbox" checked={resolutionEvidencePublic} onChange={(event) => setResolutionEvidencePublic(event.target.checked)} className="mt-0.5 accent-[#0f5132]" />This evidence is safe to publish.</label></div>}</>}
			{selected.status === "RESOLVED" && <div className="rounded-xl border border-[#e6ece7] p-4"><label className="block text-sm font-bold text-[#405349]">Reason for reopening<input value={reopenReason} onChange={(event) => setReopenReason(event.target.value)} minLength={5} maxLength={1000} className="mt-2 h-11 w-full rounded-xl border border-[#d9e5dc] px-3 text-sm" placeholder="Explain why the resolved issue needs investigation again." /></label><button type="button" onClick={() => void reopenSelected()} disabled={saving || reopenReason.trim().length < 5} className="admin-btn-secondary mt-3">Reopen report</button></div>}
			{error && <p role="alert" className="rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}{notice && <p role="status" className="rounded-xl bg-[#e8f5eb] p-3 text-sm text-[#28643a]">{notice}</p>}<div className="flex justify-end gap-3"><button type="button" onClick={() => setSelected(null)} className="admin-btn-secondary">Close</button>{getReportTransitions(selected.status).length > 0 && <button type="button" onClick={() => void saveStatus()} disabled={saving || uploadingResolutionEvidence} className="admin-btn-primary">{saving ? "Saving..." : uploadingResolutionEvidence ? "Uploading..." : "Save review"}</button>}</div></div></section></div>}
	</main>;
}

function ReportStat({ icon: Icon, value, label }: { icon: typeof MapPin; value?: number; label: string }) { return <div className="admin-card p-5"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e7f5ea] text-[#0f5132]"><Icon size={19} /></div><div className="mt-4 text-2xl font-black text-[#183529]">{value === undefined ? "—" : value.toLocaleString()}</div><p className="mt-1 text-xs font-bold text-[#7b8881]">{label}</p></div>; }
function canonicalReportStatus(status: string) { if (["SUBMITTED", "REPORTED", "UNDER_REVIEW"].includes(status)) return "PENDING_REVIEW"; if (["INVESTIGATING", "IN_PROGRESS"].includes(status)) return "UNDER_INVESTIGATION"; return status; }
function getReportTransitions(status: string): ReviewStatus[] { const transitions: Record<string, ReviewStatus[]> = { PENDING_REVIEW: ["NEEDS_INFO", "APPROVED", "UNDER_INVESTIGATION", "REJECTED"], NEEDS_INFO: ["APPROVED", "REJECTED"], APPROVED: ["UNDER_INVESTIGATION", "RESOLVED", "REJECTED"], UNDER_INVESTIGATION: ["APPROVED", "NEEDS_INFO", "RESOLVED", "REJECTED"] }; return transitions[canonicalReportStatus(status)] ?? []; }
function ReportStatus({ status }: { status: AdminReport["status"] }) { const normalized = canonicalReportStatus(status); const icon = normalized === "RESOLVED" ? CheckCircle2 : normalized === "REJECTED" ? AlertTriangle : Clock3; const Icon = icon; return <span className={`admin-status ${normalized === "RESOLVED" ? "status-resolved" : normalized === "REJECTED" ? "status-rejected" : normalized === "PENDING_REVIEW" ? "status-pending" : "status-review"}`}><Icon size={12} />{labelStatus(normalized)}</span>; }
function labelStatus(status: string) { return status.toLowerCase().replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase()); }
function formatDate(value?: string) { if (!value) return "Not set"; const date = new Date(value); return Number.isNaN(date.getTime()) ? "Not set" : date.toLocaleString(); }
