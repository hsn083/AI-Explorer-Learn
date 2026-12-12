export interface ApiResponse {
  success?: boolean;
  error?: string;
  message?: string;
  errors?: Record<string, string>;
  [key: string]: unknown;
}

function isRecord(value: unknown): value is ApiResponse {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fallbackMessage(response: Response) {
  if (response.status === 401) return "Your session has expired. Please sign in again.";
  if (response.status === 403) return "You do not have permission to complete this request.";
  if (response.status >= 500) return "Something went wrong. Please try again.";
  return "The request could not be completed. Please try again.";
}

export async function readApiResponse<T = any>(
  response: Response
): Promise<T> {
  let text: string;
  try {
    text = await response.text();
  } catch {
    throw new Error("Could not read the server response. Please try again.");
  }

  if (!text.trim()) {
    if (!response.ok) {
      const message = fallbackMessage(response);
      return { success: false, error: message, message } as T;
    }
    return {} as T;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    if (!response.ok) {
      const message = fallbackMessage(response);
      return { success: false, error: message, message } as T;
    }
    throw new Error("The server returned an unexpected response. Please try again.");
  }

  if (!isRecord(parsed)) {
    if (!response.ok) {
      const message = fallbackMessage(response);
      return { success: false, error: message, message } as T;
    }
    throw new Error("The server returned an unexpected response. Please try again.");
  }

  if (!response.ok && typeof parsed.error !== "string" && typeof parsed.message !== "string") {
    const message = fallbackMessage(response);
    return { ...parsed, success: false, error: message, message } as T;
  }

  const authExpired = response.status === 401 &&
    (!parsed.error || /^(not authenticated|unauthorized)$/i.test(parsed.error));
  if (authExpired) {
    const message = "Your session has expired. Please sign in again.";
    return {
      ...parsed,
      success: false,
      error: message,
      message,
    } as T;
  }

  if (!response.ok) {
    const message = parsed.message || parsed.error || fallbackMessage(response);
    return { ...parsed, success: false, error: parsed.error || message, message } as T;
  }

  return parsed as T;
}

export async function apiFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new Error("Unable to connect. Check your internet connection and try again.");
  }
}
