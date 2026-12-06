"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock3, MapPin, RefreshCw, Users } from "lucide-react";
import { adminError, getAdminCommunityActivities, getAdminCommunityActivityStats, getAdminCommunityReportStats, type AdminCommunityActivity } from "../../../lib/admin/admin.service";

type Stats = Awaited<ReturnType<typeof getAdminCommunityReportStats>>;
export default function CommunityOverviewPage() {
	const [stats, setStats] = useState<Stats | null>(null);
	const [activityStats, setActivityStats] = useState<Awaited<ReturnType<typeof getAdminCommunityActivityStats>> | null>(null);
	const [activities, setActivities] = useState<AdminCommunityActivity[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [retry, setRetry] = useState(0);
	useEffect(() => { let active = true; setLoading(true); Promise.all([getAdminCommunityReportStats(), getAdminCommunityActivities(), getAdminCommunityActivityStats()]).then(([reportStats, activityRows, activityCountStats]) => { if (active) { setStats(reportStats); setActivities(activityRows); setActivityStats(activityCountStats); setError(""); } }).catch((cause) => { if (active) setError(adminError(cause, "Unable to load community overview.")); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [retry]);
	const pending = (stats?.pendingReview ?? 0) + (stats?.needsInfo ?? 0);
	const maxCategory = Math.max(1, ...(stats?.reportsByCategory ?? []).map((item) => item.count));
	const maxMonth = Math.max(1, ...(stats?.monthlyReports ?? []).map((item) => item.count));
	const cards = [
		{ label: "Total reports", value: stats?.total, icon: MapPin },
		{ label: "Pending review", value: pending, icon: AlertTriangle },
		{ label: "Under investigation", value: stats?.underInvestigation, icon: Clock3 },
		{ label: "Verified resolutions", value: stats?.resolved, icon: CheckCircle2 },
		{ label: "Volunteer activities", value: activityStats?.activities, icon: Users },
		{ label: "Volunteer registrations", value: activityStats?.registrations, icon: Users },
		{ label: "Community volunteers", value: activityStats?.volunteers, icon: Users },
		{ label: "Verified volunteer records", value: activityStats?.verifiedRegistrations, icon: CheckCircle2 },
	];
	return <main className="admin-content"><div className="page-container"><header className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-wider text-[#789087]">COMMUNITY</p><h1 className="mt-2 text-3xl font-black text-[#183529]">Community Overview</h1><p className="mt-2 text-sm text-[#77847d]">Reports, local response work and volunteer participation from the live database.</p></div><div className="flex flex-wrap gap-2"><Link href="/admin/reports" className="admin-btn-secondary">Review reports</Link><Link href="/admin/community/activities" className="admin-btn-primary">Manage activities</Link></div></header>
		{error && <p role="alert" className="mb-4 flex items-center justify-between rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}<button type="button" onClick={() => setRetry((value) => value + 1)} className="font-bold underline"><RefreshCw size={13} /> Retry</button></p>}
		<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{cards.map(({ label, value, icon: Icon }) => <article key={label} className="admin-card p-5"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e7f5ea] text-[#0f5132]"><Icon size={19} /></div><p className="mt-4 text-2xl font-black text-[#183529]">{loading ? "Loading..." : typeof value === "number" ? value.toLocaleString() : "Unavailable"}</p><p className="mt-1 text-xs font-bold text-[#7b8881]">{label}</p></article>)}</div>
		<div className="mt-5 grid gap-5 xl:grid-cols-2"><section className="admin-card p-5"><h2 className="font-black text-[#30483b]">Reports by category</h2>{stats?.reportsByCategory.length ? <div className="mt-4 space-y-3">{stats.reportsByCategory.map((item) => <div key={item.category}><div className="mb-1 flex justify-between text-xs"><span className="font-semibold text-[#53645b]">{item.category}</span><span className="font-black text-[#30483b]">{item.count}</span></div><div className="h-2 overflow-hidden rounded-full bg-[#edf2ee]"><div className="h-full rounded-full bg-[#4b9a60]" style={{ width: `${Math.max(3, item.count / maxCategory * 100)}%` }} /></div></div>)}</div> : <p className="mt-4 text-sm text-[#7b8881]">{loading ? "Loading..." : "No reports recorded yet."}</p>}</section>
		<section className="admin-card p-5"><h2 className="font-black text-[#30483b]">Monthly report submissions</h2>{stats?.monthlyReports.length ? <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">{stats.monthlyReports.slice(-12).map((item) => <div key={item.month} className="rounded-xl bg-[#f6faf7] p-3"><div className="h-20 flex items-end"><div className="w-full rounded-t-md bg-[#64a572]" style={{ height: `${Math.max(6, item.count / maxMonth * 100)}%` }} /></div><p className="mt-2 text-[10px] font-bold text-[#66766d]">{item.month}</p><p className="text-sm font-black text-[#30483b]">{item.count}</p></div>)}</div> : <p className="mt-4 text-sm text-[#7b8881]">{loading ? "Loading..." : "No monthly submissions recorded."}</p>}</section>
		<section className="admin-card p-5"><h2 className="font-black text-[#30483b]">Reports by SDG</h2>{stats?.reportsBySdg.length ? <div className="mt-4 flex flex-wrap gap-2">{stats.reportsBySdg.map((item) => <span key={item.sdgNumber} className="rounded-xl bg-[#edf7f0] px-3 py-2 text-xs font-bold text-[#0f5132]">SDG {item.sdgNumber} · {item.count}</span>)}</div> : <p className="mt-4 text-sm text-[#7b8881]">{loading ? "Loading..." : "No SDGs linked to reports yet."}</p>}</section>
		<section className="admin-card p-5"><h2 className="font-black text-[#30483b]">Resolution rate</h2><p className="mt-3 text-4xl font-black text-[#0f5132]">{loading ? "…" : `${stats?.resolutionRate ?? 0}%`}</p><p className="mt-1 text-xs text-[#7b8881]">Verified resolved reports divided by non-rejected reports.</p><Link href="/admin/community/impact-map" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#0f5132]">Open community impact map <MapPin size={14} /></Link></section></div>
	</div></main>;
}
