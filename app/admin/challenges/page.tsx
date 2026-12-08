"use client";

import { FormEvent, useEffect, useState } from "react";
import { CalendarDays, CheckCircle2, Download, Edit3, Eye, FileCheck2, Pause, Play, Plus, Save, Search, Trophy, Users, X } from "lucide-react";
import api from "../../../lib/admin/api";
import {
	adminError,
	archiveAdminChallenge,
	createAdminChallenge,
	getAdminChallengeStats,
	getAdminChallengeParticipants,
	getAdminChallengeSubmissions,
	getAllAdminChallengeSubmissions,
	getAdminChallenges,
	getAdminProjects,
	reviewAdminChallengeSubmission,
	updateAdminChallenge,
	type AdminChallenge,
	type AdminChallengeInput,
	type AdminChallengeParticipant,
	type AdminChallengeSubmission,
	type AdminProject,
} from "../../../lib/admin/admin.service";
import type { AdminChallengeStats } from "../../../types";
import DemoDataBadge from "../../../components/navigation/DemoDataBadge";

type ChallengeForm = Omit<AdminChallengeInput, "instructions" | "requirements" | "tasks" | "points" | "startDate" | "endDate" | "durationDays" | "requiredSubmissions" | "maxParticipants" | "coverImageUrl" | "relatedProjectId" | "relatedProjectIds"> & {
	instructions: string;
	requirements: string;
	tasksText: string;
	coverImageUrl: string;
	relatedProjectIds: string[];
	points: string;
	startDate: string;
	endDate: string;
	durationDays: string;
	requiredSubmissions: string;
	maxParticipants: string;
};

const EMPTY_FORM: ChallengeForm = {
	title: "",
	description: "",
	objective: "",
	termsAndSafety: "",
	instructions: "",
	requirements: "",
	tasksText: "",
	coverImageUrl: "",
	category: "Environment",
	evidenceType: "PHOTO_AND_DESCRIPTION",
	sdgNumbers: [15],
	difficulty: "Easy",
	points: "100",
	startDate: toLocalInput(new Date(Date.now() + 86_400_000)),
	endDate: toLocalInput(new Date(Date.now() + 31 * 86_400_000)),
	durationDays: "30",
	requiredSubmissions: "1",
	maxParticipants: "",
	relatedProjectIds: [],
};

