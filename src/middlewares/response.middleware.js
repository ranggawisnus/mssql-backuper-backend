// src/middlewares/response.middleware.js
import crypto from "crypto";

export function requestContext(req, res, next) {
  req.requestId = crypto.randomUUID();
  res.locals.startTime = Date.now();
  next();
}

function buildEnvelope({
  success,
  statusCode,
  message,
  data = null,
  meta = null,
  req,
}) {
  return {
    success,
    statusCode,
    message,
    data,
    meta,
    timestamp: new Date().toISOString(),
    requestId: req.requestId,
  };
}

export function responseHelpers(req, res, next) {
  res.ok = (message, data = null, meta = null, statusCode = 200) => {
    return res
      .status(statusCode)
      .json(
        buildEnvelope({ success: true, statusCode, message, data, meta, req })
      );
  };
  res.fail = (statusCode, message, data = null, meta = null) => {
    return res
      .status(statusCode)
      .json(
        buildEnvelope({ success: false, statusCode, message, data, meta, req })
      );
  };
  next();
}
