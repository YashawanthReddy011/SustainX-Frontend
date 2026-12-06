import type { SDG, SDGTranslationContent } from "../types";

export type SdgLanguage = "en" | "kn";

export function localizeSDG(sdg: SDG, language: SdgLanguage): SDG {
	if (language !== "kn" || !sdg.kannadaContent) return sdg;
	const kannada = sdg.kannadaContent as Partial<SDGTranslationContent>;
	const text = (value: string | undefined, fallback: string) => value?.trim() ? value : fallback;
	const list = (value: string[] | undefined, fallback: string[]) => value?.length ? value : fallback;
	return {
		...sdg,
		title: text(kannada.title, sdg.title),
		shortDescription: text(kannada.shortDescription, sdg.shortDescription),
		overview: text(kannada.overview, sdg.overview),
		problems: list(kannada.problems, sdg.problems),
		examples: list(kannada.examples, sdg.examples),
		causes: list(kannada.causes, sdg.causes),
		affectedGroups: list(kannada.affectedGroups, sdg.affectedGroups),
		consequences: list(kannada.consequences, sdg.consequences),
		whyItMatters: text(kannada.whyItMatters, sdg.whyItMatters),
		solutions: list(kannada.solutions, sdg.solutions),
		projectIdeas: kannada.projectIdeas && kannada.projectIdeas.length >= 4 ? kannada.projectIdeas : sdg.projectIdeas,
		targets: list(kannada.targets, sdg.targets),
		references: list(kannada.references, sdg.references),
		language,
	};
}