export default function AdminChallengesPage() {
	const [items, setItems] = useState<AdminChallenge[]>([]);
	const [stats, setStats] = useState<AdminChallengeStats | null>(null);
	const [projects, setProjects] = useState<AdminProject[]>([]);
	const [tab, setTab] = useState("ALL");
	const [view, setView] = useState<"CHALLENGES" | "SUBMISSIONS">("CHALLENGES");
	const [search, setSearch] = useState("");
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [formError, setFormError] = useState("");
	const [saving, setSaving] = useState(false);
	const [savingId, setSavingId] = useState("");
	const [editing, setEditing] = useState<AdminChallenge | null>(null);
	const [showForm, setShowForm] = useState(false);
	const [form, setForm] = useState<ChallengeForm>(EMPTY_FORM);
	const [participantChallenge, setParticipantChallenge] = useState<AdminChallenge | null>(null);
	const [participants, setParticipants] = useState<AdminChallengeParticipant[]>([]);
	const [participantsLoading, setParticipantsLoading] = useState(false);
	const [submissionChallenge, setSubmissionChallenge] = useState<AdminChallenge | null>(null);
	const [submissions, setSubmissions] = useState<AdminChallengeSubmission[]>([]);
	const [allSubmissions, setAllSubmissions] = useState<AdminChallengeSubmission[]>([]);
	const [submissionFilter, setSubmissionFilter] = useState("PENDING");
	const [submissionsLoading, setSubmissionsLoading] = useState(false);
	const [submissionNotes, setSubmissionNotes] = useState<Record<string, string>>({});
	const [coverFile, setCoverFile] = useState<File | null>(null);
	const [notice, setNotice] = useState("");

	async function refresh() {
		setLoading(true);
		setError("");
		try {
			const [challengeResult, statsResult, projectResult] = await Promise.allSettled([getAdminChallenges(), getAdminChallengeStats(), getAdminProjects("PUBLISHED")]);
			if (challengeResult.status === "rejected") throw challengeResult.reason;
			setItems(challengeResult.value);
			setStats(statsResult.status === "fulfilled" ? statsResult.value : null);
			setProjects(projectResult.status === "fulfilled" ? projectResult.value.filter((project) => ["PUBLISHED", "ACTIVE", "COMPLETED"].includes(String(project.status))) : []);
		}
		catch (cause) { setError(adminError(cause, "Unable to load challenges.")); }
		finally { setLoading(false); }
	}

	useEffect(() => { void refresh(); }, []);

	async function refreshAllSubmissions() {
		setSubmissionsLoading(true);
		setError("");
		try { setAllSubmissions(await getAllAdminChallengeSubmissions()); }
		catch (cause) { setError(adminError(cause, "Unable to load challenge submissions.")); }
		finally { setSubmissionsLoading(false); }
	}

	function startCreate() {
		setEditing(null);
		setForm({ ...EMPTY_FORM, startDate: toLocalInput(new Date(Date.now() + 86_400_000)), endDate: toLocalInput(new Date(Date.now() + 31 * 86_400_000)) });
		setCoverFile(null);
		setFormError("");
		setShowForm(true);
	}

	function startEdit(challenge: AdminChallenge) {
		setEditing(challenge);
		setForm({
			title: challenge.title,
			description: challenge.description,
			objective: challenge.objective ?? "",
			termsAndSafety: challenge.termsAndSafety ?? "",
			instructions: (challenge.instructions ?? []).join("\n"),
			requirements: (challenge.requirements ?? []).join("\n"),
			tasksText: (challenge.tasks ?? []).map((task) => `${task.title} | ${task.instructions}`).join("\n"),
			coverImageUrl: challenge.coverImageUrl ?? "",
			category: challenge.category ?? "Other",
			evidenceType: challenge.evidenceType ?? "PHOTO_AND_DESCRIPTION",
			sdgNumbers: challenge.sdgNumbers?.length ? challenge.sdgNumbers : [challenge.sdgId],
			difficulty: challenge.difficulty ?? "Easy",
			points: String(challenge.points ?? 0),
			startDate: toLocalInput(challenge.startDate),
			endDate: toLocalInput(challenge.endDate ?? challenge.deadline),
			durationDays: String(challenge.durationDays ?? 1),
			requiredSubmissions: String(challenge.requiredSubmissions ?? 1),
			maxParticipants: challenge.maxParticipants ? String(challenge.maxParticipants) : "",
			relatedProjectIds: challenge.relatedProjectIds?.length ? challenge.relatedProjectIds : challenge.relatedProjectId ? [challenge.relatedProjectId] : [],
		});
		setCoverFile(null);
		setFormError("");
		setShowForm(true);
	}

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setSaving(true);
		setFormError("");
		setNotice("");
		if (!form.sdgNumbers.length) { setFormError("Select at least one SDG."); setSaving(false); return; }
		if (form.objective.trim().length < 10) { setFormError("Describe the challenge objective in at least 10 characters."); setSaving(false); return; }
		if (!form.startDate || !form.endDate || new Date(form.startDate) >= new Date(form.endDate)) { setFormError("The end date must be later than the start date."); setSaving(false); return; }
		if (!lines(form.instructions).length || !lines(form.requirements).length) { setFormError("Add at least one instruction and one completion requirement."); setSaving(false); return; }
		if (coverFile && (coverFile.size > 5 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(coverFile.type))) { setFormError("Choose a JPEG, PNG, WebP, or GIF image up to 5 MB."); setSaving(false); return; }
		const payload: AdminChallengeInput = {
			title: form.title.trim(),
			description: form.description.trim(),
			objective: form.objective.trim(),
			termsAndSafety: form.termsAndSafety.trim(),
			instructions: lines(form.instructions),
			requirements: lines(form.requirements),
			tasks: parseTaskLines(form.tasksText, form.evidenceType),
			coverImageUrl: form.coverImageUrl.trim(),
			category: form.category,
			evidenceType: form.evidenceType,
			sdgNumbers: form.sdgNumbers,
			difficulty: form.difficulty,
			points: Number(form.points),
			startDate: new Date(form.startDate).toISOString(),
			endDate: new Date(form.endDate).toISOString(),
			durationDays: Number(form.durationDays),
			requiredSubmissions: Number(form.requiredSubmissions),
			maxParticipants: form.maxParticipants ? Number(form.maxParticipants) : null,
			relatedProjectIds: form.relatedProjectIds,
		};
		try {
			if (coverFile) {
				const body = new FormData(); body.append("file", coverFile);
				const upload = await api.post("/media", body, { headers: { "Content-Type": "multipart/form-data" } });
				payload.coverImageUrl = upload.data.media.url;
			}
			if (editing) {
				await updateAdminChallenge(editing.id, payload);
				setNotice("Challenge updated.");
			} else {
				await createAdminChallenge(payload);
				setNotice("Draft challenge created. Review it, then publish when ready.");
			}
			setShowForm(false);
			await refresh();
		} catch (cause) { setFormError(adminError(cause, "Unable to save this challenge.")); }
		finally { setSaving(false); }
	}

	async function setStatus(challenge: AdminChallenge, status: "DRAFT" | "PENDING_REVIEW" | "ACTIVE" | "PAUSED" | "COMPLETED") {
		setSavingId(challenge.id);
		setError("");
		try {
			const updated = await updateAdminChallenge(challenge.id, { status });
			setItems((current) => current.map((item) => item.id === updated.id ? { ...item, ...updated } : item));
			setNotice(status === "ACTIVE" ? (challenge.status === "PAUSED" ? "Challenge resumed." : "Challenge published.") : status === "PENDING_REVIEW" ? "Challenge submitted for review." : status === "PAUSED" ? "Challenge paused." : status === "COMPLETED" ? "Challenge closed." : "Challenge returned to draft.");
			const nextStats = await getAdminChallengeStats(); setStats(nextStats);
		} catch (cause) { setError(adminError(cause, "Unable to update challenge status.")); }
		finally { setSavingId(""); }
	}

	async function archive(challenge: AdminChallenge) {
		setSavingId(challenge.id);
		setError("");
		try {
			await archiveAdminChallenge(challenge.id);
			setItems((current) => current.map((item) => item.id === challenge.id ? { ...item, status: "ARCHIVED", computedStatus: "ARCHIVED" } : item));
			setNotice("Challenge archived. Existing participation and evidence records are retained.");
			setStats(await getAdminChallengeStats());
		} catch (cause) { setError(adminError(cause, "Unable to archive this challenge.")); }
		finally { setSavingId(""); }
	}

	async function viewParticipants(challenge: AdminChallenge) {
		setParticipantChallenge(challenge);
		setParticipants([]);
		setParticipantsLoading(true);
		try { setParticipants(await getAdminChallengeParticipants(challenge.id)); }
		catch (cause) { setError(adminError(cause, "Unable to load participants.")); setParticipantChallenge(null); }
		finally { setParticipantsLoading(false); }
	}

	async function viewSubmissions(challenge: AdminChallenge) {
		setSubmissionChallenge(challenge); setSubmissions([]); setSubmissionsLoading(true); setSubmissionNotes({});
		try { setSubmissions(await getAdminChallengeSubmissions(challenge.id)); }
		catch (cause) { setError(adminError(cause, "Unable to load challenge submissions.")); setSubmissionChallenge(null); }
		finally { setSubmissionsLoading(false); }
	}

	async function reviewSubmission(submission: AdminChallengeSubmission, status: "VERIFIED" | "NEEDS_INFO" | "REJECTED") {
		if (!submissionChallenge) return;
		setSavingId(submission.id); setError("");
		try {
			await reviewAdminChallengeSubmission(submissionChallenge.id, submission.id, status, submissionNotes[submission.id] ?? "");
			setSubmissions(await getAdminChallengeSubmissions(submissionChallenge.id));
			setAllSubmissions(await getAllAdminChallengeSubmissions());
			setStats(await getAdminChallengeStats());
			setNotice(status === "VERIFIED" ? "Evidence verified and eligible points awarded." : status === "NEEDS_INFO" ? "Correction request sent to the student." : "Submission rejected.");
		} catch (cause) { setError(adminError(cause, "Unable to review challenge evidence.")); }
		finally { setSavingId(""); }
	}

	function openSubmission(submission: AdminChallengeSubmission) {
		const challenge = items.find((item) => item.id === submission.challengeId);
		if (!challenge) { setError("The challenge connected to this submission is unavailable."); return; }
		setSubmissionChallenge(challenge);
		setSubmissions([submission]);
		setSubmissionNotes({ [submission.id]: submission.reviewNote ?? "" });
	}

	async function exportReport(challenge: AdminChallenge) {
		setSavingId(challenge.id); setError("");
		try {
			const [people, evidence] = await Promise.all([getAdminChallengeParticipants(challenge.id), getAdminChallengeSubmissions(challenge.id)]);
			const rows = [["Challenge", "Record type", "Name", "Email", "Status", "Progress or points", "Date", "Description"],
				...people.map((person) => [challenge.title, "Participant", person.name, person.email, person.status, `${person.progress}% progress`, person.joinedAt ?? "", ""]),
				...evidence.map((item) => [challenge.title, "Submission", item.studentName, item.studentEmail, item.status, `${item.quantity ?? 0} units`, item.createdAt ?? "", item.description])];
			const csv = rows.map((row) => row.map(escapeCsv).join(",")).join("\r\n");
			const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
			const anchor = document.createElement("a"); anchor.href = url; anchor.download = `${challenge.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-report.csv`; anchor.click(); URL.revokeObjectURL(url);
		} catch (cause) { setError(adminError(cause, "Unable to export the challenge report.")); }
		finally { setSavingId(""); }
	}

	const tabs = ["ALL", "DRAFT", "PENDING_REVIEW", "UPCOMING", "ACTIVE", "PAUSED", "COMPLETED", "EXPIRED", "ARCHIVED"];
	const matchingItems = items.filter((challenge) => {
		const haystack = `${challenge.title} ${challenge.description} ${challenge.category ?? ""}`.toLowerCase();
		if (search.trim() && !haystack.includes(search.trim().toLowerCase())) return false;
		const status = String(challenge.status ?? "DRAFT").toUpperCase();
		const computed = String(challenge.computedStatus ?? status).toUpperCase();
		if (tab === "ALL") return true;
		if (tab === "EXPIRED") return status !== "COMPLETED" && computed === "COMPLETED";
		if (tab === "COMPLETED") return status === "COMPLETED";
		if (tab === "ACTIVE" || tab === "UPCOMING") return computed === tab;
		return status === tab;
	});
	const matchingSubmissions = allSubmissions.filter((submission) => {
		const status = submission.status === "NEEDS_INFO" ? "CHANGES_REQUESTED" : submission.status;
		if (submissionFilter !== "ALL" && status !== submissionFilter) return false;
		const haystack = `${submission.studentName} ${submission.studentEmail} ${submission.studentNumber ?? ""} ${submission.challengeTitle ?? ""} ${submission.description}`.toLowerCase();
		return !search.trim() || haystack.includes(search.trim().toLowerCase());
	});

	return <main className="admin-content"><div className="page-container">
		<div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-black uppercase tracking-wider text-[#789087]">MANAGEMENT / CHALLENGES</p><h1 className="mt-2 text-3xl font-black text-[#183529]">Sustainability Challenges</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[#77847d]">Create focused activities, publish clear completion rules, and verify student evidence before rewards are issued.</p></div><button onClick={startCreate} className="admin-btn-primary"><Plus size={16} />Create challenge</button></div>
		{notice && <div role="status" className="mb-4 rounded-xl border border-[#cfe4d4] bg-[#eff8f1] p-3 text-sm text-[#285c36]">{notice}<button type="button" onClick={() => setNotice("")} className="ml-3 font-bold underline">Dismiss</button></div>}
		{error && <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]"><span>{error}</span><button type="button" onClick={() => void refresh()} className="font-bold underline">Retry</button></div>}
		<div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{[["Total Challenges", stats?.total], ["Drafts", stats?.drafts], ["Pending Review", stats?.pendingReview], ["Published", stats?.published], ["Active", stats?.active], ["Upcoming", stats?.upcoming], ["Completed", stats?.completed], ["Expired", stats?.expired], ["Submissions Pending", stats?.pendingSubmissions]].map(([label, value]) => <article key={String(label)} className="admin-card p-4"><p className="text-xs font-bold text-[#718278]">{label}</p><p className="mt-2 text-2xl font-black text-[#183529]">{typeof value === "number" ? value.toLocaleString() : "—"}</p></article>)}</div>
		<div role="tablist" aria-label="Challenge management views" className="mb-4 flex gap-2"><button type="button" role="tab" aria-selected={view === "CHALLENGES"} onClick={() => setView("CHALLENGES")} className={view === "CHALLENGES" ? "admin-btn-primary" : "admin-btn-secondary"}>Challenges</button><button type="button" role="tab" aria-selected={view === "SUBMISSIONS"} onClick={() => { setView("SUBMISSIONS"); void refreshAllSubmissions(); }} className={view === "SUBMISSIONS" ? "admin-btn-primary" : "admin-btn-secondary"}>Submissions <span className="ml-1 rounded-full bg-black/10 px-2 py-0.5">{stats?.pendingSubmissions ?? 0}</span></button></div>
{view === "SUBMISSIONS" && <section className="admin-card mb-4 overflow-hidden"><div className="flex flex-col justify-between gap-4 border-b border-[#e6ece7] p-5 lg:flex-row lg:items-center"><div><h2 className="font-black text-[#183529]">Challenge submissions</h2><p className="mt-1 text-xs text-[#7b8881]">Review evidence across all challenges. Approval and reward processing stay connected to the selected challenge record.</p></div><div className="flex flex-wrap gap-2"><label className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#849087]" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search student or challenge" aria-label="Search challenge submissions" className="h-10 w-full rounded-lg border border-[#d9e5dc] pl-9 pr-3 text-sm sm:w-64" /></label><button type="button" onClick={() => void refreshAllSubmissions()} className="admin-btn-secondary">Refresh</button></div></div><div className="flex gap-1 overflow-x-auto border-b border-[#e6ece7] px-4">{[["ALL", "All"], ["PENDING", "Pending"], ["CHANGES_REQUESTED", "Changes requested"], ["VERIFIED", "Approved"], ["REJECTED", "Rejected"]].map(([value, label]) => <button type="button" key={value} onClick={() => setSubmissionFilter(value)} className={`whitespace-nowrap border-b-2 px-3 py-3 text-xs font-extrabold ${submissionFilter === value ? "border-[#0f5132] text-[#0f5132]" : "border-transparent text-[#718278]"}`}>{label}</button>)}</div>{submissionsLoading ? <p className="p-6 text-sm text-[#77847d]">Loading submissions…</p> : matchingSubmissions.length ? <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-[#f5f8f5] text-[11px] uppercase tracking-wide text-[#718278]"><tr><th className="px-5 py-3">Student</th><th className="px-5 py-3">Challenge</th><th className="px-5 py-3">Submitted</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-[#edf1ee]">{matchingSubmissions.map((submission) => <tr key={submission.id}><td className="px-5 py-4"><p className="font-bold text-[#30483b]">{submission.studentName}</p>{submission.isDemo && <DemoDataBadge className="mt-1" /> }<p className="mt-1 text-xs text-[#7b8881]">{submission.studentNumber || submission.studentEmail || submission.studentId || "Student profile unavailable"}</p></td><td className="px-5 py-4 font-semibold text-[#405349]">{submission.challengeTitle ?? items.find((item) => item.id === submission.challengeId)?.title ?? "Challenge unavailable"}</td><td className="px-5 py-4 text-xs text-[#718278]">{formatDate(submission.createdAt)}</td><td className="px-5 py-4"><StatusPill status={submission.status === "NEEDS_INFO" ? "CHANGES_REQUESTED" : submission.status} /></td><td className="px-5 py-4 text-right"><button type="button" onClick={() => openSubmission(submission)} className="admin-btn-secondary">{["PENDING", "NEEDS_INFO"].includes(submission.status) ? "Review" : "View"}</button></td></tr>)}</tbody></table></div> : <div className="p-10 text-center"><FileCheck2 size={22} className="mx-auto text-[#789087]" /><h3 className="mt-3 font-black text-[#183529]">No submissions in this view</h3><p className="mt-1 text-sm text-[#77847d]">Submitted challenge evidence will appear here for review.</p></div>}</section>}<div className={view === "CHALLENGES" ? "admin-card overflow-hidden" : "admin-card overflow-hidden hidden"}><div className="flex flex-col justify-between gap-4 border-b border-[#e6ece7] p-5 lg:flex-row lg:items-center"><div><h2 className="font-black text-[#183529]">Challenge catalogue</h2><p className="mt-1 text-xs text-[#7b8881]">{loading ? "Loading records…" : `${matchingItems.length} of ${items.length} challenges`}</p></div><div className="flex flex-wrap gap-2"><label className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#849087]" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search challenges" aria-label="Search challenges" className="h-10 w-full rounded-lg border border-[#d9e5dc] pl-9 pr-3 text-sm sm:w-56" /></label><button onClick={() => void refresh()} className="admin-btn-secondary">Refresh</button></div></div>
			<div className="flex gap-1 overflow-x-auto border-b border-[#e6ece7] px-4">{tabs.map((value) => <button key={value} onClick={() => setTab(value)} className={`whitespace-nowrap border-b-2 px-3 py-3 text-xs font-extrabold ${tab === value ? "border-[#0f5132] text-[#0f5132]" : "border-transparent text-[#718278] hover:text-[#30483b]"}`}>{value.replaceAll("_", " ")}</button>)}</div>
			{loading ? <p className="p-6 text-sm text-[#77847d]">Loading challenges…</p> : matchingItems.length ? <div className="grid gap-4 p-4 xl:grid-cols-2">{matchingItems.map((challenge) => <article key={challenge.id} className="overflow-hidden rounded-xl border border-[#e2eae4] bg-white"><div className="relative h-36 overflow-hidden bg-gradient-to-br from-[#0e5138] via-[#277d5c] to-[#73b66e]">{challenge.coverImageUrl ? <img src={challenge.coverImageUrl} alt={challenge.title} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-white/90"><Trophy size={38} strokeWidth={1.4} /></div>}<span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-black uppercase ${statusClass(challenge.computedStatus ?? challenge.status)}`}>{(challenge.computedStatus ?? challenge.status ?? "DRAFT").replaceAll("_", " ")}</span><span className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-black text-[#8b641d]">{challenge.points} pts</span></div><div className="p-4"><div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#718278]"><span>{challenge.category ?? "Other"}</span><span>·</span><span>{challenge.difficulty ?? "Difficulty unset"}</span><span>·</span><span>{challenge.participants ?? 0}{challenge.maxParticipants ? ` / ${challenge.maxParticipants}` : ""} participants</span></div><div className="mt-2">{challenge.isDemo && <DemoDataBadge />}</div><h3 className="mt-2 text-lg font-black text-[#183529]">{challenge.title}</h3><p className="mt-1 line-clamp-2 text-sm leading-5 text-[#77847d]">{challenge.description}</p><div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#77847d]">{(challenge.sdgNumbers?.length ? challenge.sdgNumbers : [challenge.sdgId]).map((number) => <span key={number} className="rounded-full bg-[#edf6ef] px-2 py-1 font-bold text-[#316143]">SDG {number}</span>)}<span className="inline-flex items-center gap-1"><CalendarDays size={13} />{dateRange(challenge.startDate, challenge.endDate ?? challenge.deadline)}</span></div><div className="mt-4 flex flex-wrap gap-2"><a href={`${(process.env.NEXT_PUBLIC_FRONTEND_URL || "http://localhost:3000").replace(/\/+$/, "")}/challenges/${encodeURIComponent(challenge.slug || challenge.id)}`} target="_blank" rel="noreferrer" className="admin-btn-secondary"><Eye size={14} />Preview</a><button disabled={savingId === challenge.id} onClick={() => void viewParticipants(challenge)} className="admin-btn-secondary"><Users size={14} />Participants</button><button disabled={savingId === challenge.id} onClick={() => void viewSubmissions(challenge)} className="admin-btn-secondary"><FileCheck2 size={14} />Submissions</button><button disabled={savingId === challenge.id} onClick={() => void exportReport(challenge)} className="admin-btn-secondary"><Download size={14} />Export</button>{challenge.status !== "ARCHIVED" && <button disabled={savingId === challenge.id} onClick={() => startEdit(challenge)} className="admin-btn-secondary"><Edit3 size={14} />Edit</button>}{challenge.status === "DRAFT" && <button disabled={savingId === challenge.id} onClick={() => void setStatus(challenge, "PENDING_REVIEW")} className="admin-btn-primary">Submit for review</button>}{challenge.status === "PENDING_REVIEW" && <><button disabled={savingId === challenge.id} onClick={() => void setStatus(challenge, "DRAFT")} className="admin-btn-secondary">Return to draft</button><button disabled={savingId === challenge.id} onClick={() => void setStatus(challenge, "ACTIVE")} className="admin-btn-primary"><CheckCircle2 size={14} />Publish</button></>}{challenge.status === "PAUSED" && <button disabled={savingId === challenge.id} onClick={() => void setStatus(challenge, "ACTIVE")} className="admin-btn-primary"><Play size={14} />Resume</button>}{["ACTIVE", "PUBLISHED"].includes(String(challenge.status)) && <><button disabled={savingId === challenge.id} onClick={() => void setStatus(challenge, "PAUSED")} className="admin-btn-secondary"><Pause size={14} />Pause</button><button disabled={savingId === challenge.id} onClick={() => void setStatus(challenge, "COMPLETED")} className="admin-btn-secondary">Close</button></>}{challenge.status !== "ARCHIVED" && <button disabled={savingId === challenge.id} onClick={() => void archive(challenge)} className="admin-btn-danger">Archive</button>}</div></div></article>)}</div> : <div className="p-10 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#eaf4ec] text-[#0f5132]"><Trophy size={21} /></div><h3 className="mt-4 font-black text-[#183529]">No challenges in this view</h3><p className="mt-2 text-sm text-[#77847d]">Create a draft challenge or change the selected status filter.</p><button onClick={startCreate} className="admin-btn-primary mt-5"><Plus size={16} />Create challenge</button></div>}
		</div>

		{showForm && <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowForm(false); }}><section role="dialog" aria-modal="true" aria-labelledby="challenge-form-title" className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"><div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#e6ece7] bg-white p-5"><div><p className="text-[10px] font-black uppercase tracking-widest text-[#789087]">ADMINISTRATOR</p><h2 id="challenge-form-title" className="mt-1 text-xl font-black text-[#183529]">{editing ? "Edit challenge" : "Create challenge draft"}</h2></div><button onClick={() => setShowForm(false)} aria-label="Close" className="rounded-lg bg-[#f1f4f2] p-2"><X size={18} /></button></div><form onSubmit={submit} className="space-y-4 p-5 sm:p-7">
			<Field label="Title"><input required minLength={3} maxLength={150} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className={inputClass} /></Field>
			<Field label="Description"><textarea required minLength={10} maxLength={3000} rows={4} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className={`${inputClass} h-auto py-3`} /></Field>
			<Field label="Objective"><textarea required minLength={10} maxLength={1000} rows={2} value={form.objective} onChange={(event) => setForm({ ...form, objective: event.target.value })} className={`${inputClass} h-auto py-3`} placeholder="What should students achieve?" /></Field>
			<div className="grid gap-4 sm:grid-cols-2"><Field label="Cover image (JPEG, PNG, WebP or GIF; up to 5 MB)"><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => setCoverFile(event.target.files?.[0] ?? null)} className={`${inputClass} py-2`} /><span className="mt-1 block text-[11px] font-normal text-[#849087]">{coverFile?.name ?? (form.coverImageUrl ? "Current cover image is saved." : "Optional cover image")}</span></Field><Field label="Or cover image URL"><input type="url" value={form.coverImageUrl} onChange={(event) => setForm({ ...form, coverImageUrl: event.target.value })} className={inputClass} placeholder="https://…" /></Field></div>
			<div className="grid gap-4 sm:grid-cols-2"><Field label="Category"><select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className={inputClass}>{["Water", "Water Conservation", "Energy", "Waste", "Climate", "Environment", "Education", "Community", "Health", "Technology", "Agriculture", "Other"].map((category) => <option key={category}>{category}</option>)}</select></Field><Field label="Related published projects (optional)"><select multiple value={form.relatedProjectIds} onChange={(event) => setForm({ ...form, relatedProjectIds: Array.from(event.target.selectedOptions, (option) => option.value) })} className={`${inputClass} h-28 py-2`}>{projects.map((project) => <option key={project.id} value={project.id}>{project.title}</option>)}</select><span className="mt-1 block text-[11px] font-normal text-[#849087]">Use Ctrl or Command to select multiple projects.</span></Field></div>
			<Field label="Associated SDGs"><select multiple required value={form.sdgNumbers.map(String)} onChange={(event) => setForm({ ...form, sdgNumbers: Array.from(event.target.selectedOptions, (option) => Number(option.value)) })} className={`${inputClass} h-36 py-2`}>{Array.from({ length: 17 }, (_, index) => <option key={index + 1} value={index + 1}>SDG {index + 1}</option>)}</select><span className="mt-1 block text-[11px] font-normal text-[#849087]">Use Ctrl or Command to select more than one goal.</span></Field>
			<div className="grid gap-4 sm:grid-cols-3"><Field label="Difficulty"><select value={form.difficulty} onChange={(event) => setForm({ ...form, difficulty: event.target.value as AdminChallengeInput["difficulty"] })} className={inputClass}><option value="Easy">Beginner</option><option value="Medium">Intermediate</option><option value="Hard">Advanced</option></select></Field><Field label="Reward points"><input required type="number" min={0} max={10000} value={form.points} onChange={(event) => setForm({ ...form, points: event.target.value })} className={inputClass} /></Field><Field label="Evidence required"><select value={form.evidenceType} onChange={(event) => setForm({ ...form, evidenceType: event.target.value as AdminChallengeInput["evidenceType"] })} className={inputClass}><option value="PHOTO_AND_DESCRIPTION">Photo + description</option><option value="PHOTO">Photo</option><option value="DESCRIPTION">Description</option><option value="DOCUMENT">Document link</option><option value="DAILY_LOG">Daily log + photo</option></select></Field></div>
			<div className="grid gap-4 sm:grid-cols-2"><Field label="Starts (local time)"><input required type="datetime-local" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} className={inputClass} /></Field><Field label="Ends / deadline (local time)"><input required type="datetime-local" value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} className={inputClass} /></Field></div>
			<div className="grid gap-4 sm:grid-cols-3"><Field label="Duration (days)"><input required type="number" min={1} max={3650} value={form.durationDays} onChange={(event) => setForm({ ...form, durationDays: event.target.value })} className={inputClass} /></Field><Field label="Verified submissions needed"><input required type="number" min={1} max={20} value={form.requiredSubmissions} onChange={(event) => setForm({ ...form, requiredSubmissions: event.target.value })} className={inputClass} /></Field><Field label="Maximum participants (optional)"><input type="number" min={1} max={1000000} value={form.maxParticipants} onChange={(event) => setForm({ ...form, maxParticipants: event.target.value })} className={inputClass} placeholder="No limit" /></Field></div>
			<Field label="Instructions (one step per line)"><textarea required minLength={3} rows={4} value={form.instructions} onChange={(event) => setForm({ ...form, instructions: event.target.value })} className={`${inputClass} h-auto py-3`} placeholder="Explain exactly what students should do" /></Field>
			<Field label="Student activities (one per line: title | instructions)"><textarea rows={5} value={form.tasksText} onChange={(event) => setForm({ ...form, tasksText: event.target.value })} className={`${inputClass} h-auto py-3`} placeholder={"Day 1: Observe water use | Record where water is used\nDay 2: Close taps | Avoid leaving taps running"} /><span className="mt-1 block text-[11px] font-normal text-[#849087]">Students can mark activities as self-reported. This never replaces admin evidence verification.</span></Field>
			<Field label="Completion requirements (one per line)"><textarea required minLength={3} rows={3} value={form.requirements} onChange={(event) => setForm({ ...form, requirements: event.target.value })} className={`${inputClass} h-auto py-3`} placeholder="Describe what must be verified for completion" /></Field>
			<Field label="Terms and safety instructions (optional)"><textarea maxLength={3000} rows={3} value={form.termsAndSafety} onChange={(event) => setForm({ ...form, termsAndSafety: event.target.value })} className={`${inputClass} h-auto py-3`} placeholder="Safety precautions, privacy terms, and participation rules" /></Field>
			<p className="rounded-xl bg-[#f5f8f5] p-3 text-xs leading-5 text-[#68776f]">Challenges are saved as drafts. Submit a complete challenge for review, then publish it. Reward points are issued only after verified evidence completes the required submissions.</p>
			{formError && <p role="alert" className="rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{formError}</p>}
			<div className="flex justify-end gap-3 border-t border-[#edf1ee] pt-4"><button type="button" onClick={() => setShowForm(false)} className="admin-btn-secondary">Cancel</button><button disabled={saving} className="admin-btn-primary"><Save size={15} />{saving ? "Saving…" : editing ? "Save changes" : "Create draft"}</button></div>
			</form></section></div>}

		{participantChallenge && <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setParticipantChallenge(null); }}><section role="dialog" aria-modal="true" aria-labelledby="participants-title" className="max-h-[80vh] w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"><div className="flex items-center justify-between border-b border-[#e6ece7] p-5"><div><p className="text-[10px] font-black uppercase tracking-widest text-[#789087]">PARTICIPATION</p><h2 id="participants-title" className="mt-1 text-lg font-black text-[#183529]">{participantChallenge.title}</h2></div><button onClick={() => setParticipantChallenge(null)} aria-label="Close participants" className="rounded-lg bg-[#f1f4f2] p-2"><X size={18} /></button></div><div className="max-h-[65vh] overflow-y-auto p-5">{participantsLoading ? <p className="text-sm text-[#77847d]">Loading participants…</p> : participants.length ? <div className="divide-y divide-[#edf1ee]">{participants.map((person) => <div key={person.userId} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="text-sm font-bold text-[#30483b]">{person.name}</p><p className="text-xs text-[#7b8881]">{person.email || "Email unavailable"}</p></div><div className="text-right"><span className="rounded-full bg-[#edf6ef] px-2.5 py-1 text-[11px] font-bold text-[#316143]">{person.status}</span><p className="mt-1 text-xs text-[#7b8881]">{person.progress}% progress</p></div></div>)}</div> : <div className="py-10 text-center text-sm text-[#77847d]"><Eye size={20} className="mx-auto mb-2" />No participants yet.</div>}</div></section></div>}
		{submissionChallenge && <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-3 sm:p-5" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSubmissionChallenge(null); }}><section role="dialog" aria-modal="true" aria-labelledby="submissions-title" className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"><header className="flex items-center justify-between border-b border-[#e6ece7] p-5"><div><p className="text-[10px] font-black uppercase tracking-widest text-[#789087]">EVIDENCE REVIEW</p><h2 id="submissions-title" className="mt-1 text-lg font-black text-[#183529]">{submissionChallenge.title}</h2></div><button onClick={() => setSubmissionChallenge(null)} aria-label="Close submissions" className="rounded-lg bg-[#f1f4f2] p-2"><X size={18} /></button></header><div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">{submissionsLoading ? <p className="py-10 text-center text-sm text-[#77847d]">Loading challenge submissions…</p> : submissions.length ? submissions.map((submission) => <article key={submission.id} className="rounded-xl border border-[#e1e9e3] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-extrabold text-[#30483b]">{submission.studentName}</p><p className="mt-1 text-xs text-[#718278]">{submission.studentEmail} · {formatDate(submission.createdAt)}</p></div><StatusPill status={submission.status === "NEEDS_INFO" ? "CHANGES_REQUESTED" : submission.status} /></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#52645a]">{submission.description}</p>{submission.measurableResult && <p className="mt-2 rounded-lg bg-[#f5f8f5] p-3 text-sm text-[#52645a]"><strong>Measured result:</strong> {submission.measurableResult}</p>}{submission.completedTaskIds?.length ? <div className="mt-3 rounded-lg bg-[#f5f8f5] p-3"><p className="text-xs font-extrabold text-[#405349]">Completed activity records</p><ul className="mt-2 list-inside list-disc space-y-1 text-xs text-[#718278]">{submission.completedTaskIds.map((taskId) => <li key={taskId}>{submissionChallenge.tasks?.find((task) => task.id === taskId)?.title ?? taskId}</li>)}</ul></div> : null}{submission.completionDate && <p className="mt-2 text-xs text-[#718278]">Completion date: {formatDate(submission.completionDate)}</p>}{(submission.evidenceUrls?.length ? submission.evidenceUrls : submission.evidenceUrl ? [submission.evidenceUrl] : []).map((url, index) => <a key={`${url}-${index}`} href={url} target="_blank" rel="noreferrer" className="mr-3 mt-3 inline-flex text-xs font-bold text-[#0f5132] underline">View evidence {index + 1}</a>)}{submission.reviewNote && <p className="mt-2 text-xs text-[#718278]">Review note: {submission.reviewNote}</p>}{submission.reviewHistory?.length ? <details className="mt-3 rounded-lg bg-[#f5f8f5] p-3"><summary className="cursor-pointer text-xs font-extrabold text-[#405349]">Review history ({submission.reviewHistory.length})</summary><ol className="mt-2 space-y-2 text-xs text-[#718278]">{submission.reviewHistory.map((entry, index) => <li key={`${entry.status}-${index}`}><strong>{entry.status === "NEEDS_INFO" ? "CHANGES REQUESTED" : entry.status.replaceAll("_", " ")}</strong>{entry.createdAt ? ` · ${formatDate(entry.createdAt)}` : ""}{entry.note && <p className="mt-1 whitespace-pre-wrap">{entry.note}</p>}</li>)}</ol></details> : null}{["PENDING", "NEEDS_INFO"].includes(submission.status) && <><textarea value={submissionNotes[submission.id] ?? ""} onChange={(event) => setSubmissionNotes((current) => ({ ...current, [submission.id]: event.target.value }))} maxLength={1000} rows={2} placeholder="Add a verification note; a reason is required for changes or rejection" className="mt-4 w-full rounded-lg border border-[#d9e5dc] p-3 text-sm" /><div className="mt-2 flex flex-wrap justify-end gap-2"><button type="button" disabled={savingId === submission.id || (submissionNotes[submission.id] ?? "").trim().length < 5} onClick={() => void reviewSubmission(submission, "NEEDS_INFO")} className="admin-btn-secondary disabled:opacity-50">Request changes</button><button type="button" disabled={savingId === submission.id || (submissionNotes[submission.id] ?? "").trim().length < 5} onClick={() => void reviewSubmission(submission, "REJECTED")} className="admin-btn-danger disabled:opacity-50">Reject</button><button type="button" disabled={savingId === submission.id} onClick={() => void reviewSubmission(submission, "VERIFIED")} className="admin-btn-primary disabled:opacity-50"><CheckCircle2 size={14} />Verify evidence</button></div></>}</article>) : <div className="py-12 text-center text-sm text-[#77847d]"><FileCheck2 size={23} className="mx-auto mb-2 text-[#7c9d86]" />No submissions have been made for this challenge.</div>}</div></section></div>}
	</div></main>;
}

function toLocalInput(value?: string | Date) {
	const date = value ? new Date(value) : new Date();
	if (Number.isNaN(date.getTime())) return "";
	const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
	return local.toISOString().slice(0, 16);
}

function lines(value: string) { return value.split("\n").map((line) => line.trim()).filter(Boolean); }
function parseTaskLines(value: string, evidenceType: AdminChallengeInput["evidenceType"]) {
	return lines(value).map((line) => {
		const [title, ...instructionParts] = line.split("|");
		const cleanTitle = title.trim();
		return { title: cleanTitle, instructions: instructionParts.join("|").trim() || cleanTitle, evidenceType };
	});
}
function escapeCsv(value: unknown) {
	const text = String(value ?? "");
	const safe = /^[\t\r=+\-@]/.test(text) ? `'${text}` : text;
	return `"${safe.replaceAll('"', '""')}"`;
}
function dateRange(start?: string, end?: string) {
	if (!start || !end) return "Dates not set";
	const format = (value: string) => new Date(value).toLocaleDateString();
	return `${format(start)} – ${format(end)}`;
}
function formatDate(value?: string) {
	if (!value) return "Date unavailable";
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString();
}
function statusClass(status?: string) {
	if (["ACTIVE", "PUBLISHED", "VERIFIED"].includes(status ?? "")) return "bg-[#e5f4e9] text-[#21613b]";
	if (["UPCOMING", "PENDING_REVIEW", "PENDING", "NEEDS_INFO"].includes(status ?? "")) return "bg-[#eef5ff] text-[#305f9b]";
	if (["COMPLETED"].includes(status ?? "")) return "bg-[#f2eefb] text-[#694e9b]";
	if (["ARCHIVED", "PAUSED"].includes(status ?? "")) return "bg-[#f1f3f2] text-[#6e7a73]";
	if (["REJECTED"].includes(status ?? "")) return "bg-[#fff0f1] text-[#a52b36]";
	return "bg-[#fff5df] text-[#8b641d]";
}

function StatusPill({ status }: { status: string }) { return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-black uppercase ${statusClass(status)}`}>{status.replaceAll("_", " ")}</span>; }

const inputClass = "mt-2 h-11 w-full rounded-xl border border-[#dce6df] bg-white px-3 text-sm outline-none focus:border-[#75a77f] focus:ring-4 focus:ring-[#75a77f]/10";
function Field({ label, children }: { label: string; children: React.ReactNode }) {
	return <label className="block text-sm font-bold text-[#405349]">{label}{children}</label>;
}
