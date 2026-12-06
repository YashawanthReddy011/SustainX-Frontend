import api from "./api";

export type HomePageSectionKey =
	| "hero"
	| "announcements"
	| "impactStatistics"
	| "featuredSdgs"
	| "featuredProjects"
	| "featuredChallenges"
	| "communityHighlights"
	| "ecoGuardHighlights"
	| "modules"
	| "impactOverview"
	| "workflow"
	| "callToAction";

export type HomePageStatisticKey =
	| "sdgsCovered"
	| "activeChallenges"
	| "verifiedActions"
	| "impactProjects"
	| "resolvedIssues"
	| "participants"
	| "impactPoints";

export interface HomePageHighlight {
	title: string;
	description: string;
	imageUrl?: string;
	href?: string;
}

export interface HomePageContent {
	hero: { title: string; subtitle: string; backgroundImageUrl: string };
	featuredSdgNumbers: number[];
	featuredProjectIds: string[];
	featuredChallengeIds: string[];
	communityHighlights: HomePageHighlight[];
	ecoGuardHighlights: HomePageHighlight[];
	announcements: Array<{ title: string; body: string; published: boolean }>;
	impactStatistics: Array<{ key: HomePageStatisticKey; label: string; visible: boolean; order: number }>;
	sections: Array<{ key: HomePageSectionKey; visible: boolean; order: number }>;
	seo: { title: string; description: string; socialImageUrl: string };
}

export interface PublishedHomePage extends HomePageContent {
	sdgs: Array<{ id: number; title: string; description?: string; shortDescription?: string; color?: string }>;
	projects: Array<{ id: string; title: string; description?: string; imageUrl?: string; sdgId?: number; sdgNumbers?: number[]; isDemo?: boolean }>;
	challenges: Array<{ id: string; title: string; description?: string; coverImageUrl?: string; sdgNumbers?: number[]; isDemo?: boolean }>;
}

export async function getPublishedHomePage() {
	return (await api.get<PublishedHomePage>("/home-page")).data;
}
