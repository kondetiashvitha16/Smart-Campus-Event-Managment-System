// respond.js: every successful reply has the same shape { success: true, data }
function sendSuccess(res, status, data) {
  return res.status(status).json({ success: true, data });
}

module.exports = { sendSuccess };
