"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, CalendarDays, MapPin, RefreshCw, Users } from "lucide-react";
import { useAuth } from "../../../../hooks/useAuth";
import { getApiError, getCommunityActivity, registerForCommunityActivity } from "../../../../services/platform.service";
import type { CommunityActivity } from "../../../../types";

export default function CommunityActivityDetailsPage() {
	const params = useParams<{ id: string }>();
	const id = params.id;
	const router = useRouter();
	const { user, isAuthenticated } = useAuth();
	const [activity, setActivity] = useState<CommunityActivity | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");
	const [working, setWorking] = useState(false);
	const [retry, setRetry] = useState(0);

	useEffect(() => {
		let active = true;
		setLoading(true);
		getCommunityActivity(id).then((result) => { if (active) { setActivity(result); setError(""); } })
			.catch((cause) => { if (active) setError(getApiError(cause, "Unable to load this community activity.")); })
			.finally(() => { if (active) setLoading(false); });
		return () => { active = false; };
	}, [id, retry]);

	async function register() {
		if (!activity) return;
		if (!isAuthenticated) {
			router.push(`/login?portal=STUDENT&next=${encodeURIComponent(`/community/activities/${activity.id}`)}`);
			return;
		}
		if (user?.role !== "STUDENT") {
			setError("Volunteer registration is available to student accounts.");
			return;
		}
		setWorking(true); setError(""); setNotice("");
		try {
			const result = await registerForCommunityActivity(activity.id);
			setActivity((current) => current ? { ...current, registeredCount: current.registeredCount + 1, myRegistration: result.registration } : current);
			setNotice(result.message);
		} catch (cause) { setError(getApiError(cause, "Unable to register for this activity.")); }
		finally { setWorking(false); }
	}

	if (loading) return <section className="section bg-[#f6faf7]"><div className="page-container text-sm text-[#718078]">Loading community activity...</div></section>;
	if (!activity) return <section className="section bg-[#f6faf7]"><div className="page-container max-w-3xl"><Link href="/community/activities" className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-[#0f5132]"><ArrowLeft size={16} />Community activities</Link><div className="sustain-card p-7"><h1 className="text-xl font-black text-[#173526]">Activity unavailable</h1><p className="mt-2 text-sm text-[#718078]">{error || "This activity is not published or may have been removed."}</p><button type="button" onClick={() => setRetry((value) => value + 1)} className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#0f5132]"><RefreshCw size={14} />Retry</button></div></div></section>;

	const joined = activity.myRegistration && activity.myRegistration.status !== "CANCELLED";
	return <section className="section bg-[#f6faf7]"><div className="page-container max-w-5xl"><Link href="/community/activities" className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-[#0f5132]"><ArrowLeft size={16} />Community activities</Link><article className="sustain-card overflow-hidden">
		{activity.coverImageUrl ? <img src={activity.coverImageUrl} alt={activity.title} className="h-64 w-full object-cover sm:h-80" /> : <div className="grid h-56 place-items-center bg-gradient-to-br from-[#e5f3e9] to-[#c7e4cf]"><Users size={54} className="text-[#3f8752]" /></div>}
		<div className="p-6 sm:p-9"><div className="flex flex-wrap gap-2">{activity.sdgNumbers.map((number) => <span key={number} className="badge badge-green">SDG {number}</span>)}<span className="badge badge-blue">{activity.status}</span></div><h1 className="mt-4 text-3xl font-black text-[#173526]">{activity.title}</h1><p className="mt-3 max-w-3xl whitespace-pre-line text-sm leading-7 text-[#68776f]">{activity.description}</p>
		<div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Info icon={<MapPin size={16} />} label="Location" value={activity.location} /><Info icon={<CalendarDays size={16} />} label="Event" value={new Date(activity.eventDate).toLocaleString()} /><Info icon={<Users size={16} />} label="Volunteers" value={`${activity.registeredCount}${activity.maxParticipants ? ` / ${activity.maxParticipants}` : ""}`} /><Info icon={<Users size={16} />} label="Organizer" value={activity.organizerName || "SustainX Community"} /></div>
		<div className="mt-7 grid gap-5 md:grid-cols-2"><section className="rounded-2xl bg-[#f6faf7] p-5"><h2 className="font-black text-[#30483b]">What to bring</h2>{activity.requiredMaterials.length ? <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[#68776f]">{activity.requiredMaterials.map((item) => <li key={item}>{item}</li>)}</ul> : <p className="mt-2 text-sm text-[#718078]">No special materials are listed.</p>}</section><section className="rounded-2xl bg-[#fff9ed] p-5"><h2 className="font-black text-[#765821]">Safety guidance</h2>{activity.safetyInstructions.length ? <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[#725f3b]">{activity.safetyInstructions.map((item) => <li key={item}>{item}</li>)}</ul> : <p className="mt-2 text-sm text-[#725f3b]">Follow the organizer’s instructions and take reasonable care during the activity.</p>}</section></div>
		{(activity.relatedProjectIds?.length || activity.relatedChallengeIds?.length) ? <section className="mt-7"><h2 className="font-black text-[#30483b]">Related SustainX activities</h2><div className="mt-3 flex flex-wrap gap-3">{activity.relatedProjectIds?.map((relatedId) => <Link key={relatedId} href={`/projects/${encodeURIComponent(relatedId)}`} className="rounded-xl border border-[#d9e5dc] bg-white px-4 py-2 text-sm font-bold text-[#0f5132]">View related project</Link>)}{activity.relatedChallengeIds?.map((relatedId) => <Link key={relatedId} href={`/challenges/${encodeURIComponent(relatedId)}`} className="rounded-xl border border-[#d9e5dc] bg-white px-4 py-2 text-sm font-bold text-[#0f5132]">View related challenge</Link>)}</div></section> : null}
		{error && <p role="alert" className="mt-6 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}{notice && <p role="status" className="mt-6 rounded-xl bg-[#e8f5eb] p-3 text-sm text-[#28643a]">{notice}</p>}
		<div className="mt-7 flex flex-wrap items-center gap-3">{joined ? <Link href="/student/community/activities" className="btn-secondary">Registered · view my activities</Link> : <button type="button" disabled={working} onClick={() => void register()} className="btn-primary">{working ? "Registering..." : "Register to volunteer"}</button>}<span className="text-xs text-[#7b8881]">Registration closes {new Date(activity.registrationDeadline).toLocaleString()}. Participation is recorded after the server confirms.</span></div></div></article></div></section>;
}

function Info({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
	return <div className="rounded-xl border border-[#e4ece6] p-4"><div className="flex items-center gap-2 text-[#0f5132]">{icon}<span className="text-[11px] font-black uppercase tracking-wide text-[#7b8881]">{label}</span></div><p className="mt-2 text-sm font-bold text-[#405349]">{value}</p></div>;
}
