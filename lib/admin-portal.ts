export function getAdminPortalLoginUrl() {
	const url = new URL(getAdminPortalUrl("login"));
	url.searchParams.set("portal", "ADMIN");
	return url.toString();
}

export function getAdminPortalUrl(path: string) {
	const baseUrl = typeof window === "undefined"
		? "http://localhost:3000"
		: `${window.location.protocol}//${window.location.host}`;
	return new URL(`/admin/${path.replace(/^\/+/, "").replace(/^admin\/+/, "")}`, baseUrl).toString();
}

export function navigateToAdminPortalLogin() {
	window.location.assign(getAdminPortalLoginUrl());
}
