export function getAdminPortalLoginUrl() {
	return `${getAdminPortalUrl("login")}?portal=ADMIN`;
}

export function getAdminPortalUrl(path: string) {
	return `/admin/${path.replace(/^\/+/, "").replace(/^admin\/+/, "")}`;
}

export function navigateToAdminPortalLogin() {
	window.location.assign(getAdminPortalLoginUrl());
}
