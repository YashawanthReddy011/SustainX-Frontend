"use client";

import { useCallback, useEffect, useState } from "react";
import type { SdgLanguage } from "../lib/sdg-language";

const eventName = "sustainx-sdg-language-change";

export function useSdgLanguage() {
	const [language, setLanguageState] = useState<SdgLanguage>("en");
	useEffect(() => {
		const saved = window.localStorage.getItem("sustainx-sdg-language");
		if (saved === "kn") setLanguageState("kn");
		const sync = (event: Event) => {
			const value = (event as CustomEvent<SdgLanguage>).detail;
			if (value === "en" || value === "kn") setLanguageState(value);
		};
		window.addEventListener(eventName, sync);
		return () => window.removeEventListener(eventName, sync);
	}, []);
	const setLanguage = useCallback((value: SdgLanguage) => {
		window.localStorage.setItem("sustainx-sdg-language", value);
		setLanguageState(value);
		window.dispatchEvent(new CustomEvent(eventName, { detail: value }));
	}, []);
	return { language, setLanguage };
}
