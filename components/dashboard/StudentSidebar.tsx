"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Award, Bell, BookOpen, FolderKanban, LayoutDashboard, LogOut, MessageSquare, Settings, Target, Trophy, UserRound, MapPin, Users } from "lucide-react";

export default function StudentSidebar({ name, onLogout }: { name: string; onLogout: () => void }) {
	const pathname = usePathname();
	const items = [
		{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
		{ label: "Learn SDGs", href: "/sdgs", icon: BookOpen },
		{ label: "My Profile", href: "/student", icon: UserRound },
		{ label: "My Projects", href: "/projects?mine=true", icon: FolderKanban },
		{ label: "My Challenges", href: "/challenges/mine", icon: Target },
		{ label: "My Submissions", href: "/dashboard#submissions", icon: Activity },
		{ label: "Points & Badges", href: "/dashboard#points-badges", icon: Award },
		{ label: "Achievements", href: "/certificates", icon: Trophy },
		{ label: "Community Overview", href: "/student/community", icon: Users },
		{ label: "Report a Problem", href: "/community/reports/new", icon: Activity },
		{ label: "My Reports", href: "/community/my-reports", icon: Target },
		{ label: "Community Activities", href: "/student/community/activities", icon: MapPin },
		{ label: "Community Impact Map", href: "/community/impact-map", icon: MapPin },
		{ label: "Community Chat", href: "/student/community/chat", icon: MessageSquare },
		{ label: "Notifications", href: "/dashboard#notifications", icon: Bell },
		{ label: "Settings", href: "/settings", icon: Settings },
	];
	return <aside className="sustain-card overflow-hidden lg:sticky lg:top-24"><div className="bg-[#0b4129] p-5 text-white"><p className="text-[10px] font-black uppercase tracking-[.16em] text-[#a9cdb3]">Student account</p><p className="mt-2 truncate text-lg font-black">{name || "Student"}</p><span className="mt-2 inline-flex rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold text-[#d1e3d7]">STUDENT</span></div><nav aria-label="Student dashboard" className="grid gap-1 p-3 sm:grid-cols-2 lg:grid-cols-1">{items.map(({ label, href, icon: Icon }) => { const path = href.split("?")[0].split("#")[0]; const active = pathname === path || (path === "/sdgs" && pathname.startsWith("/sdgs/")); return <Link key={label} href={href} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-bold transition ${active ? "bg-[#e8f5eb] text-[#0f5132]" : "text-[#52645a] hover:bg-[#f3f8f4] hover:text-[#0f5132]"}`}><Icon size={16} /><span>{label}</span></Link>; })}</nav><div className="border-t border-[#e8eee9] p-3"><button type="button" onClick={onLogout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-bold text-[#8b3940] hover:bg-[#fff2f2]"><LogOut size={16} />Logout</button></div></aside>;
}
