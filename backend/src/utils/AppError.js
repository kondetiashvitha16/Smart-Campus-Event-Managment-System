// AppError.js: an error that already knows its HTTP status and error code.
// Controllers throw it; the error handler turns it into the JSON response.
class AppError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// Short helpers so controllers read clearly: throw notFound("Event E999 not found")
const badRequest = message => new AppError(400, "VALIDATION_ERROR", message);
const notFound = message => new AppError(404, "NOT_FOUND", message);
const conflict = (code, message) => new AppError(409, code, message);

module.exports = { AppError, badRequest, notFound, conflict };
