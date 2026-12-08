import { ApiEnvelope } from "@/types/api";
import { useAuthStore } from "@/stores/authStore";

const API_BASE = "/api/v1";

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function tryRefreshAccessToken(): Promise<string | null> {
  const { refreshToken, setSession, clearSession } = useAuthStore.getState();
  if (!refreshToken) return null;
  try {
    const resp = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    if (!resp.ok) {
      clearSession();
      return null;
    }
    const json = (await resp.json()) as ApiEnvelope<any>;
    setSession(json.data.access_token, json.data.refresh_token, json.data.user);
    return json.data.access_token;
  } catch {
    clearSession();
    return null;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean } = {}
): Promise<ApiEnvelope<T>> {
  const { skipAuth, headers, ...rest } = options;
  const state = useAuthStore.getState();

  const buildHeaders = (token: string | null): HeadersInit => {
    const h: Record<string, string> = {};
    if (!(rest.body instanceof FormData)) {
      h["Content-Type"] = "application/json";
    }
    if (!skipAuth && token) {
      h["Authorization"] = `Bearer ${token}`;
    }
    return { ...h, ...(headers as Record<string, string>) };
  };

  let resp = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: buildHeaders(state.accessToken),
  });

  if (resp.status === 401 && !skipAuth && state.refreshToken && !path.includes("/auth/refresh")) {
    const newAccess = await tryRefreshAccessToken();
    if (newAccess) {
      resp = await fetch(`${API_BASE}${path}`, {
        ...rest,
        headers: buildHeaders(newAccess),
      });
    }
  }

  const contentType = resp.headers.get("content-type") || "";
  if (!resp.ok) {
    if (contentType.includes("application/json")) {
      const errBody = await resp.json();
      throw new ApiError(
        errBody.message || errBody.detail || "Request failed",
        resp.status,
        errBody.error_code
      );
    }
    throw new ApiError(`HTTP ${resp.status}`, resp.status);
  }

  return (await resp.json()) as ApiEnvelope<T>;
}

export async function apiDownload(path: string, filename: string): Promise<void> {
  const { accessToken } = useAuthStore.getState();
  const resp = await fetch(`${API_BASE}${path}`, {
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
  });
  if (!resp.ok) {
    throw new ApiError("Download failed", resp.status);
  }
  const blob = await resp.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
