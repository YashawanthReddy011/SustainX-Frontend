"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, ImagePlus, MapPin, RefreshCw, Upload, Users } from "lucide-react";
import { useAuth } from "../../../../hooks/useAuth";
import { getChatSocket } from "../../../../lib/chat-socket";
import api from "../../../../lib/api";
import { getApiError, getMyCommunityActivities, submitCommunityActivityEvidence } from "../../../../services/platform.service";
import type { CommunityActivityRegistration } from "../../../../types";

export default function MyCommunityActivitiesPage() {
	const { user, isAuthenticated, loading: authLoading } = useAuth();
	const [items, setItems] = useState<CommunityActivityRegistration[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [retry, setRetry] = useState(0);
	const load = useCallback(async () => { if (!isAuthenticated || user?.role !== "STUDENT") { setLoading(false); return; } setLoading(true); try { setItems(await getMyCommunityActivities()); setError(""); } catch (cause) { setError(getApiError(cause, "Unable to load your volunteer activities.")); } finally { setLoading(false); } }, [isAuthenticated, user?.role]);
	useEffect(() => { void load(); }, [load, retry]);
	useEffect(() => { const socket = getChatSocket(); if (!socket) return; const refresh = () => { void load(); }; socket.on("community:activity-verified", refresh); socket.on("community:activity-updated", refresh); return () => { socket.off("community:activity-verified", refresh); socket.off("community:activity-updated", refresh); }; }, [load]);

	if (authLoading) return <section className="section"><div className="page-container text-sm text-[#68776f]">Checking your account...</div></section>;
	if (!isAuthenticated || user?.role !== "STUDENT") return <section className="section"><div className="page-container max-w-2xl"><div className="sustain-card p-8 text-center"><h1 className="text-2xl font-black text-[#173526]">Student sign-in required</h1><p className="mt-2 text-sm text-[#718078]">Sign in with a student account to view registrations and submit volunteer evidence.</p><Link href={`/login?portal=STUDENT&next=${encodeURIComponent("/student/community/activities")}`} className="btn-primary mt-5">Student login</Link></div></div></section>;
	return <section className="section bg-[#f6faf7]"><div className="page-container max-w-5xl"><Link href="/community/activities" className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-[#0f5132]"><ArrowLeft size={16} />Explore activities</Link><header className="mb-6"><p className="section-label"><Users size={14} />COMMUNITY VOLUNTEERING</p><h1 className="mt-3 text-3xl font-black text-[#153426]">My Community Activities</h1><p className="mt-2 text-sm text-[#68776f]">Keep track of your registrations and send evidence for completed volunteer work.</p></header>
		{error && <p role="alert" className="mb-4 flex items-center justify-between rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}<button type="button" onClick={() => setRetry((value) => value + 1)} className="font-bold underline"><RefreshCw size={14} /> Retry</button></p>}
		{loading ? <div className="sustain-card p-6 text-sm text-[#718078]">Loading your activities...</div> : items.length ? <div className="space-y-5">{items.map((item) => <ActivityRegistrationCard key={item.id} registration={item} onUpdated={() => setRetry((value) => value + 1)} />)}</div> : <div className="sustain-card p-8 text-center"><h2 className="font-black text-[#173526]">No volunteer activities yet</h2><p className="mt-2 text-sm text-[#718078]">Browse the published community activities and register for one.</p><Link href="/community/activities" className="btn-primary mt-4">Explore activities</Link></div>}
	</div></section>;
}

function ActivityRegistrationCard({ registration, onUpdated }: { registration: CommunityActivityRegistration; onUpdated: () => void }) {
	const activity = registration.activity;
	const evidence = registration.evidence ?? [];
	const [description, setDescription] = useState("");
	const [files, setFiles] = useState<File[]>([]);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");
	const hasPending = evidence.some((item) => item.status === "PENDING");
	const canSubmit = ["ATTENDED", "EVIDENCE_SUBMITTED"].includes(registration.status) && registration.status !== "VERIFIED" && !hasPending && !evidence.some((item) => item.status === "REJECTED");
	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault(); if (!activity || description.trim().length < 10) return;
		setSaving(true); setError(""); setNotice("");
		try {
			if (files.length > 5 || files.some((file) => file.size > 5 * 1024 * 1024)) throw new Error("Choose up to five images, each no larger than 5 MB.");
			const urls: string[] = [];
			for (const file of files) { const body = new FormData(); body.append("file", file); const upload = await api.post("/media", body, { headers: { "Content-Type": "multipart/form-data" } }); urls.push(upload.data.media.url); }
			await submitCommunityActivityEvidence(activity.id, description.trim(), urls);
			setDescription(""); setFiles([]); setNotice("Evidence submitted for admin verification."); onUpdated();
		} catch (cause) { setError(getApiError(cause, "Unable to submit this evidence.")); }
		finally { setSaving(false); }
	}
	return <article className="sustain-card overflow-hidden">{activity?.coverImageUrl && <img src={activity.coverImageUrl} alt="" className="h-48 w-full object-cover" />}<div className="p-5 sm:p-6"><div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2.5 py-1 text-[10px] font-black ${registration.status === "VERIFIED" ? "bg-[#e7f5ea] text-[#28643a]" : "bg-[#fff7e7] text-[#866426]"}`}>{registration.status.replaceAll("_", " ")}</span>{activity?.sdgNumbers?.map((number) => <span key={number} className="badge badge-green">SDG {number}</span>)}</div><h2 className="mt-3 text-xl font-black text-[#173526]">{activity?.title ?? "Community activity"}</h2><p className="mt-2 text-sm leading-6 text-[#68776f]">{activity?.description}</p><div className="mt-3 flex flex-wrap gap-4 text-xs text-[#718078]"><span className="flex items-center gap-1.5"><MapPin size={13} />{activity?.location}</span><span className="flex items-center gap-1.5"><CalendarDays size={13} />{activity?.eventDate ? new Date(activity.eventDate).toLocaleString() : "Date not set"}</span><span className="flex items-center gap-1.5"><Users size={13} />Registered {new Date(registration.registeredAt).toLocaleDateString()}</span></div>
		{evidence.length > 0 && <div className="mt-5 space-y-3"><h3 className="text-sm font-black text-[#405349]">Evidence reviews</h3>{evidence.map((entry) => <div key={entry.id} className="rounded-xl bg-[#f6faf7] p-4"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-black text-[#405349]">{entry.status.replaceAll("_", " ")}</span>{entry.reviewComment && <span className="text-xs text-[#748179]">{entry.reviewComment}</span>}</div><p className="mt-2 whitespace-pre-wrap text-sm text-[#68776f]">{entry.description}</p>{entry.evidenceUrls.map((url) => <a key={url} href={url} target="_blank" rel="noreferrer" className="mr-3 mt-2 inline-block text-xs font-bold text-[#0f5132] underline">Open submitted image</a>)}</div>)}</div>}
		{registration.status === "VERIFIED" ? <p className="mt-5 rounded-xl bg-[#e7f5ea] p-4 text-sm font-bold text-[#28643a]">Volunteer participation verified. Your reward is recorded in Points &amp; Badges.</p> : canSubmit ? <form onSubmit={submit} className="mt-5 rounded-xl border border-[#e1e9e3] p-4"><h3 className="text-sm font-black text-[#405349]">Submit activity evidence</h3><p className="mt-1 text-xs leading-5 text-[#7b8881]">Describe what you did and any measured result. Photos are optional; do not upload people’s images without consent.</p><label className="mt-3 block text-xs font-bold text-[#53645b]">Activity description<textarea required minLength={10} maxLength={2000} rows={3} value={description} onChange={(event) => setDescription(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#d9e5dc] p-3 text-sm" placeholder="Describe your participation and outcome." /></label><label className="mt-3 block text-xs font-bold text-[#53645b]">Optional photos (up to 5, 5 MB each)<span className="mt-1.5 flex items-center gap-2"><ImagePlus size={15} /><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple onChange={(event) => setFiles(Array.from(event.target.files ?? []).slice(0, 5))} className="text-xs" /></span></label>{error && <p role="alert" className="mt-3 rounded-lg bg-[#fff0f1] p-3 text-xs text-[#a52b36]">{error}</p>}{notice && <p role="status" className="mt-3 rounded-lg bg-[#e8f5eb] p-3 text-xs text-[#28643a]">{notice}</p>}<button disabled={saving || description.trim().length < 10} className="btn-primary mt-4"><Upload size={14} />{saving ? "Submitting..." : evidence.some((item) => item.status === "CHANGES_REQUESTED") ? "Resubmit evidence" : "Submit for verification"}</button></form> : <p className="mt-5 rounded-xl bg-[#fff7e7] p-4 text-sm text-[#82611e]">{registration.status === "REGISTERED" ? "After you attend, the organizer records your attendance here. You can submit evidence once attendance is confirmed." : evidence.some((item) => item.status === "REJECTED") ? "This evidence was rejected. Contact the activity organizer if you need help." : "Your submission is waiting for review. You can add more information after the reviewer requests changes."}</p>}</div></article>;
}
