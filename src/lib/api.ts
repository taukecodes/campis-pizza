export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export class ApiError extends Error {
  status: number;
  data: Record<string, unknown>;

  constructor(message: string, status: number, data: Record<string, unknown> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("campis_token");
}

export function setToken(token: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem("campis_token", token);
}

export function clearToken() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("campis_token");
}

export async function apiRequest<T = Record<string, unknown>>(
  endpoint: string,
  options: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  const { auth = false, headers, body, ...rest } = options;
  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;

  const finalHeaders: Record<string, string> = {
    ...(!isFormData ? { "Content-Type": "application/json" } : {}),
    ...(headers as Record<string, string>),
  };

  if (auth) {
    const token = getToken();
    if (token) {
      finalHeaders.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...rest,
    body,
    headers: finalHeaders,
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  if (!res.ok) {
    const msg =
      (typeof data.message === "string" && data.message) ||
      (typeof data.error === "string" && data.error) ||
      "Request failed";
    throw new ApiError(msg, res.status, data);
  }

  return data as T;
}

export async function uploadImageFile(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("image", file);

  const res = await apiRequest<{ success: boolean; url: string }>(
    "/api/upload/image",
    {
      method: "POST",
      body: formData,
    },
  );

  if (!res.url) {
    throw new Error("Image URL was not returned by server.");
  }

  return res.url;
}
