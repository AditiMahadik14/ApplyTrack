import { HttpError } from "../errors/HttpError.js";

export function notFoundHandler(req, _res, next) {
  next(new HttpError(404, "NOT_FOUND", `Route not found: ${req.method} ${req.path}`));
}

export function errorHandler(error, _req, res, next) {
  if (res.headersSent) {
    next(error);
    return;
  }

  let status = error.status ?? 500;
  let code = error.code ?? "INTERNAL_SERVER_ERROR";
  let message = status >= 500 ? "An unexpected server error occurred." : error.message;
  let details = error.details;

  if (error.name === "ValidationError") {
    status = 400;
    code = "VALIDATION_ERROR";
    message = "Application data failed validation.";
    details = Object.values(error.errors).map((item) => ({
      path: item.path,
      message: item.message
    }));
  } else if (error.name === "CastError") {
    status = 400;
    code = "INVALID_ID";
    message = "A supplied identifier is invalid.";
  } else if (error.code === 11000) {
    status = 409;
    code = "DUPLICATE_RESOURCE";
    message = "A record with the supplied unique value already exists.";
  } else if (error.type === "entity.parse.failed") {
    status = 400;
    code = "INVALID_JSON";
    message = "Request body must contain valid JSON.";
  } else if (error.type === "entity.too.large") {
    status = 413;
    code = "PAYLOAD_TOO_LARGE";
    message = "Request body exceeds the allowed size.";
  }

  if (status >= 500) {
    console.error(error);
  }

  res.status(status).json({
    error: {
      code,
      message,
      ...(details ? { details } : {})
    }
  });
}
