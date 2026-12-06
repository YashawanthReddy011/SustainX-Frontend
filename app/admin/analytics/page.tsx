"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, Award, BarChart3, CheckCircle2, FolderKanban, RefreshCw, Target, Users } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { adminError, getAdminOverview, type AdminOverview } from "../../../lib/admin/admin.service";

const chartColors = ["#2d7440", "#79a982", "#9fc8a5"];

export default function AnalyticsPage() {
	const [data, setData] = useState<AdminOverview | null>(null);
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);
	const refresh = useCallback(async () => {
		setRefreshing(true); setError("");
		try { setData(await getAdminOverview()); }
		catch (cause) { setError(adminError(cause, "Unable to load database analytics.")); }
		finally { setLoading(false); setRefreshing(false); }
	}, []);
	useEffect(() => { void refresh(); }, [refresh]);
	const stats = data?.stats;
	const projectChallengeTrend = data?.projectCreationTrends.map((item, index) => ({ month: item.month, projects: item.projects, challengeParticipation: data.challengeParticipationTrends[index]?.participants ?? 0 })) ?? [];
	const engagementTrend = data?.userEngagementTrends ?? [];

	return <main className="admin-content"><div className="page-container"><header className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-wider text-[#789087]">PLATFORM INSIGHTS</p><h1 className="mt-2 text-3xl font-black text-[#183529]">Analytics & reports</h1><p className="mt-2 text-sm text-[#77847d]">Live counts and trends queried from SustainX database records.</p></div><button type="button" onClick={() => void refresh()} disabled={refreshing} className="admin-btn-secondary"><RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />Refresh data</button></header>
		{error && <p role="alert" className="mb-5 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}
		{loading ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 8 }, (_, index) => <div key={index} className="admin-card h-28 animate-pulse bg-white" />)}</div> : data && <>
			<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><AnalyticsStat icon={Users} value={stats?.students} label="Registered students" /><AnalyticsStat icon={Users} value={stats?.publicUsers} label="Community accounts" /><AnalyticsStat icon={FolderKanban} value={stats?.activeProjects} label="Active projects" /><AnalyticsStat icon={CheckCircle2} value={stats?.completedProjects} label="Completed projects" /><AnalyticsStat icon={Target} value={stats?.challenges} label="Total challenges" /><AnalyticsStat icon={Users} value={stats?.challengeParticipation} label="Challenge participation" /><AnalyticsStat icon={Activity} value={stats?.pendingSubmissions} label="Pending submissions" /><AnalyticsStat icon={CheckCircle2} value={stats?.approvedSubmissions} label="Approved submissions" /><AnalyticsStat icon={BarChart3} value={stats?.rejectedSubmissions} label="Rejected submissions" /><AnalyticsStat icon={Award} value={stats?.totalPoints} label="Points awarded" /><AnalyticsStat icon={Award} value={stats?.totalBadgesEarned} label="Badges earned" /><AnalyticsStat icon={CheckCircle2} value={stats?.resolvedReports} label="Resolved reports" /></div>
			<div className="mt-6 grid gap-5 xl:grid-cols-2"><ChartPanel title="Registrations & activity" subtitle="Monthly student registrations and submitted activities" data={data.activityGrowth} xKey="month" series={[{ key: "users", label: "Registrations" }, { key: "activities", label: "Submissions" }]} /><ChartPanel title="Project & challenge trends" subtitle="New projects and challenge participation by month" data={projectChallengeTrend} xKey="month" series={[{ key: "projects", label: "Projects" }, { key: "challengeParticipation", label: "Challenge participation" }]} /></div>
			<div className="mt-5 grid gap-5 xl:grid-cols-2"><ChartPanel title="SDG activities" subtitle="Verified SustainX and EcoGuard activities by SDG" kind="bar" data={data.sdgImpact} xKey="name" series={[{ key: "value", label: "Verified activities" }]} /><ChartPanel title="Verified EcoGuard activity" subtitle="Environmental activity records approved by an administrator" data={data.environmentalTrends} xKey="month" series={[{ key: "verifiedActivities", label: "Verified activities" }]} /></div>
			<div className="mt-5 grid gap-5 xl:grid-cols-2"><ChartPanel title="Submission review status" subtitle="Current activity and EcoGuard submissions by review outcome" kind="bar" data={data.submissionStatuses} xKey="status" series={[{ key: "count", label: "Submissions" }]} /><ChartPanel title="Points distribution" subtitle="Awarded points grouped by verified reward source" kind="bar" data={data.pointsDistribution} xKey="source" series={[{ key: "points", label: "Points" }]} /></div>
			<div className="mt-5"><ChartPanel title="Monthly engagement" subtitle="Unique members with activity submissions or chat messages" data={engagementTrend} xKey="month" series={[{ key: "engagedUsers", label: "Engaged members" }]} /></div>
			<div className="mt-6 grid gap-5 xl:grid-cols-2"><StatusList title="Project statuses" items={data.projectStatuses} /><StatusList title="Community report statuses" items={data.reportStatuses} /></div>
		</>}
		</div></main>;
}

