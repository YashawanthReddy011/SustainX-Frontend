"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, Award, CheckCircle2, Clock3, Flag, FolderKanban, Globe2, Leaf, Target, Trophy, Users } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { adminError, getAdminOverview, type AdminOverview } from "../../../lib/admin/admin.service";

export default function AdminDashboard() {
	const [data, setData] = useState<AdminOverview | null>(null);
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(true);
	useEffect(() => { getAdminOverview().then(setData).catch((cause) => setError(adminError(cause, "Unable to load platform analytics."))).finally(() => setLoading(false)); }, []);
	const stats = data?.stats;
	return <main className="admin-content"><div className="page-container">
		<div className="mb-7"><p className="text-xs font-black uppercase tracking-wider text-[#789087]">ROLE-BASED ANALYTICS</p><h1 className="mt-2 text-3xl font-black text-[#183529]">Admin Dashboard</h1><p className="mt-2 text-sm text-[#77847d]">Live totals and activity from SustainX records.</p></div>
		{error && <p role="alert" className="mb-5 rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}</p>}
		<section className="admin-card mb-5 flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e7f5ea] text-[#0f5132]"><Globe2 size={19} /></span><div><h2 className="font-black text-[#183529]">Frontend page visibility</h2><p className="mt-1 text-xs text-[#7b8881]">Choose which public site pages visitors can see.</p></div></div><Link href="/admin/pages" className="admin-btn-primary">Manage pages</Link></section>
		{loading ? <div className="admin-card p-8 text-sm text-[#738178]">Loading analytics…</div> : data && <>
			<div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3"><Link href="/admin/users" className="block"><Stat icon={Users} value={stats?.students} label="Registered students" /></Link><Link href="/admin/projects" className="block"><Stat icon={FolderKanban} value={stats?.projects} label="Projects" /></Link><Link href="/admin/challenges" className="block"><Stat icon={Trophy} value={stats?.challenges} label="Challenges" /></Link></div>
			<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Stat icon={Users} value={stats?.users} label="Total users" /><Stat icon={Users} value={stats?.activeUsers} label="Active users" /><Stat icon={CheckCircle2} value={stats?.verifiedActivities} label="Verified actions" /><Stat icon={Clock3} value={stats?.pendingActivities} label="Pending approvals" /><Link href="/admin/certificates" className="admin-card p-5 transition hover:-translate-y-0.5 hover:shadow-md"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e7f5ea] text-[#0f5132]"><Award size={19} /></span><span className="mt-4 block text-2xl font-black text-[#183529]">{stats?.pendingCertificates.toLocaleString() ?? "—"}</span><span className="mt-1 block text-xs font-bold text-[#7b8881]">Certificates awaiting approval</span></Link><Stat icon={Target} value={stats?.sdgsCovered} label="SDGs covered" /><Stat icon={Flag} value={stats?.reports} label="Community reports" /></div>
			<div className="mt-5 grid gap-5 xl:grid-cols-2"><TrendChart data={data.activityGrowth} /><BarChartCard title="Verified actions by SDG" subtitle="Verified activities grouped by Sustainable Development Goal" data={data.sdgImpact.map((item) => ({ name: item.name, count: item.value }))} />
			</div>
			<div className="mt-5 grid gap-5 xl:grid-cols-2"><BarChartCard title="Project statistics" subtitle={`${stats?.projects.toLocaleString()} projects · ${stats?.participants.toLocaleString()} participants`} data={data.projectStatuses.map((item) => ({ name: item.status.replaceAll("_", " "), count: item.count }))} /><BarChartCard title="Community report status" subtitle={`${stats?.pendingReports.toLocaleString()} awaiting review · ${stats?.resolvedReports.toLocaleString()} resolved`} data={data.reportStatuses.map((item) => ({ name: item.status.replaceAll("_", " "), count: item.count }))} /></div>
			<section className="mt-5"><div className="mb-3"><h2 className="font-black text-[#183529]">Verified environmental impact</h2><p className="mt-1 text-xs text-[#7b8881]">Totals from approved EcoGuard submissions</p></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><EnvStat icon={Leaf} label="Trees planted" value={data.environmentalImpact.trees} unit="trees" /><EnvStat icon={Activity} label="Water conserved" value={data.environmentalImpact.litres} unit="litres" /><EnvStat icon={Activity} label="Waste reduced" value={data.environmentalImpact.wasteKg} unit="kg" /><EnvStat icon={Target} label="Species observed" value={data.environmentalImpact.speciesObservations} unit="observations" /></div></section>
			<div className="mt-5 grid gap-5 xl:grid-cols-[1.2fr_.8fr]"><AuditLog data={data} /><PendingActivities data={data} /></div>
		</>}
	</div></main>;
}

function TrendChart({ data }: { data: AdminOverview["activityGrowth"] }) {
	const hasValues = data.some((item) => item.activities || item.verifiedActivities || item.users);
	return <section className="admin-card p-5"><h2 className="font-black text-[#183529]">Platform growth</h2><p className="mt-1 text-xs text-[#7b8881]">Submissions, verified actions and new accounts by month</p>{!hasValues ? <Empty>No submissions or new accounts were recorded during this period.</Empty> : <div className="mt-4 h-[280px]"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data}><defs><linearGradient id="verifiedArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#367b49" stopOpacity={0.3} /><stop offset="100%" stopColor="#367b49" stopOpacity={0.02} /></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke="#e6ece7" vertical={false} /><XAxis dataKey="month" axisLine={false} tickLine={false} /><YAxis allowDecimals={false} axisLine={false} tickLine={false} /><Tooltip /><Area dataKey="activities" name="Submissions" stroke="#9aac9f" fill="none" strokeWidth={2} /><Area dataKey="verifiedActivities" name="Verified actions" stroke="#327742" fill="url(#verifiedArea)" strokeWidth={3} /><Area dataKey="users" name="New users" stroke="#4b86b0" fill="none" strokeWidth={2} /></AreaChart></ResponsiveContainer></div>}</section>;
}

