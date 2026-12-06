"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpen, Trophy, Activity, Award, ArrowRight, Target, Clock3 } from "lucide-react";
import ActivityCard from "../../components/activity-card";
import { useAuth } from "../../hooks/useAuth";
import { useProjectRealtime } from "../../hooks/useProjectRealtime";
import { useChallengeRealtime } from "../../hooks/useChallengeRealtime";
import { getApiError, getDashboard } from "../../services/platform.service";
import type { DashboardData } from "../../types";

export default function StudentPage() {
	const { isAuthenticated, loading: authLoading } = useAuth(); const [data, setData] = useState<DashboardData | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState(""); const [refreshKey, setRefreshKey] = useState(0);
	useProjectRealtime(isAuthenticated, () => setRefreshKey((value) => value + 1));
	useChallengeRealtime(isAuthenticated, () => setRefreshKey((value) => value + 1));
	useEffect(() => { if (authLoading) return; if (!isAuthenticated) { setLoading(false); return; } setLoading(true); getDashboard().then(setData).catch((e) => setError(getApiError(e, "Unable to load your activities."))).finally(() => setLoading(false)); }, [authLoading, isAuthenticated, refreshKey]);
	const stats = data?.stats;
	return <section className="section bg-[#f7faf7]"><div className="page-container"><div className="mb-10"><div className="section-label"><BookOpen size={14} />EDUIMPACT</div><h1 className="mt-4 text-4xl font-black text-[#153426] md:text-5xl">Student Development</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-[#68776f]">Learn, participate, submit activities and build a verified impact portfolio.</p></div>
		{error && <p role="alert" className="mb-5 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}
		{!isAuthenticated && !authLoading ? <div className="sustain-card mb-6 p-5 text-sm text-[#68776f]">Log in from the top navigation to view your personal activity and impact summary.</div> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><Stat icon={Trophy} value={stats?.totalPoints ?? 0} label="Impact Points" /><Stat icon={Activity} value={stats?.totalActivities ?? 0} label="Activities" /><Stat icon={Target} value={stats?.sdgsImpacted ?? 0} label="SDGs Impacted" /><Stat icon={Award} value={stats?.certificates ?? 0} label="Certificates Earned" /></div>}
		<div className="mt-8 grid gap-6 lg:grid-cols-[1.25fr_.75fr]"><div><div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-black text-[#173526]">My Activities</h2><Link href="/dashboard" className="flex items-center gap-1 text-sm font-bold text-[#0f5132]">View all<ArrowRight size={15} /></Link></div>{loading ? <p className="text-sm text-[#68776f]">Loading activities…</p> : <div className="space-y-4">{data?.activities.length ? data.activities.slice(0, 4).map((activity) => <ActivityCard key={activity.id} activity={activity} />) : <div className="sustain-card p-5 text-sm text-[#68776f]">No activities submitted yet.</div>}</div>}</div>
			<div className="space-y-5"><div className="sustain-card p-6"><div className="flex items-center gap-3"><Clock3 size={20} className="text-[#0f5132]" /><h2 className="font-extrabold text-[#173526]">Continue Learning</h2></div><div className="mt-5 rounded-2xl bg-[#eef8f1] p-5"><span className="badge badge-green">SDG 13</span><h3 className="mt-4 text-lg font-black text-[#173526]">Climate Action</h3><p className="mt-2 text-sm leading-6 text-[#6c7972]">Learn the basics of climate action and discover practical activities.</p><Link href="/sdgs/13" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#0f5132]">Continue<ArrowRight size={15} /></Link></div></div><div className="rounded-2xl bg-[#0f5132] p-6 text-white"><Trophy size={24} /><h2 className="mt-4 text-xl font-black">Next milestone</h2><p className="mt-2 text-sm leading-6 text-[#bfd8c6]">Earn {Math.max(0, 1000 - (stats?.totalPoints ?? 0)).toLocaleString()} more points to unlock the next impact level.</p><div className="mt-5 h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-[#81c789]" style={{ width: `${Math.min(100, Math.round(((stats?.totalPoints ?? 0) / 1000) * 100))}%` }} /></div><p className="mt-2 text-xs text-[#bdd5c5]">{(stats?.totalPoints ?? 0).toLocaleString()} / 1,000 points</p></div></div>
		</div></div></section>;
}

function Stat({ icon: Icon, value, label }: { icon: typeof Trophy; value: number; label: string }) { return <div className="sustain-card p-5"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e6f5ea] text-[#0f5132]"><Icon size={20} /></div><div className="mt-5 text-2xl font-black text-[#173526]">{value.toLocaleString()}</div><div className="mt-1 text-xs font-bold text-[#7d8b83]">{label}</div></div>; }
