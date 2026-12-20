import { z } from "zod";
import { applicationStatuses } from "../models/Application.js";
import { HttpError } from "../errors/HttpError.js";

const dateInput = z
  .union([z.string().date(), z.string().datetime({ offset: true })])
  .transform((value) => new Date(value));

const safeUrl = z
  .string()
  .trim()
  .max(2048)
  .url()
  .refine((value) => {
    try {
      const protocol = new URL(value).protocol;
      return protocol === "http:" || protocol === "https:";
    } catch {
      return false;
    }
  }, "URL must use http or https.");

const optionalUrl = z.union([safeUrl, z.literal("")]).optional();

const applicationFields = {
  company: z.string().trim().min(1).max(160),
  role: z.string().trim().min(1).max(160),
  status: z.enum(applicationStatuses),
  location: z.string().trim().max(160),
  jobUrl: optionalUrl,
  appliedAt: dateInput,
  notes: z.string().trim().max(5000)
};

const interviewFields = {
  scheduledAt: dateInput,
  type: z.enum(["Phone", "Video", "On-site", "Other"]),
  notes: z.string().trim().max(2000),
  outcome: z.string().trim().max(1000)
};

function positiveQueryInteger(defaultValue, maximum) {
  return z.preprocess(
    (value) => (value === undefined ? String(defaultValue) : value),
    z
      .string()
      .regex(/^[1-9]\d*$/)
      .transform(Number)
      .pipe(z.number().int().max(maximum))
  );
}

function validationDetails(error) {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message
  }));
}

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new HttpError(
      400,
      "VALIDATION_ERROR",
      "Request data is invalid.",
      validationDetails(result.error)
    );
  }
  return result.data;
}

export const applicationCreateSchema = z
  .object({
    company: applicationFields.company,
    role: applicationFields.role,
    status: applicationFields.status.optional(),
    location: applicationFields.location.optional(),
    jobUrl: applicationFields.jobUrl,
    appliedAt: applicationFields.appliedAt.optional(),
    notes: applicationFields.notes.optional()
  })
  .strict();

export const applicationUpdateSchema = z
  .object(applicationFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one application field must be provided."
  });

export const interviewCreateSchema = z
  .object({
    scheduledAt: interviewFields.scheduledAt,
    type: interviewFields.type.optional(),
    notes: interviewFields.notes.optional(),
    outcome: interviewFields.outcome.optional()
  })
  .strict();

export const interviewUpdateSchema = z
  .object(interviewFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one interview field must be provided."
  });

export const applicationListQuerySchema = z
  .object({
    status: z.enum(applicationStatuses).optional(),
    q: z.string().trim().min(1).max(100).optional(),
    page: positiveQueryInteger(1, 1000),
    limit: positiveQueryInteger(25, 100),
    sortBy: z.enum(["updatedAt", "appliedAt", "company", "role"]).default("updatedAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc")
  })
  .strict();

export function parseApplicationCreate(value) {
  return parse(applicationCreateSchema, value);
}

export function parseApplicationUpdate(value) {
  return parse(applicationUpdateSchema, value);
}

export function parseInterviewCreate(value) {
  return parse(interviewCreateSchema, value);
}

export function parseInterviewUpdate(value) {
  return parse(interviewUpdateSchema, value);
}

export function parseApplicationListQuery(value) {
  return parse(applicationListQuerySchema, value);
}