function BarChartCard({ title, subtitle, data }: { title: string; subtitle: string; data: Array<{ name: string; count: number }> }) {
	const hasValues = data.some((item) => item.count > 0);
	return <section className="admin-card p-5"><h2 className="font-black text-[#183529]">{title}</h2><p className="mt-1 text-xs text-[#7b8881]">{subtitle}</p>{!hasValues ? <Empty>No records to chart yet.</Empty> : <div className="mt-4 h-[280px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={data} margin={{ left: -20, right: 8 }}><CartesianGrid strokeDasharray="3 3" stroke="#e6ece7" vertical={false} /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10 }} interval={0} /><YAxis allowDecimals={false} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="count" name="Records" fill="#327742" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div>}</section>;
}

function AuditLog({ data }: { data: AdminOverview }) {
	return <section className="admin-card overflow-hidden"><div className="border-b border-[#e6ece7] p-5"><h2 className="font-black text-[#183529]">Administrator audit log</h2><p className="mt-1 text-xs text-[#7b8881]">Recent reviews, moderation and management actions</p></div>{data.recentAuditLogs.length ? <div className="divide-y divide-[#edf1ee]">{data.recentAuditLogs.map((item) => <div key={item.id} className="p-4"><p className="text-xs font-black text-[#30483b]">{item.action.replaceAll("_", " ")}</p><p className="mt-1 text-xs text-[#69776f]">{item.details}</p><p className="mt-2 text-[10px] text-[#89958e]">{item.actor} · {new Date(item.createdAt).toLocaleString()}</p></div>)}</div> : <Empty>Audit entries will appear after administrator actions. No sample entries are shown.</Empty>}</section>;
}

function PendingActivities({ data }: { data: AdminOverview }) {
	return <section className="admin-card overflow-hidden"><div className="flex items-center justify-between border-b border-[#e6ece7] p-5"><div><h2 className="font-black text-[#183529]">Pending approvals</h2><p className="mt-1 text-xs text-[#7b8881]">Submissions waiting for review</p></div><Link href="/admin/activities" className="text-xs font-black text-[#0f5132]">Review all →</Link></div><div className="divide-y divide-[#edf1ee]">{data.pending.length ? data.pending.slice(0, 6).map((item) => <div key={item.id} className="p-4"><p className="text-sm font-bold text-[#30483b]">{item.title}</p><p className="mt-1 text-xs text-[#7c8982]">{item.student} · SDG {item.sdg}</p></div>) : <p className="p-5 text-sm text-[#738178]">No pending activity submissions.</p>}</div></section>;
}

function Stat({ icon: Icon, value, label }: { icon: typeof Users; value?: number; label: string }) {
	return <div className="admin-card p-5"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e7f5ea] text-[#0f5132]"><Icon size={19} /></div><div className="admin-stat-value mt-4">{value?.toLocaleString() ?? "—"}</div><p className="mt-1 text-xs font-bold text-[#7c8982]">{label}</p></div>;
}

function EnvStat({ icon: Icon, label, value, unit }: { icon: typeof Leaf; label: string; value: number; unit: string }) {
	return <div className="admin-card flex items-center gap-3 p-4"><Icon size={18} className="text-[#0f5132]" /><div><p className="text-[11px] text-[#7b8881]">{label}</p><p className="font-black text-[#183529]">{value.toLocaleString()} <span className="text-[10px] font-medium text-[#7b8881]">{unit}</span></p></div></div>;
}

function Empty({ children }: { children: React.ReactNode }) {
	return <div className="mt-4 flex h-[260px] items-center justify-center rounded-xl bg-[#f7faf7] px-6 text-center text-sm leading-6 text-[#7b8881]">{children}</div>;
}
