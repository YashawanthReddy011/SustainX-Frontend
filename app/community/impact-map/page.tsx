"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, MapPin, RefreshCw, Search } from "lucide-react";
import { getApiError, getReportCategories, getReports } from "../../../services/platform.service";
import type { CommunityReport } from "../../../types";

const CommunityReportsMap = dynamic(() => import("../../../components/community/CommunityReportsMap"), { ssr: false, loading: () => <div className="grid h-[480px] place-items-center rounded-2xl bg-[#e9f2e9] text-sm text-[#68776f]">Loading the community impact map...</div> });
const fallbackCategories = ["Water Problems", "Waste Management", "Air Pollution", "Plastic Pollution", "Tree and Green Cover", "Energy Waste", "Public Cleanliness", "Community Safety and Accessibility", "Other"];

export default function CommunityImpactMapPage() {
	const [reports, setReports] = useState<CommunityReport[]>([]);
	const [categories, setCategories] = useState(fallbackCategories);
	const [category, setCategory] = useState("ALL");
	const [sdg, setSdg] = useState("ALL");
	const [status, setStatus] = useState("ALL");
	const [area, setArea] = useState("");
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(true);
	const [retry, setRetry] = useState(0);
	useEffect(() => { let active = true; getReportCategories().then((rows) => { if (active) setCategories(rows.map((row) => row.name)); }).catch(() => undefined); return () => { active = false; }; }, []);
	useEffect(() => { let active = true; setLoading(true); getReports({ limit: 100 }).then((result) => { if (active) { setReports(result.items); setError(""); } }).catch((cause) => { if (active) { setReports([]); setError(getApiError(cause, "Unable to load public community impact.")); } }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [retry]);
	const visibleReports = useMemo(() => reports.filter((report) => (category === "ALL" || report.category === category) && (sdg === "ALL" || report.sdgNumbers?.includes(Number(sdg))) && (status === "ALL" || report.status === status) && (!area.trim() || `${report.title} ${report.location} ${report.description}`.toLowerCase().includes(area.trim().toLowerCase()))), [reports, category, sdg, status, area]);
	return <section className="section bg-[#f6faf7]"><div className="page-container"><Link href="/community" className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-[#0f5132]"><ArrowLeft size={16} />Community overview</Link><header className="mb-6"><p className="section-label"><MapPin size={14} />COMMUNITY IMPACT MAP</p><h1 className="mt-3 text-3xl font-black text-[#153426]">Community Impact Map</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-[#68776f]">Explore approved community reports and verified resolutions. Map points and displayed areas are generalized to protect private locations; reports awaiting review are not shown.</p><Link href="/community/activities" className="mt-3 inline-block text-sm font-bold text-[#0f5132] underline">Find nearby volunteer activities</Link></header>
		<div className="sustain-card mb-4 grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4"><label className="relative block"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#849087]" /><input type="search" value={area} onChange={(event) => setArea(event.target.value)} placeholder="Search area or issue" aria-label="Search community map" className="h-11 w-full rounded-xl border border-[#d9e5dc] pl-9 pr-3 text-sm" /></label><label className="text-xs font-bold text-[#53645b]">Category<select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-[#d9e5dc] bg-white px-3 text-sm font-normal"><option value="ALL">All categories</option>{categories.map((name) => <option key={name}>{name}</option>)}</select></label><label className="text-xs font-bold text-[#53645b]">SDG<select value={sdg} onChange={(event) => setSdg(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-[#d9e5dc] bg-white px-3 text-sm font-normal"><option value="ALL">All SDGs</option>{Array.from({ length: 17 }, (_, index) => index + 1).map((number) => <option key={number} value={number}>SDG {number}</option>)}</select></label><label className="text-xs font-bold text-[#53645b]">Status<select value={status} onChange={(event) => setStatus(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-[#d9e5dc] bg-white px-3 text-sm font-normal"><option value="ALL">All public statuses</option><option value="APPROVED">Approved</option><option value="UNDER_INVESTIGATION">Under investigation</option><option value="RESOLVED">Resolved</option></select></label></div>
		{error && <p role="alert" className="mb-4 flex items-center justify-between rounded-xl bg-[#fff0f1] p-3 text-sm text-[#a52b36]">{error}<button type="button" onClick={() => setRetry((value) => value + 1)} className="font-bold underline"><RefreshCw size={14} /> Retry</button></p>}<div className="sustain-card overflow-hidden p-3 sm:p-5">{loading ? <div className="grid h-[480px] place-items-center text-sm text-[#68776f]">Loading approved locations...</div> : <CommunityReportsMap reports={visibleReports} onSelect={(id) => { window.location.href = `/community/reports/${encodeURIComponent(id)}`; }} />}</div><p className="mt-3 text-xs text-[#87938c]">{loading ? "" : `${visibleReports.length} public reports shown. Locations are approximate.`} Map tiles © OpenStreetMap contributors.</p></div></section>;
}
