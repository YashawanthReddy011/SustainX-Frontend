"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import api from "../../lib/api";

export type FrontendPage = {
	id: string;
	label: string;
	path: string;
	description: string;
	visible: boolean;
};

const DEFAULT_PAGES: FrontendPage[] = [
	{ id: "home", label: "Home", path: "/", description: "Main landing page and impact overview.", visible: true },
	{ id: "sdgs", label: "SDGs", path: "/sdgs", description: "Sustainable Development Goal directory and detail pages.", visible: true },
	{ id: "challenges", label: "Challenges", path: "/challenges", description: "Public challenges and challenge details.", visible: true },
	{ id: "projects", label: "Projects", path: "/projects", description: "Published impact projects and project details.", visible: true },
	{ id: "community", label: "Community", path: "/community", description: "Community information and public reports.", visible: true },
	{ id: "ecoguard", label: "EcoGuard", path: "/ecoguard", description: "Environmental activities and submissions.", visible: true },
	{ id: "student", label: "Student", path: "/student", description: "Student learning and action area.", visible: true },
	{ id: "earth", label: "Earth", path: "/earth", description: "Earth and sustainability information.", visible: true },
	{ id: "impact-map", label: "Impact map", path: "/impact-map", description: "Map of recorded community impact.", visible: true },
];

type PageVisibilityContextValue = {
	pages: FrontendPage[];
	ready: boolean;
	isVisible: (pageId: string) => boolean;
	fallbackPath: string;
};

const PageVisibilityContext = createContext<PageVisibilityContextValue>({
	pages: DEFAULT_PAGES,
	ready: false,
	isVisible: () => true,
	fallbackPath: "/",
});

function pageForPath(pathname: string, pages: FrontendPage[]) {
	if (pathname === "/community/chat") return undefined;
	return pages.find((page) => page.path === "/"
		? pathname === "/"
		: pathname === page.path || pathname.startsWith(`${page.path}/`));
}

export function PageVisibilityProvider({ children }: { children: React.ReactNode }) {
	const [pages, setPages] = useState(DEFAULT_PAGES);
	const [ready, setReady] = useState(false);

	useEffect(() => {
		let active = true;
		api.get<{ pages: FrontendPage[] }>("/site/pages", { timeout: 5000 })
			.then(({ data }) => { if (active && Array.isArray(data.pages)) setPages(data.pages); })
			.catch(() => undefined)
			.finally(() => { if (active) setReady(true); });
		return () => { active = false; };
	}, []);

	const fallbackPath = pages.find((page) => page.visible)?.path ?? "/";

	const value = useMemo<PageVisibilityContextValue>(() => ({
		pages,
		ready,
		isVisible: (pageId) => pages.find((page) => page.id === pageId)?.visible ?? true,
		fallbackPath,
	}), [fallbackPath, pages, ready]);

	return <PageVisibilityContext.Provider value={value}>{children}</PageVisibilityContext.Provider>;
}

export function usePageVisibility() {
	return useContext(PageVisibilityContext);
}

export function PageVisibilityGate({ children }: { children: React.ReactNode }) {
	const pathname = usePathname();
	const router = useRouter();
	const { pages, ready, fallbackPath } = usePageVisibility();
	const currentPage = pageForPath(pathname, pages);
	const currentVisible = currentPage?.visible ?? true;

	useEffect(() => {
		if (ready && currentPage && !currentVisible) router.replace(fallbackPath);
	}, [currentPage, currentVisible, fallbackPath, ready, router]);

	if (currentPage && !ready) {
		return <div className="flex min-h-[60vh] items-center justify-center text-sm text-[#68776f]">Loading page settings…</div>;
	}
	if (currentPage && !currentVisible) {
		return <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center"><h1 className="text-xl font-black text-[#173526]">This page is currently unavailable.</h1><p className="text-sm text-[#68776f]">This page has been hidden from the public site.</p><Link href={fallbackPath} className="btn-primary mt-2">Go to an available page</Link></div>;
	}
	return children;
}
