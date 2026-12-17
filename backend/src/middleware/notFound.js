// notFound.js: any /api URL that no route matched
const { notFound } = require("../utils/AppError");

function notFoundRoute(req, res, next) {
  next(notFound(`Route ${req.method} ${req.originalUrl} does not exist`));
}

module.exports = notFoundRoute;
