"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Leaf, ArrowUpRight } from "lucide-react";
import { usePageVisibility } from "../navigation/PageVisibilityProvider";

export default function Footer() {
	const { isVisible } = usePageVisibility();
	const pathname = usePathname();
	if (pathname.startsWith("/admin")) return null;
	const isHomePage = pathname === "/";
	const platformLinks = [
		{ label: "SDG Learning", href: "/sdgs", pageId: "sdgs" },
		{ label: "Challenges", href: "/challenges", pageId: "challenges" },
		{ label: "Projects", href: "/projects", pageId: "projects" },
		{ label: "Impact Map", href: "/impact-map", pageId: "impact-map" },
		{ label: "Community", href: "/community", pageId: "community" },
	].filter((link) => isVisible(link.pageId));
	const moduleLinks = [
		{ label: "EduImpact", href: "/student", pageId: "student" },
		{ label: "CivicConnect", href: "/community", pageId: "community" },
		{ label: "EcoGuard", href: "/ecoguard", pageId: "ecoguard" },
	].filter((link) => isVisible(link.pageId));
	return (
		<footer className={isHomePage ? "home-footer text-white" : "bg-[#082f1e] text-white"}>
			<div className="page-container relative z-10 py-14">
				<div className="grid gap-10 md:grid-cols-4">
					<div className="md:col-span-2">
						<div className="mb-4 flex items-center gap-3">
							<div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
								<Leaf size={22} />
							</div>

							<div>
								<div className="text-xl font-extrabold">SustainX</div>
								<div className="text-xs text-[#a8c5b2]">
									Students • Society • Earth
								</div>
							</div>
						</div>

						<p className="max-w-xl text-sm leading-7 text-[#b6cfc0]">
							A digital platform that helps students and communities learn
							about the Sustainable Development Goals, participate in
							challenges, create projects and turn real-world action into
							measurable impact.
						</p>
					</div>

					<div>
						<h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">
							Platform
						</h3>

						<div className="flex flex-col gap-3 text-sm text-[#b6cfc0]">
							{platformLinks.map((link) => <Link key={link.pageId} href={link.href} className="hover:text-white">{link.label}</Link>)}
						</div>
					</div>

					<div>
						<h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">
							Modules
						</h3>

						<div className="flex flex-col gap-3 text-sm text-[#b6cfc0]">
							{moduleLinks.map((link) => <Link key={link.pageId} href={link.href} className="hover:text-white">{link.label}</Link>)}
							<Link href="/certificates" className="hover:text-white">
								Certificates
							</Link>
						</div>
					</div>
				</div>

				<div className="mt-12 flex flex-col justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#91b2a0] md:flex-row">
					<p>© {new Date().getFullYear()} SustainX. All rights reserved.</p>

					{isVisible("sdgs") && <Link
						href="/sdgs"
						className="flex items-center gap-1 hover:text-white"
					>
						Explore the SDGs <ArrowUpRight size={14} />
					</Link>}
				</div>
			</div>
		</footer>
	);
}