function ChartPanel({ title, subtitle, data, xKey, series, kind = "area" }: { title: string; subtitle: string; data: Array<Record<string, string | number>>; xKey: string; series: Array<{ key: string; label: string }>; kind?: "area" | "bar" }) {
	const hasData = data.some((row) => series.some((item) => Number(row[item.key] ?? 0) > 0));
	return <section className="admin-card p-5"><div className="mb-5"><h2 className="font-black text-[#183529]">{title}</h2><p className="mt-1 text-xs leading-5 text-[#7b8881]">{subtitle}</p></div><div className="h-[280px]">{!hasData ? <p className="grid h-full place-items-center rounded-xl bg-[#f7faf7] px-5 text-center text-sm text-[#7b8881]">No database records are available for this chart yet.</p> : <ResponsiveContainer width="100%" height="100%">{kind === "bar" ? <BarChart data={data} margin={{ left: -18, right: 8, bottom: 4 }}><CartesianGrid strokeDasharray="3 3" stroke="#e4ebe6" vertical={false} /><XAxis dataKey={xKey} axisLine={false} tickLine={false} tick={{ fill: "#7b8981", fontSize: 11 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: "#7b8981", fontSize: 11 }} /><Tooltip /><Bar dataKey={series[0].key} name={series[0].label} fill={chartColors[0]} radius={[5, 5, 0, 0]} /></BarChart> : <AreaChart data={data} margin={{ left: -18, right: 8, bottom: 4 }}><CartesianGrid strokeDasharray="3 3" stroke="#e4ebe6" vertical={false} /><XAxis dataKey={xKey} axisLine={false} tickLine={false} tick={{ fill: "#7b8981", fontSize: 11 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: "#7b8981", fontSize: 11 }} /><Tooltip /><Area type="monotone" dataKey={series[0].key} name={series[0].label} stroke={chartColors[0]} fill="#dff0e2" strokeWidth={2} />{series.slice(1).map((item, index) => <Area key={item.key} type="monotone" dataKey={item.key} name={item.label} stroke={chartColors[(index + 1) % chartColors.length]} fill="none" strokeWidth={2} />)}</AreaChart>}</ResponsiveContainer>}</div></section>;
}

function StatusList({ title, items }: { title: string; items: Array<{ status: string; count: number }> }) {
	return <section className="admin-card p-5"><h2 className="font-black text-[#183529]">{title}</h2><div className="mt-4 divide-y divide-[#edf1ee]">{items.map((item) => <div key={item.status} className="flex items-center justify-between gap-3 py-3"><span className="text-sm font-semibold text-[#52645a]">{item.status.replaceAll("_", " ")}</span><span className="rounded-full bg-[#e7f5ea] px-3 py-1 text-xs font-black text-[#0f5132]">{item.count.toLocaleString()}</span></div>)}</div></section>;
}

function AnalyticsStat({ icon: Icon, value, label }: { icon: typeof Users; value?: number; label: string }) { return <div className="admin-card p-5"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e7f5ea] text-[#0f5132]"><Icon size={19} /></div><div className="mt-5 text-2xl font-black text-[#183529]">{value?.toLocaleString() ?? "—"}</div><p className="mt-1 text-xs font-bold text-[#7b8881]">{label}</p></div>; }
