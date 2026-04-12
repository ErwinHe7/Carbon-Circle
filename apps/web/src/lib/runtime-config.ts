const browserVisibleApiBaseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export const publicApiBaseUrl = browserVisibleApiBaseUrl;

export const serverApiBaseUrl =
  process.env.API_BASE_URL ??
  (browserVisibleApiBaseUrl.includes("://api:") ? undefined : browserVisibleApiBaseUrl) ??
  "http://localhost:8000";
