"use client";

import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";

export default function AdminFrame({ children }: { children: React.ReactNode }) {
	const pathname = usePathname();
	if (pathname === "/admin/login") return <>{children}</>;
	return <div className="admin-shell"><Sidebar /><div className="admin-main"><header className="admin-topbar"><div><p className="text-xs font-bold uppercase tracking-wider text-[#87948d]">SustainX</p><p className="text-sm font-black text-[#183529]">Administration Console</p></div><div className="flex items-center gap-3"><div className="hidden text-right sm:block"><p className="text-xs font-bold text-[#183529]">Administrator</p><p className="text-[10px] text-[#87948d]">ADMIN</p></div><div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#dcefe1] text-sm font-black text-[#0f5132]">A</div></div></header>{children}</div></div>;
}
