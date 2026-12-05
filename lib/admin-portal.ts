export function getAdminPortalLoginUrl() {
	const configuredUrl = process.env.NEXT_PUBLIC_ADMIN_URL?.trim();
	const baseUrl = configuredUrl || (typeof window === "undefined"
		? "http://localhost:3001"
		: `${window.location.protocol}//${window.location.hostname}:3001`);
	const normalizedUrl = baseUrl.replace(/\/+$/, "");
	const loginUrl = normalizedUrl.endsWith("/login") ? normalizedUrl : `${normalizedUrl}/login`;
	const url = new URL(loginUrl);
	url.searchParams.set("portal", "ADMIN");
	return url.toString();
}

export function navigateToAdminPortalLogin() {
	window.location.assign(getAdminPortalLoginUrl());
}
