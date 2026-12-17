// errorHandler.js: every error leaves as { success: false, error: { code, message } }
// eslint-disable-next-line no-unused-vars
function errorHandler(error, req, res, next) {
  const status = error.status || 500;
  const code = error.code && error.status ? error.code : "SERVER_ERROR";
  const message = error.status ? error.message : "Something went wrong on the server";
  if (status === 500) console.error(error);
  res.status(status).json({ success: false, error: { code, message } });
}

module.exports = errorHandler;
