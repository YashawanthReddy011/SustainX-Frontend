import type { Metadata } from "next";
import HomePageClient from "../components/home/HomePageClient";
import type { PublishedHomePage } from "../lib/home-page";

export const dynamic = "force-dynamic";

async function loadPublishedHomePage(): Promise<PublishedHomePage | null> {
	const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";
	const apiUrl = new URL(configuredApiUrl);
	const path = apiUrl.pathname.replace(/\/+$/, "");
	apiUrl.pathname = path.endsWith("/api/v1") ? path : path.endsWith("/api") ? `${path}/v1` : `${path}/api/v1`;
	apiUrl.pathname = `${apiUrl.pathname.replace(/\/+$/, "")}/home-page`;
	try {
		const response = await fetch(apiUrl, { cache: "no-store" });
		if (!response.ok) throw new Error(`Homepage content request failed with HTTP ${response.status}.`);
		const payload: unknown = await response.json();
		if (typeof payload !== "object" || payload === null) throw new Error("Homepage content response was invalid.");
		if ("success" in payload && payload.success === true && "data" in payload) return payload.data as PublishedHomePage;
		if ("hero" in payload) return payload as PublishedHomePage;
		throw new Error("Homepage content response did not contain published content.");
	} catch (error) {
		console.error("Unable to load published homepage content for server metadata.", error);
		return null;
	}
}

export async function generateMetadata(): Promise<Metadata> {
	const content = await loadPublishedHomePage();
	const title = content?.seo.title ?? "SustainX — Students, Society & Earth";
	const description = content?.seo.description ?? "Learn. Act. Connect. Create Impact. A student-driven SDG platform for education, community and environmental action.";
	const image = content?.seo.socialImageUrl;
	return {
		title,
		description,
		openGraph: { title, description, ...(image ? { images: [image] } : {}) },
		twitter: { card: image ? "summary_large_image" : "summary", title, description, ...(image ? { images: [image] } : {}) },
	};
}

export default async function HomePage() {
	const content = await loadPublishedHomePage();
	return <HomePageClient initialHomePage={content} />;
}
