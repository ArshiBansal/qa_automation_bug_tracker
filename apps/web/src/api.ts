export const api = {
  async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const token = localStorage.getItem("bugtracker_token");
    const response = await fetch(path, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers
      }
    });
    if (response.status === 204) return undefined as T;
    const body = await response.json();
    if (!response.ok) {
      throw new Error(body.error?.message ?? "Request failed.");
    }
    return body as T;
  }
};
