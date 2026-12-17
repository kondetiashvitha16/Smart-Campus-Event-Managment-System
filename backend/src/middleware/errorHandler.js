// errorHandler.js: central error handling (hard rule 5).
// Every error in the app ends here and leaves as { success: false, error: { code, message } }.
const mongoose = require("mongoose");
const logger = require("../utils/logger");

function toErrorResponse(error) {
  if (error.status && error.code) {
    return { status: error.status, code: error.code, message: error.message }; // our AppError
  }
  if (error instanceof mongoose.Error.ValidationError) {
    const first = Object.values(error.errors)[0];
    return { status: 400, code: "VALIDATION_ERROR", message: first.message };
  }
  if (error instanceof mongoose.Error.CastError) {
    return { status: 404, code: "NOT_FOUND", message: `No record with id ${error.value}` };
  }
  if (error.code === 11000) {
    return { status: 409, code: "DUPLICATE", message: "This record already exists" };
  }
  if (error.type === "entity.parse.failed") {
    return { status: 400, code: "VALIDATION_ERROR", message: "Request body is not valid JSON" };
  }
  return { status: 500, code: "SERVER_ERROR", message: "Something went wrong on the server" };
}

// Express knows this is the error handler because it has 4 parameters
// eslint-disable-next-line no-unused-vars
function errorHandler(error, req, res, next) {
  const { status, code, message } = toErrorResponse(error);

  logger.error(`${req.method} ${req.originalUrl} -> ${status} ${code}: ${message}`,
    status === 500 ? { stack: error.stack } : undefined);

  res.status(status).json({ success: false, error: { code, message } });
}

module.exports = errorHandler;
