const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:5000/api"
).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, status, code, details) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(path, { method = "GET", body, signal } = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    signal,
    headers: {
      Accept: "application/json",
      ...(body === undefined ? {} : { "Content-Type": "application/json" })
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });

  if (response.status === 204) {
    return undefined;
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError("The API returned an invalid response.", response.status);
  }

  if (!response.ok) {
    throw new ApiError(
      payload?.error?.message || "The request could not be completed.",
      response.status,
      payload?.error?.code,
      payload?.error?.details
    );
  }

  return payload;
}

function resourceData(payload, resource) {
  if (!payload || !Object.hasOwn(payload, "data")) {
    throw new ApiError(`The API returned no ${resource} data.`, 502, "INVALID_RESPONSE");
  }
  return payload.data;
}

export function listApplications({
  page = 1,
  limit = 25,
  status = "",
  q = "",
  sortBy = "updatedAt",
  sortOrder = "desc",
  signal
} = {}) {
  const search = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sortBy,
    sortOrder
  });
  if (status) search.set("status", status);
  if (q.trim()) search.set("q", q.trim());
  return request(`/applications?${search.toString()}`, { signal });
}

export async function getApplication(id) {
  const response = await request(`/applications/${encodeURIComponent(id)}`);
  return resourceData(response, "application");
}

export async function createApplication(application) {
  const response = await request("/applications", {
    method: "POST",
    body: application
  });
  return resourceData(response, "application");
}

export async function updateApplication(id, updates) {
  const response = await request(`/applications/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: updates
  });
  return resourceData(response, "application");
}

export function deleteApplication(id) {
  return request(`/applications/${encodeURIComponent(id)}`, {
    method: "DELETE"
  });
}

export async function createInterview(applicationId, interview) {
  const response = await request(
    `/applications/${encodeURIComponent(applicationId)}/interviews`,
    { method: "POST", body: interview }
  );
  return resourceData(response, "interview");
}

export async function updateInterview(applicationId, interviewId, updates) {
  const response = await request(
    `/applications/${encodeURIComponent(applicationId)}/interviews/${encodeURIComponent(interviewId)}`,
    { method: "PATCH", body: updates }
  );
  return resourceData(response, "interview");
}

export function deleteInterview(applicationId, interviewId) {
  return request(
    `/applications/${encodeURIComponent(applicationId)}/interviews/${encodeURIComponent(interviewId)}`,
    { method: "DELETE" }
  );
}

export async function getAnalyticsOverview({ signal } = {}) {
  const response = await request("/analytics/overview", { signal });
  const data = resourceData(response, "analytics");
  const numericMetrics = [
    "totalApplications",
    "shortlisted",
    "interviews",
    "offers",
    "rejected"
  ];
  if (
    !data ||
    numericMetrics.some((key) => !Number.isFinite(data[key])) ||
    !Array.isArray(data.statusBreakdown) ||
    !Array.isArray(data.monthlyApplications)
  ) {
    throw new ApiError("The API returned invalid dashboard metrics.", 502, "INVALID_RESPONSE");
  }
  return data;
}
