import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from "axios";

type RecoverableRequestConfig = InternalAxiosRequestConfig & {
	_databaseReadyRetries?: number;
	_legacyRouteRetried?: boolean;
};

export function installApiRecovery(api: AxiosInstance, versionedBaseUrl: string) {
	api.interceptors.response.use(undefined, async (error: unknown) => {
		if (!axios.isAxiosError(error) || !error.config || !error.response) return Promise.reject(error);

		const config = error.config as RecoverableRequestConfig;
		const status = error.response.status;
		const responseError = error.response.data?.error;

		if (status === 503 && responseError === "The API database is not ready. Try again shortly." && (config._databaseReadyRetries ?? 0) < 2) {
			config._databaseReadyRetries = (config._databaseReadyRetries ?? 0) + 1;
			await new Promise((resolve) => setTimeout(resolve, 300 * config._databaseReadyRetries!));
			return api.request(config);
		}

		const legacyBaseUrl = versionedBaseUrl.replace(/\/api\/v1\/?$/, "/api");
		if (status === 404 && responseError === "API endpoint not found." && !config._legacyRouteRetried && config.baseURL?.replace(/\/+$/, "") === versionedBaseUrl && legacyBaseUrl !== versionedBaseUrl) {
			config._legacyRouteRetried = true;
			config.baseURL = legacyBaseUrl;
			return api.request(config);
		}

		return Promise.reject(error);
	});
}
