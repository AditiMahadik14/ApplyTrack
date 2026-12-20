import { afterEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { connectToDatabase } from "../src/config/db.js";
import Application from "../src/models/Application.js";
import {
  parseApplicationCreate,
  parseApplicationListQuery
} from "../src/validators/applicationSchemas.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("application API validation", () => {
  it("rejects application payloads with missing or unknown fields", async () => {
    const response = await request(app)
      .post("/api/applications")
      .send({ company: "Acme", unexpected: true });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: "role" }),
        expect.objectContaining({ path: "" })
      ])
    );
  });

  it("rejects invalid identifiers without querying MongoDB", async () => {
    const response = await request(app).get("/api/applications/not-an-id");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_ID");
  });

  it("rejects unsupported application status filters", async () => {
    const response = await request(app)
      .get("/api/applications")
      .query({ status: "InProgress" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects page sizes above the configured maximum", async () => {
    const response = await request(app)
      .get("/api/applications")
      .query({ limit: 101 });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects page offsets above the configured maximum", async () => {
    const response = await request(app)
      .get("/api/applications")
      .query({ page: 1001 });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("only accepts supported application sort fields", async () => {
    const response = await request(app)
      .get("/api/applications")
      .query({ sortBy: "interviews" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects empty application updates before querying MongoDB", async () => {
    const response = await request(app)
      .patch("/api/applications/000000000000000000000001")
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("validates interview requests before querying MongoDB", async () => {
    const response = await request(app)
      .post("/api/applications/000000000000000000000001/interviews")
      .send({ type: "Video" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns a structured 404 for unknown routes", async () => {
    const response = await request(app).get("/api/missing");

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });
});

describe("MongoDB configuration", () => {
  it("fails clearly when the MongoDB URI is missing", async () => {
    await expect(connectToDatabase("")).rejects.toThrow(
      "MONGODB_URI is required to start the API."
    );
  });
});

describe("dashboard analytics API", () => {
  it("returns status, interview, and trend metrics from the MongoDB aggregation", async () => {
    const aggregate = {
      option: vi.fn().mockResolvedValue([{
        total: [{ count: 4 }],
        statuses: [
          { _id: "Applied", count: 1 },
          { _id: "Interviewing", count: 1 },
          { _id: "Offer", count: 1 },
          { _id: "Rejected", count: 1 }
        ],
        interviews: [{ _id: null, count: 2 }],
        monthly: []
      }])
    };
    vi.spyOn(Application, "aggregate").mockReturnValue(aggregate);

    const response = await request(app).get("/api/analytics/overview");

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      totalApplications: 4,
      shortlisted: 1,
      interviews: 2,
      offers: 1,
      rejected: 1
    });
    expect(response.body.data.monthlyApplications).toHaveLength(6);
    expect(aggregate.option).toHaveBeenCalledWith({ maxTimeMS: 2000 });
  });
});

describe("application list integration contract", () => {
  it("applies the client query options and returns the pagination envelope", async () => {
    const query = {
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      maxTimeMS: vi.fn().mockResolvedValue([
        { _id: "application-one", company: "Acme", status: "Offer" },
        { _id: "application-two", company: "Acme", status: "Offer" }
      ])
    };
    const find = vi.spyOn(Application, "find").mockReturnValue(query);

    const response = await request(app)
      .get("/api/applications")
      .query({
        page: 2,
        limit: 1,
        status: "Offer",
        q: "Acme",
        sortBy: "company",
        sortOrder: "asc"
      });

    expect(find).toHaveBeenCalledTimes(1);
    const [filter] = find.mock.calls[0];
    expect(filter.status).toBe("Offer");
    expect(filter.$or).toHaveLength(2);
    expect(filter.$or[0].company.source).toBe("Acme");
    expect(query.sort).toHaveBeenCalledWith({ company: 1, _id: 1 });
    expect(query.skip).toHaveBeenCalledWith(1);
    expect(query.limit).toHaveBeenCalledWith(2);
    expect(query.maxTimeMS).toHaveBeenCalledWith(2000);
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.meta).toEqual({ page: 2, limit: 1, hasMore: true });
  });
});

describe("application creation contract", () => {
  it("persists normalized form values and returns the resource envelope", async () => {
    const save = vi
      .spyOn(Application.prototype, "save")
      .mockImplementation(async function () {
        return this;
      });

    const response = await request(app)
      .post("/api/applications")
      .send({
        company: "  Acme  ",
        role: "Engineer",
        appliedAt: "2026-01-15",
        jobUrl: ""
      });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      company: "Acme",
      role: "Engineer",
      status: "Applied",
      jobUrl: "",
      interviews: []
    });
    expect(response.body.data.appliedAt).toMatch(/^2026-01-15T/);
    expect(save).toHaveBeenCalledTimes(1);
  });
});

describe("application input normalization", () => {
  it("converts an accepted application date to a Date for Mongoose", () => {
    const application = parseApplicationCreate({
      company: "  Acme  ",
      role: "Engineer",
      appliedAt: "2026-01-15"
    });

    expect(application.company).toBe("Acme");
    expect(application.appliedAt).toBeInstanceOf(Date);
  });

  it("only accepts http and https job posting links", () => {
    expect(() => parseApplicationCreate({
      company: "Acme",
      role: "Engineer",
      jobUrl: "javascript:alert(1)"
    })).toThrow("Request data is invalid.");
  });

  it("applies safe defaults to application list pagination", () => {
    expect(parseApplicationListQuery({})).toMatchObject({
      page: 1,
      limit: 25,
      sortBy: "updatedAt",
      sortOrder: "desc"
    });
  });
});
