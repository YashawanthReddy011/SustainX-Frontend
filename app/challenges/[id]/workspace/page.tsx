"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ChangeEvent, FormEvent, ReactNode } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, Circle, Clock3, FileCheck2, RefreshCw, ShieldCheck, UploadCloud } from "lucide-react";
import api from "../../../../lib/api";
import type { Activity, Challenge, ChallengeTask, ChallengeTaskProgress } from "../../../../types";
import { createActivity, getApiError, getChallenge, resubmitChallengeSubmission, updateChallengeTaskProgress } from "../../../../services/platform.service";
import { useAuth } from "../../../../hooks/useAuth";
import { useChallengeRealtime } from "../../../../hooks/useChallengeRealtime";

type TaskDraft = { description: string; evidenceUrl: string };

export default function ChallengeWorkspacePage() {
	const { id } = useParams<{ id: string }>();
	const router = useRouter();
	const { user, isAuthenticated, loading: authLoading } = useAuth();
	const [challenge, setChallenge] = useState<Challenge | null>(null);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [savingTaskId, setSavingTaskId] = useState("");
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");
	const [retryKey, setRetryKey] = useState(0);
	const [taskDrafts, setTaskDrafts] = useState<Record<string, TaskDraft>>({});
	const [evidenceFiles, setEvidenceFiles] = useState<File[]>([]);
	const [submissionForm, setSubmissionForm] = useState({ title: "", description: "", measurableResult: "", completionDate: new Date().toISOString().slice(0, 10), evidenceUrl: "" });

	const refresh = useCallback(async () => {
		const data = await getChallenge(id);
		setChallenge(data);
		const drafts: Record<string, TaskDraft> = {};
		for (const progress of data.myTaskProgress ?? []) drafts[progress.taskId] = { description: progress.description ?? "", evidenceUrl: progress.evidenceUrls?.[0] ?? "" };
		setTaskDrafts(drafts);
		const latest = data.mySubmissions?.[0];
		if (latest?.status === "NEEDS_INFO") setSubmissionForm({ title: latest.title ?? data.title, description: latest.description ?? "", measurableResult: latest.measurableResult ?? "", completionDate: latest.completionDate ? new Date(latest.completionDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10), evidenceUrl: latest.evidenceUrls?.[0] ?? latest.evidenceUrl ?? "" });
		else if (!latest) setSubmissionForm((current) => ({ ...current, title: data.title }));
	}, [id]);

	useEffect(() => {
		if (authLoading) return;
		if (!isAuthenticated) { router.replace(`/login?portal=STUDENT&next=${encodeURIComponent(`/challenges/${id}/workspace`)}`); return; }
		if (user?.role !== "STUDENT") { router.replace("/dashboard"); return; }
		let active = true;
		setLoading(true);
		setError("");
		getChallenge(id).then((data) => {
			if (!active) return;
			setChallenge(data);
			const drafts: Record<string, TaskDraft> = {};
			for (const progress of data.myTaskProgress ?? []) drafts[progress.taskId] = { description: progress.description ?? "", evidenceUrl: progress.evidenceUrls?.[0] ?? "" };
			setTaskDrafts(drafts);
			const latest = data.mySubmissions?.[0];
			if (latest?.status === "NEEDS_INFO") setSubmissionForm({ title: latest.title ?? data.title, description: latest.description ?? "", measurableResult: latest.measurableResult ?? "", completionDate: latest.completionDate ? new Date(latest.completionDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10), evidenceUrl: latest.evidenceUrls?.[0] ?? latest.evidenceUrl ?? "" });
			else setSubmissionForm((current) => ({ ...current, title: data.title }));
		}).catch((cause) => { if (active) setError(getApiError(cause, "Unable to load this challenge workspace.")); }).finally(() => { if (active) setLoading(false); });
		return () => { active = false; };
	}, [authLoading, isAuthenticated, user?.role, router, id, retryKey]);

	useChallengeRealtime(isAuthenticated, () => { setRetryKey((key) => key + 1); }, id);

	const tasks = useMemo(() => challenge?.tasks?.length ? challenge.tasks : (challenge?.instructions ?? []).map((instruction, index) => ({ id: `instruction-${index + 1}`, title: `Step ${index + 1}`, instructions: instruction } satisfies ChallengeTask)), [challenge]);
	const progressById = useMemo(() => new Map((challenge?.myTaskProgress ?? []).map((item) => [item.taskId, item])), [challenge?.myTaskProgress]);
	const completedTasks = tasks.filter((task) => progressById.get(task.id)?.completed).length;
	const allTasksComplete = tasks.length > 0 && completedTasks === tasks.length;
	const latestSubmission = challenge?.mySubmissions?.[0];
	const active = challenge?.computedStatus === "ACTIVE";
	const needsEvidence = challenge?.evidenceType !== "DESCRIPTION";
	const hasPendingSubmission = latestSubmission?.status === "PENDING";
	const tasksLocked = Boolean(challenge?.myParticipationStatus === "COMPLETED" || challenge?.mySubmissions?.some((item) => item.status === "PENDING"));
	const canSubmit = Boolean(challenge?.joined && active && allTasksComplete && !hasPendingSubmission && latestSubmission?.status !== "REJECTED" && (challenge.myProgress?.completionPercent ?? 0) < 100);

	async function saveTask(task: ChallengeTask, completed: boolean) {
		if (!challenge) return;
		setSavingTaskId(task.id); setError(""); setNotice("");
		const draft = taskDrafts[task.id] ?? { description: "", evidenceUrl: "" };
		try {
			const saved = await updateChallengeTaskProgress(challenge.id, task.id, { completed, description: draft.description.trim(), ...(draft.evidenceUrl.trim() ? { evidenceUrls: [draft.evidenceUrl.trim()] } : {}) }) as ChallengeTaskProgress & { message?: string };
			setChallenge((current) => current ? { ...current, myTaskProgress: [...(current.myTaskProgress ?? []).filter((item) => item.taskId !== task.id), saved] } : current);
			setNotice(saved.message ?? "Your self-reported activity was saved. It is not verified yet.");
		} catch (cause) { setError(getApiError(cause, "Unable to save activity progress.")); }
		finally { setSavingTaskId(""); }
	}

	async function uploadEvidence(files: File[]) {
		const uploaded = await Promise.all(files.map(async (file) => {
			const body = new FormData(); body.append("file", file);
			const response = await api.post("/media", body, { headers: { "Content-Type": "multipart/form-data" } });
			return String(response.data.media.url);
		}));
		return uploaded;
	}

	async function submitCompletion(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!challenge || !canSubmit) return;
		setSaving(true); setError(""); setNotice("");
		try {
			if (evidenceFiles.some((file) => file.size > 5 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type))) throw new Error("Use JPEG, PNG, WebP, or GIF evidence images up to 5 MB each.");
			let evidenceUrls = evidenceFiles.length ? await uploadEvidence(evidenceFiles) : [];
			if (submissionForm.evidenceUrl.trim()) evidenceUrls = [...evidenceUrls, submissionForm.evidenceUrl.trim()];
			if (needsEvidence && !evidenceUrls.length) throw new Error(challenge.evidenceType === "DOCUMENT" ? "Add a document URL for this challenge." : "Add the evidence required by this challenge.");
			const payload = {
				title: submissionForm.title.trim() || challenge.title,
				description: submissionForm.description.trim(),
				location: "Challenge activity",
				evidenceUrls,
				...(evidenceUrls[0] ? { evidenceUrl: evidenceUrls[0] } : {}),
				measurableResult: submissionForm.measurableResult.trim(),
				completionDate: new Date(`${submissionForm.completionDate}T12:00:00`).toISOString(),
				completedTaskIds: tasks.map((task) => task.id),
				quantity: 1,
				sdgId: challenge.sdgId,
				challengeId: challenge.id,
				category: "Challenge completion",
			};
			if (latestSubmission?.status === "NEEDS_INFO") await resubmitChallengeSubmission(challenge.id, latestSubmission.id, payload);
			else await createActivity(payload);
			setEvidenceFiles([]);
			setNotice("Your challenge completion was submitted for admin verification.");
			await refresh();
		} catch (cause) { setError(getApiError(cause, "Unable to submit this challenge.")); }
		finally { setSaving(false); }
	}

	function onFilesChanged(event: ChangeEvent<HTMLInputElement>) {
		const files = Array.from(event.target.files ?? []);
		if (files.length > 5) { setError("Select up to five evidence images."); setEvidenceFiles([]); return; }
		setError(""); setEvidenceFiles(files);
	}

	if (authLoading || loading) return <section className="section bg-[#f7faf7]"><div className="page-container text-sm text-[#68776f]" role="status">Loading challenge workspace…</div></section>;
	if (!challenge) return <section className="section bg-[#f7faf7]"><div className="page-container"><div className="sustain-card p-6"><p role="alert" className="text-sm text-[#9b343b]">{error || "Challenge not found."}</p><button type="button" onClick={() => setRetryKey((key) => key + 1)} className="btn-secondary mt-4 inline-flex items-center gap-2"><RefreshCw size={14} />Try again</button></div></div></section>;
	if (!challenge.joined) return <section className="section bg-[#f7faf7]"><div className="page-container max-w-3xl"><div className="sustain-card p-7"><Link href={`/challenges/${encodeURIComponent(challenge.id)}`} className="inline-flex items-center gap-2 text-sm font-bold text-[#0f5132]"><ArrowLeft size={15} />Back to challenge</Link><h1 className="mt-5 text-2xl font-black text-[#173526]">Join this challenge to open your workspace</h1><p className="mt-2 text-sm text-[#718278]">Your personal activities and submissions will appear here after participation is registered.</p></div></div></section>;

	return <section className="section bg-[#f7faf7]"><div className="page-container max-w-5xl">
		<Link href={`/challenges/${encodeURIComponent(challenge.id)}`} className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-[#0f5132]"><ArrowLeft size={15} />Challenge details</Link>
		<header className="relative mb-6 overflow-hidden rounded-[2rem] bg-[#103f2b] text-white">{challenge.coverImageUrl && <img src={challenge.coverImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-20" />}<div className="relative p-6 sm:p-9"><p className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wide">{challenge.category ?? "Sustainability"} · SDG {challenge.sdgId}</p><h1 className="mt-4 text-3xl font-black sm:text-4xl">{challenge.title} Workspace</h1><p className="mt-3 max-w-3xl text-sm leading-6 text-[#d1e3d7]">{challenge.objective || challenge.description}</p><div className="mt-5 flex flex-wrap gap-4 text-xs font-semibold text-[#d1e3d7]"><span className="inline-flex items-center gap-1.5"><CalendarDays size={14} />Deadline {formatDate(challenge.endDate ?? challenge.deadline)}</span><span>{completedTasks} / {tasks.length} activities self-reported</span><span>{challenge.points} completion points after verification</span></div></div></header>
		{notice && <div role="status" className="mb-4 rounded-xl border border-[#cfe4d4] bg-[#eff8f1] p-3 text-sm text-[#285c36]">{notice}</div>}{error && <div role="alert" className="mb-4 rounded-xl border border-[#f1d1d3] bg-white p-3 text-sm text-[#9b343b]">{error}</div>}
		<div className="grid gap-6 lg:grid-cols-[1.15fr_.85fr]">
			<div className="space-y-5">
				<section className="sustain-card p-5 sm:p-6"><div className="mb-4 flex items-start justify-between gap-3"><div><h2 className="text-lg font-black text-[#173526]">Your activities</h2><p className="mt-1 text-xs leading-5 text-[#718278]">Checking a box saves self-reported progress only. An administrator separately verifies your final evidence.</p></div><span className="rounded-full bg-[#edf6ef] px-3 py-1 text-xs font-bold text-[#316143]">{completedTasks}/{tasks.length}</span></div><div className="space-y-3">{tasks.map((task, index) => <TaskCard key={task.id} task={task} index={index} progress={progressById.get(task.id)} draft={taskDrafts[task.id] ?? { description: "", evidenceUrl: "" }} locked={!active || tasksLocked} saving={savingTaskId === task.id} onDraft={(draft) => setTaskDrafts((current) => ({ ...current, [task.id]: draft }))} onSave={(completed) => void saveTask(task, completed)} />)}</div>{!active && <p className="mt-4 rounded-xl bg-[#f3f5f3] p-3 text-xs text-[#718278]">This challenge is not currently accepting activity updates.</p>}</section>
				<section id="submission" className="sustain-card scroll-mt-24 p-5 sm:p-6"><div className="mb-4 flex items-center gap-3"><FileCheck2 size={20} className="text-[#0f5132]" /><div><h2 className="text-lg font-black text-[#173526]">Final submission</h2><p className="mt-1 text-xs text-[#718278]">Submit once your activities are recorded. Points follow admin verification.</p></div></div>
					{latestSubmission?.status === "PENDING" ? <div className="rounded-xl bg-[#eef5ff] p-4 text-sm text-[#345a84]"><p className="font-extrabold">Awaiting Admin Review</p><p className="mt-1 text-xs">Submitted {formatDate(latestSubmission.createdAt)}. We’ll update this page when it is reviewed.</p></div> : latestSubmission?.status === "REJECTED" ? <div className="rounded-xl bg-[#fff0f1] p-4 text-sm text-[#913b42]"><p className="font-extrabold">Submission rejected</p><p className="mt-1 text-xs">{latestSubmission.reviewNote || "The admin did not accept this evidence."}</p></div> : latestSubmission?.status === "VERIFIED" && (challenge.myProgress?.completionPercent ?? 0) >= 100 ? <div className="rounded-xl bg-[#edf6ef] p-4 text-sm text-[#285d37]"><p className="font-extrabold">Challenge completed · {challenge.challengePointsEarned ?? 0} points earned</p><p className="mt-1 text-xs">Your verified completion is part of your challenge history.</p></div> : latestSubmission?.status === "NEEDS_INFO" && <div className="mb-4 rounded-xl bg-[#fff7e8] p-4 text-sm text-[#765723]"><p className="font-extrabold">Changes requested</p><p className="mt-1 text-xs">{latestSubmission.reviewNote || "Update the submission and send it for review again."}</p></div>}
					{canSubmit && <form onSubmit={submitCompletion} className="space-y-4"><Field label="Submission title"><input required minLength={3} maxLength={120} value={submissionForm.title} onChange={(event) => setSubmissionForm({ ...submissionForm, title: event.target.value })} className={inputClass} /></Field><Field label="What did you complete?"><textarea required minLength={10} maxLength={2000} rows={4} value={submissionForm.description} onChange={(event) => setSubmissionForm({ ...submissionForm, description: event.target.value })} className={`${inputClass} h-auto py-3`} placeholder="Describe how you followed the challenge activities." /></Field><Field label="Measurable result (optional)"><textarea maxLength={1000} rows={2} value={submissionForm.measurableResult} onChange={(event) => setSubmissionForm({ ...submissionForm, measurableResult: event.target.value })} className={`${inputClass} h-auto py-3`} placeholder="Enter a result you actually measured, if available." /></Field><div className="grid gap-4 sm:grid-cols-2"><Field label="Completion date"><input type="date" required value={submissionForm.completionDate} onChange={(event) => setSubmissionForm({ ...submissionForm, completionDate: event.target.value })} className={inputClass} /></Field><Field label={challenge.evidenceType === "DOCUMENT" ? "Document URL" : "Additional evidence URL (optional)"}><input type="url" required={challenge.evidenceType === "DOCUMENT"} value={submissionForm.evidenceUrl} onChange={(event) => setSubmissionForm({ ...submissionForm, evidenceUrl: event.target.value })} className={inputClass} placeholder="https://…" /></Field></div>{challenge.evidenceType !== "DESCRIPTION" && challenge.evidenceType !== "DOCUMENT" && <Field label="Evidence images (up to 5; each up to 5 MB)"><input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" onChange={onFilesChanged} className={`${inputClass} py-2`} /><span className="mt-1 block text-[11px] font-normal text-[#849087]">Photos are needed only when this challenge’s evidence rule asks for them. You do not need a photo for each activity.</span></Field>}{!allTasksComplete && <p className="rounded-lg bg-[#f3f6f3] p-3 text-xs text-[#718278]">Record each listed activity before submitting the final report.</p>}<button type="submit" disabled={saving || !canSubmit} className="btn-primary w-full justify-center disabled:opacity-50">{saving ? "Submitting…" : latestSubmission?.status === "NEEDS_INFO" ? "Edit and resubmit" : "Submit for verification"}<ArrowRight size={15} /></button></form>}
					{!canSubmit && !latestSubmission && <p className="rounded-xl bg-[#f3f6f3] p-4 text-sm text-[#718278]">{!active ? "This challenge is closed to new submissions." : !allTasksComplete ? "Self-report each configured activity to unlock the final submission." : "Your submission is being reviewed."}</p>}
				</section>
			</div>
			<aside className="space-y-5"><section className="sustain-card p-5"><h2 className="font-extrabold text-[#173526]">Completion requirements</h2><ul className="mt-4 space-y-2">{(challenge.requirements ?? []).map((requirement) => <li key={requirement} className="flex gap-2 text-sm leading-5 text-[#52645a]"><CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[#4f9957]" />{requirement}</li>)}</ul><div className="mt-5 rounded-xl bg-[#f5f8f5] p-3 text-xs leading-5 text-[#68776f]">Required evidence: <strong>{(challenge.evidenceType ?? "PHOTO_AND_DESCRIPTION").replaceAll("_", " ").toLowerCase()}</strong>. Activity checkboxes remain self-reported until your final evidence is reviewed.</div></section>{challenge.termsAndSafety && <section className="sustain-card p-5"><div className="flex items-center gap-2"><ShieldCheck size={17} className="text-[#0f5132]" /><h2 className="font-extrabold text-[#173526]">Terms and safety</h2></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#68776f]">{challenge.termsAndSafety}</p></section>}{latestSubmission?.reviewNote && latestSubmission.status === "NEEDS_INFO" && <section className="sustain-card p-5"><h2 className="font-extrabold text-[#173526]">Admin feedback</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#68776f]">{latestSubmission.reviewNote}</p></section>}</aside>
		</div>
	</div></section>;
}

function TaskCard({ task, index, progress, draft, locked, saving, onDraft, onSave }: { task: ChallengeTask; index: number; progress?: ChallengeTaskProgress; draft: TaskDraft; locked: boolean; saving: boolean; onDraft: (draft: TaskDraft) => void; onSave: (completed: boolean) => void }) {
	return <article className="rounded-xl border border-[#e2eae4] bg-white p-4"><div className="flex items-start gap-3"><span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black ${progress?.completed ? "bg-[#e3f2e6] text-[#0f5132]" : "bg-[#f1f4f1] text-[#77857d]"}`}>{index + 1}</span><div className="min-w-0 flex-1"><h3 className="font-extrabold text-[#30483b]">{task.title}</h3><p className="mt-1 text-sm leading-6 text-[#718278]">{task.instructions}</p><p className="mt-2 text-[11px] text-[#819087]">Evidence for this activity: {(task.evidenceType ?? "DESCRIPTION").replaceAll("_", " ").toLowerCase()} (optional per activity unless your instructions require it)</p><label className="mt-3 block text-xs font-bold text-[#607267]">Activity notes<textarea value={draft.description} disabled={locked} onChange={(event) => onDraft({ ...draft, description: event.target.value })} rows={2} maxLength={2000} className="mt-1.5 w-full rounded-lg border border-[#d9e5dc] p-2.5 text-sm font-normal outline-none focus:border-[#78ad84] disabled:bg-[#f2f4f2]" placeholder="Record what you did for this step." /></label><label className="mt-3 block text-xs font-bold text-[#607267]">Optional evidence link<input type="url" value={draft.evidenceUrl} disabled={locked} onChange={(event) => onDraft({ ...draft, evidenceUrl: event.target.value })} className="mt-1.5 h-10 w-full rounded-lg border border-[#d9e5dc] px-3 text-sm font-normal outline-none focus:border-[#78ad84] disabled:bg-[#f2f4f2]" placeholder="https://…" /></label><div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#718278]">{progress?.completed ? <><CheckCircle2 size={14} className="text-[#4f9957]" />Self-reported · {formatDate(progress.completedAt)}</> : <><Circle size={14} />Not started</>}</p><button type="button" disabled={locked || saving} onClick={() => onSave(!progress?.completed)} className="btn-secondary inline-flex items-center gap-2 disabled:opacity-50">{saving ? "Saving…" : progress?.completed ? "Mark not started" : "Mark activity complete"}</button></div></div></div></article>;
}

function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="block text-sm font-bold text-[#405349]"><span className="mb-1.5 block">{label}</span>{children}</label>; }
const inputClass = "h-11 w-full rounded-xl border border-[#d9e5dc] bg-white px-3 text-sm outline-none focus:border-[#78ad84]";
function formatDate(value?: string | null) { if (!value) return "not set"; const date = new Date(value); return Number.isNaN(date.getTime()) ? "not set" : date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }); }
