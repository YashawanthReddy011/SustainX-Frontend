"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import api from "../../lib/admin/api";
import { normalizeReturnPath } from "../../lib/admin/return-path";

export default function AdminGuard({ children }: { children: React.ReactNode }) {
	const pathname = usePathname(); const router = useRouter(); const [ready, setReady] = useState(false);
	useEffect(() => {
		if (pathname === "/admin/login") { setReady(true); return; }
		const requestedPath = normalizeReturnPath(`${window.location.pathname}${window.location.search}${window.location.hash}`);
		const loginHref = requestedPath ? `/admin/login?next=${encodeURIComponent(requestedPath)}` : "/admin/login";
		api.get("/auth/me").then(({ data }) => {
			if (data?.role !== "ADMIN") { localStorage.removeItem("sustainx_user"); router.replace(loginHref); return; }
			localStorage.setItem("sustainx_user", JSON.stringify(data)); setReady(true);
		}).catch((error) => {
			const status = (error as { response?: { status?: number } } | null)?.response?.status;
			if (status === 401 || status === 403) {
				localStorage.removeItem("sustainx_user");
				router.replace(loginHref);
				return;
			}
			// A temporary API/network failure must not erase a valid admin session.
			setReady(true);
		});
	}, [pathname, router]);
	if (!ready && pathname !== "/admin/login") return <main className="admin-content"><div className="page-container py-12 text-sm text-[#728078]">Checking administrator access…</div></main>;
	return <>{children}</>;
}
