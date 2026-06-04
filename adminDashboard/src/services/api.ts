import axios, {
  AxiosError,
  AxiosInstance,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";

/**
 * In-memory access token. Refresh token lives in an httpOnly cookie set by the
 * backend, so we never read it from JS.
 */
let accessToken: string | null = null;
let onAuthFailure: (() => void) | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAuthFailureHandler(handler: () => void) {
  onAuthFailure = handler;
}

const api: AxiosInstance = axios.create({
  baseURL: "/api",
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessToken) {
    config.headers.set("Authorization", `Bearer ${accessToken}`);
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const res = await axios.post<{ ok: true; data: { accessToken: string } }>(
        "/api/auth/refresh",
        {},
        { withCredentials: true },
      );
      const token = res.data?.data?.accessToken ?? null;
      if (token) setAccessToken(token);
      return token;
    } catch {
      setAccessToken(null);
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

interface RetryConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
}

api.interceptors.response.use(
  // Auto-unwrap { ok, data } so existing code can still use res.data directly
  (response: AxiosResponse) => {
    const body = response.data;
    if (body && typeof body === "object" && "ok" in body && body.ok === true) {
      response.data = body.data;
    }
    return response;
  },
  async (error: AxiosError) => {
    const original = error.config as RetryConfig | undefined;
    const status = error.response?.status;
    const url = original?.url ?? "";

    // Skip refresh attempts on the refresh endpoint itself to avoid loops
    if (
      status === 401 &&
      original &&
      !original._retried &&
      !url.includes("/auth/refresh") &&
      !url.includes("/auth/login")
    ) {
      original._retried = true;
      const newToken = await refreshAccessToken();
      if (newToken) {
        original.headers = original.headers ?? {};
        (original.headers as Record<string, string>).Authorization = `Bearer ${newToken}`;
        return api.request(original);
      }
      onAuthFailure?.();
    }

    return Promise.reject(error);
  },
);

export default api;
