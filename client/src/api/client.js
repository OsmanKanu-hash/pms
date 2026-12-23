// The only place the client talks to the server. Every data hook goes through
// api.get / api.post / api.put / api.delete.

export class ApiError extends Error {
  // details: [{ field, message }] when the server says which fields are wrong.
  constructor(message, status, details = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

// AuthContext registers a function here so an expired session returns the
// user to the sign-in page, whichever request discovered it.
let onUnauthorized = null;
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

// Give up on a request after this long instead of waiting forever.
const REQUEST_TIMEOUT_MS = 30_000;

async function request(method, path, body) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: "same-origin",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    if (error?.name === "TimeoutError") {
      throw new ApiError("The server took too long to respond. Check your connection and try again.", 0);
    }
    throw new ApiError("Cannot reach the server. Check your connection and try again.", 0);
  }

  let data = null;
  if (response.status !== 204) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith("/auth/")) onUnauthorized?.();
    throw new ApiError(data?.error ?? "Something went wrong. Please try again.", response.status, data?.details ?? []);
  }
  return data;
}

export const api = {
  get: (path) => request("GET", path),
  post: (path, body) => request("POST", path, body ?? {}),
  put: (path, body) => request("PUT", path, body ?? {}),
  delete: (path) => request("DELETE", path),
};
