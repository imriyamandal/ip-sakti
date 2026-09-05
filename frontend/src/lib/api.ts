/**
 * Resilient API fetch client that handles Next.js relative rewrites and direct FastAPI backend URL.
 */
export const API_BASE = typeof window !== "undefined"
  ? (process.env.NEXT_PUBLIC_API_URL || "")
  : (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000");

export async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
  const cleanPath = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  
  // 1. First attempt: relative URL (routed through Next.js rewrite proxy or same origin)
  try {
    const res = await fetch(cleanPath, options);
    if (res.status !== 404 && res.status !== 502) {
      return res;
    }
  } catch (err) {
    // Relative proxy might have failed, try direct FastAPI host
  }

  // 2. Fallback attempt: direct localhost:8000
  const directUrl = `http://localhost:8000${cleanPath}`;
  return fetch(directUrl, options);
}
