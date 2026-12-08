"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Archive, BadgeCheck, CalendarDays, CheckCircle2, Clock3, Eye, FileCheck2, FolderKanban, Search, Users, X } from "lucide-react";
import DemoDataBadge from "../../../components/navigation/DemoDataBadge";
import {
	adminError,
	getAdminProjectActivities,
	getAdminProjectEvidence,
	getAdminProjectMemberships,
	getAdminProjectStats,
	getAdminProjects,
	reviewAdminProject,
	reviewAdminProjectEvidence,
	updateAdminProjectMembership,
	type AdminProject,
	type AdminProjectActivity,
	type AdminProjectEvidence,
	type AdminProjectMembership,
	type AdminProjectStats,
} from "../../../lib/admin/admin.service";

const statusOptions = ["ALL", "PENDING", "CHANGES_REQUESTED", "PUBLISHED", "ACTIVE", "COMPLETED", "REJECTED", "ARCHIVED"] as const;
const statusLabels: Record<(typeof statusOptions)[number], string> = { ALL: "All", PENDING: "Pending", CHANGES_REQUESTED: "Changes requested", PUBLISHED: "Published", ACTIVE: "Active", COMPLETED: "Completed", REJECTED: "Rejected", ARCHIVED: "Archived" };

export default function AdminProjectsPage() {
	const [projects, setProjects] = useState<AdminProject[]>([]);
	const [stats, setStats] = useState<AdminProjectStats | null>(null);
	const [status, setStatus] = useState<(typeof statusOptions)[number]>("ALL");
	const [search, setSearch] = useState("");
	const [loading, setLoading] = useState(true);
	const [savingId, setSavingId] = useState("");
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");
	const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
	const [selected, setSelected] = useState<AdminProject | null>(null);

	const load = useCallback(async () => {
		setLoading(true);
		setError("");
		const [projectsResult, statsResult] = await Promise.allSettled([getAdminProjects(status), getAdminProjectStats()]);
		if (projectsResult.status === "fulfilled") setProjects(projectsResult.value);
		else setError(adminError(projectsResult.reason, "Unable to load project records."));
		if (statsResult.status === "fulfilled") setStats(statsResult.value);
		else if (projectsResult.status === "fulfilled") setError(adminError(statsResult.reason, "Unable to load project statistics."));
		setLoading(false);
	}, [status]);

	useEffect(() => { void load(); }, [load]);

	const visibleProjects = useMemo(() => {
		const query = search.trim().toLowerCase();
		return projects.filter((project) => !query || `${project.title} ${project.ownerName} ${project.category ?? ""} ${project.description} ${project.sdgNumbers?.join(" ") ?? project.sdgId}`.toLowerCase().includes(query));
	}, [projects, search]);

	async function review(project: AdminProject, decision: "APPROVE" | "REQUEST_CHANGES" | "REJECT" | "ARCHIVE") {
		const note = (reviewNotes[project.id] ?? "").trim();
		if (["REQUEST_CHANGES", "REJECT"].includes(decision) && note.length < 5) { setError("Add at least five characters explaining the requested changes or rejection."); return; }
		setSavingId(project.id); setError(""); setNotice("");
		try {
			const result = await reviewAdminProject(project.id, decision, note);
			setSelected((current) => current?.id === result.id ? { ...current, ...result } : current);
			setNotice(decision === "APPROVE" ? `${project.title} is now published.` : decision === "REQUEST_CHANGES" ? `${project.title} was returned to its owner for changes.` : decision === "REJECT" ? `${project.title} was rejected.` : `${project.title} was archived.`);
			await load();
		} catch (cause) { setError(adminError(cause, "Unable to review this project.")); }
		finally { setSavingId(""); }
	}

	return <main className="admin-content"><div className="page-container">
		<header className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-wider text-[#789087]">Management / Projects</p><h1 className="mt-2 text-3xl font-black text-[#183529]">Impact projects</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-[#77847d]">Review student proposals, manage approved memberships, and verify project evidence through separate workflows.</p></div></header>
		{error && <p role="alert" className="mb-4 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}{notice && <p role="status" className="mb-4 rounded-xl bg-[#e8f5eb] p-3 text-sm text-[#28643a]">{notice}</p>}

		<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
			<Metric icon={FolderKanban} value={stats?.totalProjects} label="Total projects" loading={loading} />
			<Metric icon={Clock3} value={stats?.pendingReview} label="Pending review" loading={loading} />
			<Metric icon={CheckCircle2} value={stats?.published} label="Published" loading={loading} />
			<Metric icon={CalendarDays} value={stats?.active} label="Active" loading={loading} />
			<Metric icon={BadgeCheck} value={stats?.completed} label="Completed" loading={loading} />
			<Metric icon={Users} value={stats?.approvedMembers} label="Approved members" loading={loading} />
		</div>

		<div className="mt-6 flex flex-col gap-4 rounded-2xl border border-[#dce5df] bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
			<label className="relative block w-full lg:max-w-sm"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#839087]" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, owner, SDG or category" aria-label="Search projects" className="h-11 w-full rounded-xl border border-[#d8e2dc] bg-[#fbfdfb] pl-10 pr-4 text-sm outline-none focus:border-[#75a982]" /></label>
			<div className="flex flex-wrap gap-2" aria-label="Filter projects by status">{statusOptions.map((option) => <button type="button" key={option} aria-pressed={status === option} onClick={() => setStatus(option)} className={`rounded-full px-3 py-2 text-xs font-bold ${status === option ? "bg-[#0f5132] text-white" : "border border-[#d9e5dc] bg-white text-[#587064] hover:bg-[#f4f8f5]"}`}>{statusLabels[option]}</button>)}</div>
		</div>

		<div className="admin-card mt-5 overflow-hidden">
			{loading ? <div className="p-8 text-sm text-[#7b8881]">Loading project records...</div> : visibleProjects.length === 0 ? <div className="p-10 text-center"><FolderKanban size={28} className="mx-auto text-[#7c9d86]" /><h2 className="mt-3 font-extrabold text-[#30483b]">No projects in this view</h2><p className="mt-1 text-sm text-[#7b8881]">Try another status or search term.</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left"><thead className="bg-[#f1f4f2] text-xs font-black text-[#52645a]"><tr><th className="px-5 py-3">Project</th><th className="px-4 py-3">Owner</th><th className="px-4 py-3">SDG / Category</th><th className="px-4 py-3">Team</th><th className="px-4 py-3">Dates</th><th className="px-4 py-3">Status</th><th className="px-5 py-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-[#edf1ee]">{visibleProjects.map((project) => <tr key={project.id} className="align-middle hover:bg-[#fbfdfb]"><td className="max-w-[310px] px-5 py-4"><p className="truncate text-sm font-extrabold text-[#30483b]">{project.title}</p>{project.isDemo && <DemoDataBadge className="mt-1" /> }<p className="mt-1 line-clamp-2 text-xs leading-5 text-[#7b8881]">{project.description}</p></td><td className="px-4 py-4"><p className="text-sm font-bold text-[#405349]">{project.ownerName}</p><p className="mt-1 text-[11px] text-[#87938d]">{project.ownerEmail}</p></td><td className="px-4 py-4"><p className="text-xs font-bold text-[#405349]">{(project.sdgNumbers?.length ? project.sdgNumbers : [project.sdgId]).map((number) => `SDG ${number}`).join(" · ")}</p><p className="mt-1 text-[11px] text-[#87938d]">{project.category ?? "Other"}</p></td><td className="px-4 py-4 text-sm font-bold text-[#405349]">{project.participantCount ?? 0} approved</td><td className="px-4 py-4 text-xs text-[#718278]">{formatDate(project.startDate)}<br />to {formatDate(project.endDate)}</td><td className="px-4 py-4"><StatusPill status={project.computedStatus ?? project.status ?? "PENDING"} /></td><td className="px-5 py-4 text-right"><button type="button" onClick={() => setSelected(project)} className="inline-flex items-center gap-2 rounded-lg border border-[#d9e5dc] bg-white px-3 py-2 text-xs font-bold text-[#0f5132] hover:bg-[#f1f8f3]"><Eye size={14} />View project</button></td></tr>)}</tbody></table></div>}
		</div>
		{selected && <ProjectDetailModal project={selected} saving={savingId === selected.id} reviewNote={reviewNotes[selected.id] ?? ""} onReviewNote={(value) => setReviewNotes((current) => ({ ...current, [selected.id]: value }))} onReview={(decision) => void review(selected, decision)} onClose={() => setSelected(null)} onChanged={() => { void load(); }} />}
	</div></main>;
}

function ProjectDetailModal({ project, saving, reviewNote, onReviewNote, onReview, onClose, onChanged }: { project: AdminProject; saving: boolean; reviewNote: string; onReviewNote: (value: string) => void; onReview: (decision: "APPROVE" | "REQUEST_CHANGES" | "REJECT" | "ARCHIVE") => void; onClose: () => void; onChanged: () => void }) {
	const [tab, setTab] = useState<"OVERVIEW" | "MEMBERS" | "ACTIVITIES" | "EVIDENCE">("OVERVIEW");
	const [members, setMembers] = useState<AdminProjectMembership[]>([]);
	const [activities, setActivities] = useState<AdminProjectActivity[]>([]);
	const [evidence, setEvidence] = useState<AdminProjectEvidence[]>([]);
	const [loading, setLoading] = useState(false);
	const [workingId, setWorkingId] = useState("");
	const [evidenceNotes, setEvidenceNotes] = useState<Record<string, string>>({});
	const [error, setError] = useState("");

	const loadTab = useCallback(async () => {
		if (tab === "OVERVIEW") return;
		setLoading(true); setError("");
		try {
			if (tab === "MEMBERS") setMembers(await getAdminProjectMemberships(project.id));
			if (tab === "ACTIVITIES") setActivities(await getAdminProjectActivities(project.id));
			if (tab === "EVIDENCE") setEvidence(await getAdminProjectEvidence({ projectId: project.id }));
		} catch (cause) { setError(adminError(cause, `Unable to load project ${tab.toLowerCase()}.`)); }
		finally { setLoading(false); }
	}, [project.id, tab]);

	useEffect(() => { void loadTab(); }, [loadTab]);

	async function reviewMember(member: AdminProjectMembership, status: "APPROVED" | "REJECTED") {
		setWorkingId(member.id); setError("");
		try { await updateAdminProjectMembership(project.id, member.userId, status); await loadTab(); onChanged(); }
		catch (cause) { setError(adminError(cause, "Unable to update project membership.")); }
		finally { setWorkingId(""); }
	}

	async function reviewProof(item: AdminProjectEvidence, status: "APPROVED" | "CHANGES_REQUESTED" | "REJECTED") {
		setWorkingId(item.id); setError("");
		try { await reviewAdminProjectEvidence(item.id, status, evidenceNotes[item.id] ?? ""); await loadTab(); onChanged(); }
		catch (cause) { setError(adminError(cause, "Unable to review project evidence.")); }
		finally { setWorkingId(""); }
	}

	const isPendingProposal = project.status === "PENDING" || project.approvalStatus === "PENDING_REVIEW";
	const tabs: Array<[typeof tab, string]> = [["OVERVIEW", "Overview"], ["MEMBERS", "Members"], ["ACTIVITIES", "Activities"], ["EVIDENCE", "Evidence"]];

	return <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#082f1e]/60 p-3 sm:p-5" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section role="dialog" aria-modal="true" aria-labelledby="project-detail-title" className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
		<header className="flex items-start justify-between gap-4 border-b border-[#e5ebe7] p-5 sm:p-6"><div><p className="text-xs font-black uppercase tracking-wide text-[#789087]">Project review / {project.id.slice(0, 8)}</p><h2 id="project-detail-title" className="mt-1 text-xl font-black text-[#183529] sm:text-2xl">{project.title}</h2><p className="mt-1 text-xs text-[#7b8881]">Owner: {project.ownerName} · {project.category ?? "Other"}</p></div><button type="button" onClick={onClose} aria-label="Close project details" className="rounded-lg bg-[#f1f4f2] p-2 text-[#52645a]"><X size={18} /></button></header>
		<nav className="flex gap-1 overflow-x-auto border-b border-[#e5ebe7] px-4" aria-label="Project detail sections">{tabs.map(([value, label]) => <button key={value} type="button" onClick={() => setTab(value)} aria-current={tab === value ? "page" : undefined} className={`whitespace-nowrap border-b-2 px-4 py-3 text-xs font-extrabold ${tab === value ? "border-[#0f5132] text-[#0f5132]" : "border-transparent text-[#718278] hover:text-[#30483b]"}`}>{label}</button>)}</nav>
		<div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
			{error && <p role="alert" className="mb-4 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}
			{tab === "OVERVIEW" && <div className="grid gap-5 lg:grid-cols-[1fr_1.25fr]">
				<div>{project.imageUrl ? <img src={project.imageUrl} alt={`Project cover for ${project.title}`} className="h-56 w-full rounded-xl object-cover" /> : <div className="flex h-40 items-center justify-center rounded-xl bg-[#edf6ef] text-[#0f5132]"><FolderKanban size={38} /></div>}<div className="mt-4 flex flex-wrap gap-2">{(project.sdgNumbers?.length ? project.sdgNumbers : [project.sdgId]).map((number) => <a key={number} href={`${(process.env.NEXT_PUBLIC_FRONTEND_URL || "http://localhost:3000").replace(/\/+$/, "")}/sdgs/${number}`} target="_blank" rel="noreferrer" className="rounded-full bg-[#edf6ef] px-3 py-1.5 text-xs font-bold text-[#316143]">SDG {number}</a>)}<span className="rounded-full bg-[#f3f5f3] px-3 py-1.5 text-xs font-bold text-[#58695f]">{project.category ?? "Other"}</span></div><div className="mt-4 rounded-xl bg-[#f5f8f6] p-4 text-sm leading-6 text-[#52645a]"><p><strong>Owner:</strong> {project.ownerName}</p><p className="mt-1"><strong>Email:</strong> {project.ownerEmail || "Not provided"}</p><p className="mt-1"><strong>Team size:</strong> {project.teamSize ?? "Not specified"} students · {project.participantCount ?? 0} approved members</p><p className="mt-1"><strong>Dates:</strong> {formatDate(project.startDate)} – {formatDate(project.endDate)}</p><p className="mt-1"><strong>Status:</strong> {project.computedStatus ?? project.status}</p></div></div>
				<div className="space-y-4"><Detail label="Project title" value={project.title} /><Detail label="Description" value={project.description} /><Detail label="Problem" value={project.problem || "Not provided"} /><Detail label="Objective" value={project.objective || project.objectives?.join("; ") || "Not provided"} /><Detail label="Proposed solution" value={project.solution || "Not provided"} /><Detail label="Expected impact" value={project.expectedImpact || "Not provided"} /><Detail label="Required skills" value={project.skillsRequired?.join(", ") || "Not provided"} />{project.reviewNote && <p className="rounded-xl bg-[#fff8eb] p-3 text-sm leading-5 text-[#745b2d]"><strong>Latest review note:</strong> {project.reviewNote}</p>}</div>
			</div>}
			{tab === "MEMBERS" && (loading ? <LoadingText /> : members.length ? <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left"><thead className="bg-[#f1f4f2] text-xs font-black text-[#52645a]"><tr><th className="px-4 py-3">Student</th><th className="px-4 py-3">Request date</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-[#edf1ee]">{members.map((member) => <tr key={member.id}><td className="px-4 py-4"><p className="text-sm font-bold text-[#405349]">{member.studentName}{member.role === "OWNER" ? " (Owner)" : ""}</p><p className="text-xs text-[#87938d]">{member.studentEmail}</p></td><td className="px-4 py-4 text-xs text-[#718278]">{formatDate(member.requestDate ?? member.joinedAt)}</td><td className="px-4 py-4"><StatusPill status={member.status} /></td><td className="px-4 py-4 text-right">{member.status === "PENDING" ? <div className="flex justify-end gap-2"><button type="button" onClick={() => void reviewMember(member, "APPROVED")} disabled={workingId === member.id} className="rounded-lg bg-[#0f5132] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Approve</button><button type="button" onClick={() => void reviewMember(member, "REJECTED")} disabled={workingId === member.id} className="rounded-lg border border-[#edc4c7] px-3 py-2 text-xs font-bold text-[#a52b36] disabled:opacity-50">Reject</button></div> : <span className="text-xs font-semibold text-[#87938d]">View</span>}</td></tr>)}</tbody></table></div> : <EmptyPanel icon={Users} title="No membership records" text="Join requests and approved members will appear here." />)}
			{tab === "ACTIVITIES" && (loading ? <LoadingText /> : activities.length ? <div className="space-y-3">{activities.map((activity) => <article key={activity.id} className="rounded-xl border border-[#e1e9e3] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-sm font-extrabold text-[#30483b]">{activity.title}</h3><p className="mt-1 text-xs text-[#718278]">{activity.recordType === "TASK" ? <>Assigned to {activity.studentName} · Due {formatDate(activity.dueDate)}</> : <>Submitted by {activity.studentName} · {formatDate(activity.createdAt)} · SDG {activity.sdgId}</>}</p></div><StatusPill status={activity.status} /></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#52645a]">{activity.description}</p><div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#718278]"><span>{activity.recordType === "TASK" ? <>Task assignment</> : <>{activity.points ?? 0} points · evidence {activity.evidenceUrl ? <a href={activity.evidenceUrl} target="_blank" rel="noreferrer" className="font-bold text-[#0f5132] underline">view file</a> : "not attached"}</>}</span>{activity.reviewNote && <span>Review: {activity.reviewNote}</span>}</div></article>)}</div> : <EmptyPanel icon={CheckCircle2} title="No project activity submissions" text="Member activity and review status will appear here." />)}
			{tab === "EVIDENCE" && (loading ? <LoadingText /> : evidence.length ? <div className="space-y-4">{evidence.map((item) => <article key={item.id} className="rounded-xl border border-[#e1e9e3] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-sm font-extrabold text-[#30483b]">{item.submitterName}</h3><p className="mt-1 text-xs text-[#718278]">Submitted {formatDate(item.createdAt)} · {(item.sdgNumbers ?? []).map((number) => `SDG ${number}`).join(" · ")}</p></div><StatusPill status={item.status} /></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#52645a]">{item.description}</p><div className="mt-3 flex flex-wrap gap-2">{item.files?.map((file) => <a key={file.url} href={file.url} target="_blank" rel="noreferrer" className="rounded-lg border border-[#d9e5dc] px-3 py-2 text-xs font-bold text-[#0f5132]">View uploaded evidence</a>)}</div>{item.reviewComment && <p className="mt-3 text-xs text-[#718278]">Review note: {item.reviewComment}</p>}{item.status === "PENDING" && <div className="mt-4 border-t border-[#edf1ee] pt-4"><textarea value={evidenceNotes[item.id] ?? ""} onChange={(event) => setEvidenceNotes((current) => ({ ...current, [item.id]: event.target.value }))} maxLength={1000} rows={2} placeholder="Optional review note" className="w-full rounded-lg border border-[#d9e5dc] p-3 text-sm" /><div className="mt-2 flex justify-end gap-2"><button type="button" onClick={() => void reviewProof(item, "CHANGES_REQUESTED")} disabled={workingId === item.id} className="rounded-lg border border-[#edc4c7] px-3 py-2 text-xs font-bold text-[#a52b36] disabled:opacity-50">Request changes</button><button type="button" onClick={() => void reviewProof(item, "REJECTED")} disabled={workingId === item.id} className="rounded-lg border border-[#edc4c7] px-3 py-2 text-xs font-bold text-[#a52b36] disabled:opacity-50">Reject evidence</button><button type="button" onClick={() => void reviewProof(item, "APPROVED")} disabled={workingId === item.id} className="rounded-lg bg-[#0f5132] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Verify evidence</button></div></div>}</article>)}</div> : <EmptyPanel icon={FileCheck2} title="No evidence records" text="Submitted evidence and review history will appear here." />)}
		</div>
		<footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e5ebe7] bg-[#fbfcfb] p-4 sm:px-6">{isPendingProposal ? <><label className="min-w-[260px] flex-1 text-xs font-bold text-[#58695f]">Review note<textarea value={reviewNote} onChange={(event) => onReviewNote(event.target.value)} maxLength={1000} rows={2} placeholder="Required for changes or rejection" className="mt-1 w-full rounded-lg border border-[#d9e5dc] bg-white p-2.5 text-sm font-normal" /></label><div className="flex flex-wrap gap-2"><button type="button" onClick={() => onReview("REQUEST_CHANGES")} disabled={saving || reviewNote.trim().length < 5} className="rounded-lg border border-[#d9e5dc] px-3 py-2 text-xs font-bold text-[#405349] disabled:opacity-50">Request changes</button><button type="button" onClick={() => onReview("REJECT")} disabled={saving || reviewNote.trim().length < 5} className="rounded-lg border border-[#edc4c7] px-3 py-2 text-xs font-bold text-[#a52b36] disabled:opacity-50">Reject proposal</button><button type="button" onClick={() => onReview("APPROVE")} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f5132] px-3 py-2 text-xs font-bold text-white disabled:opacity-50"><CheckCircle2 size={14} />Approve &amp; publish</button></div></> : <span className="text-xs text-[#718278]">Project approval and membership approval are managed separately.</span>}{["PUBLISHED", "ACTIVE", "COMPLETED"].includes(String(project.status)) && <button type="button" onClick={() => onReview("ARCHIVE")} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg border border-[#d9e5dc] px-3 py-2 text-xs font-bold text-[#64736a] disabled:opacity-50"><Archive size={14} />Archive</button>}</footer>
	</section></div>;
}

function Metric({ icon: Icon, value, label, loading }: { icon: typeof FolderKanban; value?: number; label: string; loading: boolean }) { return <article className="admin-card p-4"><div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-[#718278]">{label}</span><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#edf6ef] text-[#0f5132]"><Icon size={16} /></span></div><p className="mt-3 text-2xl font-black text-[#183529]">{loading ? "…" : (value ?? 0).toLocaleString()}</p></article>; }

function StatusPill({ status }: { status: string }) { const key = status.toUpperCase(); const style = ["PUBLISHED", "ACTIVE", "COMPLETED", "APPROVED"].includes(key) ? "bg-[#e7f5e9] text-[#28713c]" : ["PENDING", "PENDING_REVIEW", "UPCOMING", "REVIEWING"].includes(key) ? "bg-[#fff4da] text-[#926514]" : ["REJECTED", "CHANGES_REQUESTED", "ARCHIVED", "REMOVED"].includes(key) ? "bg-[#fff0f1] text-[#a52b36]" : "bg-[#eef0ef] text-[#65736b]"; return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-black uppercase ${style}`}>{key.replaceAll("_", " ")}</span>; }

function Detail({ label, value }: { label: string; value: string }) { return <div className="border-b border-[#edf1ee] pb-3 last:border-0 last:pb-0"><p className="text-[11px] font-bold uppercase tracking-wide text-[#849087]">{label}</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[#405349]">{value}</p></div>; }
function EmptyPanel({ icon: Icon, title, text }: { icon: typeof Users; title: string; text: string }) { return <div className="rounded-xl border border-dashed border-[#cbd9ce] p-10 text-center"><Icon size={25} className="mx-auto text-[#7c9d86]" /><h3 className="mt-3 font-extrabold text-[#30483b]">{title}</h3><p className="mt-1 text-sm text-[#7b8881]">{text}</p></div>; }
function LoadingText() { return <p role="status" className="py-10 text-center text-sm text-[#7b8881]">Loading project records...</p>; }
function formatDate(value?: string) { if (!value) return "Not set"; const date = new Date(value); return Number.isNaN(date.getTime()) ? "Not set" : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }); }
