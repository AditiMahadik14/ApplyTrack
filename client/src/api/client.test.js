import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createApplication,
  createInterview,
  deleteApplication,
  deleteInterview,
  getAnalyticsOverview,
  getApplication,
  listApplications,
  updateApplication,
  updateInterview
} from "./client.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("applications API client", () => {
  it("uses the configured API base URL and sends pagination and filters", async () => {
    const listResponse = {
      data: [],
      meta: { page: 2, limit: 25, hasMore: false }
    };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => listResponse
    });
    vi.stubGlobal("fetch", fetchMock);

    const response = await listApplications({
      page: 2,
      status: "Offer",
      q: " Northstar Labs ",
      sortBy: "company",
      sortOrder: "asc"
    });

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(
      "http://127.0.0.1:5000/api/applications?page=2&limit=25&sortBy=company&sortOrder=asc&status=Offer&q=Northstar+Labs"
    );
    expect(options.method).toBe("GET");
    expect(response).toEqual(listResponse);
  });

  it("surfaces API errors as typed errors with field details", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({
        error: {
          code: "VALIDATION_ERROR",
          message: "Request data is invalid.",
          details: [{ path: "company", message: "Required" }]
        }
      })
    }));

    await expect(listApplications()).rejects.toMatchObject({
      name: "ApiError",
      status: 400,
      code: "VALIDATION_ERROR",
      details: [{ path: "company", message: "Required" }]
    });
  });

  it("accepts the server analytics response contract", async () => {
    const overview = {
      totalApplications: 3,
      shortlisted: 1,
      interviews: 2,
      offers: 1,
      rejected: 0,
      statusBreakdown: [{ status: "Applied", count: 1 }],
      monthlyApplications: [{ month: "2026-12", count: 3 }]
    };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: overview })
    }));

    await expect(getAnalyticsOverview()).resolves.toEqual(overview);
  });

  it("rejects malformed analytics payloads instead of displaying zeroes", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: { totalApplications: 0 } })
    }));

    await expect(getAnalyticsOverview()).rejects.toMatchObject({
      name: "ApiError",
      status: 502,
      code: "INVALID_RESPONSE"
    });
  });

  it("handles successful no-content deletes without parsing a response body", async () => {
    const json = vi.fn();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
      json
    }));

    await expect(deleteApplication("application-id")).resolves.toBeUndefined();
    expect(json).not.toHaveBeenCalled();
  });

  it("uses the application REST paths and request bodies for CRUD", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: { _id: "application-1", company: "Acme" } })
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({ data: { _id: "application-2", company: "Northstar" } })
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: { _id: "application-1", status: "Offer" } })
      })
      .mockResolvedValueOnce({ ok: true, status: 204 });
    vi.stubGlobal("fetch", fetchMock);

    await getApplication("application-1");
    await createApplication({ company: "Northstar", role: "Engineer" });
    await updateApplication("application-1", { status: "Offer" });
    await deleteApplication("application-1");

    expect(fetchMock.mock.calls.map(([url, options]) => [url, options.method])).toEqual([
      ["http://127.0.0.1:5000/api/applications/application-1", "GET"],
      ["http://127.0.0.1:5000/api/applications", "POST"],
      ["http://127.0.0.1:5000/api/applications/application-1", "PATCH"],
      ["http://127.0.0.1:5000/api/applications/application-1", "DELETE"]
    ]);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
      company: "Northstar",
      role: "Engineer"
    });
    expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toEqual({ status: "Offer" });
  });

  it("uses the nested interview REST routes for scheduling, editing, and removal", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({ data: { _id: "interview-1" } })
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: { _id: "interview-1", notes: "Follow up" } })
      })
      .mockResolvedValueOnce({ ok: true, status: 204 });
    vi.stubGlobal("fetch", fetchMock);

    await createInterview("application-1", { scheduledAt: "2026-12-20T10:00:00.000Z" });
    await updateInterview("application-1", "interview-1", { notes: "Follow up" });
    await deleteInterview("application-1", "interview-1");

    expect(fetchMock.mock.calls.map(([url, options]) => [url, options.method])).toEqual([
      ["http://127.0.0.1:5000/api/applications/application-1/interviews", "POST"],
      ["http://127.0.0.1:5000/api/applications/application-1/interviews/interview-1", "PATCH"],
      ["http://127.0.0.1:5000/api/applications/application-1/interviews/interview-1", "DELETE"]
    ]);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ notes: "Follow up" });
  });
});
