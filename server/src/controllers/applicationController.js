import mongoose from "mongoose";
import Application from "../models/Application.js";
import { HttpError } from "../errors/HttpError.js";
import {
  parseApplicationCreate,
  parseApplicationListQuery,
  parseApplicationUpdate,
  parseInterviewCreate,
  parseInterviewUpdate
} from "../validators/applicationSchemas.js";

function assertValidId(id) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new HttpError(400, "INVALID_ID", "A supplied identifier is invalid.");
  }
}

async function findApplicationOrThrow(id) {
  assertValidId(id);
  const application = await Application.findById(id);
  if (!application) {
    throw new HttpError(404, "APPLICATION_NOT_FOUND", "Application not found.");
  }
  return application;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function listApplications(req, res) {
  const query = parseApplicationListQuery(req.query);
  const filter = {};

  if (query.status) {
    filter.status = query.status;
  }
  if (query.q) {
    const search = new RegExp(escapeRegex(query.q), "i");
    filter.$or = [{ company: search }, { role: search }];
  }

  const skip = (query.page - 1) * query.limit;
  const sortDirection = query.sortOrder === "asc" ? 1 : -1;
  const results = await Application.find(filter)
    .sort({ [query.sortBy]: sortDirection, _id: sortDirection })
    .skip(skip)
    .limit(query.limit + 1)
    .maxTimeMS(2000);
  const hasMore = results.length > query.limit;
  res.json({
    data: results.slice(0, query.limit),
    meta: {
      page: query.page,
      limit: query.limit,
      hasMore
    }
  });
}

export async function createApplication(req, res) {
  const application = new Application(parseApplicationCreate(req.body));
  await application.save();
  res.status(201).json({ data: application });
}

export async function getApplication(req, res) {
  const application = await findApplicationOrThrow(req.params.applicationId);
  res.json({ data: application });
}

export async function updateApplication(req, res) {
  const updates = parseApplicationUpdate(req.body);
  const application = await findApplicationOrThrow(req.params.applicationId);
  Object.assign(application, updates);
  await application.save();
  res.json({ data: application });
}

export async function deleteApplication(req, res) {
  const application = await findApplicationOrThrow(req.params.applicationId);
  await application.deleteOne();
  res.status(204).end();
}

export async function createInterview(req, res) {
  const interviewData = parseInterviewCreate(req.body);
  const application = await findApplicationOrThrow(req.params.applicationId);
  application.interviews.push(interviewData);
  await application.save();
  res.status(201).json({ data: application.interviews.at(-1) });
}

export async function updateInterview(req, res) {
  assertValidId(req.params.applicationId);
  assertValidId(req.params.interviewId);
  const updates = parseInterviewUpdate(req.body);
  const application = await Application.findById(req.params.applicationId);
  if (!application) {
    throw new HttpError(404, "APPLICATION_NOT_FOUND", "Application not found.");
  }

  const interview = application.interviews.id(req.params.interviewId);
  if (!interview) {
    throw new HttpError(404, "INTERVIEW_NOT_FOUND", "Interview not found.");
  }

  Object.assign(interview, updates);
  await application.save();
  res.json({ data: interview });
}

export async function deleteInterview(req, res) {
  assertValidId(req.params.applicationId);
  assertValidId(req.params.interviewId);
  const application = await Application.findById(req.params.applicationId);
  if (!application) {
    throw new HttpError(404, "APPLICATION_NOT_FOUND", "Application not found.");
  }

  const interview = application.interviews.id(req.params.interviewId);
  if (!interview) {
    throw new HttpError(404, "INTERVIEW_NOT_FOUND", "Interview not found.");
  }

  interview.deleteOne();
  await application.save();
  res.status(204).end();
}
