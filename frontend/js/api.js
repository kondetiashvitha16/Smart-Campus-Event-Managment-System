// api.js: every call to the backend goes through apiRequest().
// The server always answers { success: true, data } or { success: false, error: { code, message } }.

const API_BASE = "/api/v1";

class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function apiRequest(method, path, body) {
  const options = { method, headers: {} };

  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  // A fresh key for each POST: if the network retries the same request,
  // the server creates the record only once (hard rule 2)
  if (method === "POST") options.headers["Idempotency-Key"] = crypto.randomUUID();

  let response;
  try {
    response = await fetch(API_BASE + path, options);
  } catch (error) {
    throw new ApiError(0, "NETWORK_ERROR", "Cannot reach the server. Is it running? (npm start)");
  }

  const json = await response.json();
  if (!json.success) throw new ApiError(response.status, json.error.code, json.error.message);
  return json.data;
}

// Short names used by the pages
const api = {
  get: path => apiRequest("GET", path),
  post: (path, body) => apiRequest("POST", path, body),
  patch: (path, body) => apiRequest("PATCH", path, body),
  delete: path => apiRequest("DELETE", path)
};
