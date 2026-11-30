import axios from 'axios';
import { configureAuth, useAuthStore } from '~/stores/auth';

// These carry no access token, and a 401 from one of them answers the credentials sent rather than
// a session that went stale
const AUTH_ENDPOINTS = ['/auth/login', '/auth/register', '/auth/demo', '/auth/refresh', '/auth/logout'];
const isAuthEndpoint = (url = '') => AUTH_ENDPOINTS.some((endpoint) => url.includes(endpoint));

export default defineNuxtPlugin((nuxtApp) => {
    const config = useRuntimeConfig();
    const options = {
        baseURL: config.public.apiBaseUrl,
        // The refresh token travels in an HttpOnly cookie, so requests carry credentials
        withCredentials: true,
        headers: { 'Content-Type': 'application/json' }
    };

    const api = axios.create(options);
    const authApi = axios.create(options);
    configureAuth({ client: authApi, autoDemoLogin: config.public.autoDemoLogin });
    const auth = useAuthStore(nuxtApp.$pinia);

    api.interceptors.request.use(async (request) => {
        if (isAuthEndpoint(request.url)) return request;
        let token = auth.accessToken;
        // An expired token is renewed before the call instead of after a guaranteed 401
        if ((!token || !auth.hasValidToken()) && auth.user) {
            token = await auth.refresh().catch(() => null);
        }
        if (token) {
            request.headers.Authorization = `Bearer ${token}`;
        }
        return request;
    });

    api.interceptors.response.use(
        (response) => response,
        async (error) => {
            const status = error.response ? error.response.status : null;
            const request = error.config;
            if (status === 401 && request && !isAuthEndpoint(request.url) && !request._retried) {
                request._retried = true;
                if (auth.user) {
                    try {
                        const token = await auth.refresh();
                        request.headers.Authorization = `Bearer ${token}`;
                        return api.request(request);
                    } catch {
                        // The session cannot be renewed; fall through to the login page
                    }
                }
                auth.clearSession();
                const current = nuxtApp.$router.currentRoute.value.fullPath;
                nuxtApp.$router.push({ path: '/login', query: { redirect: current } });
            }
            return Promise.reject(error);
        }
    );

    return {
        provide: {
            api,
            authApi,
        },
    };

});
