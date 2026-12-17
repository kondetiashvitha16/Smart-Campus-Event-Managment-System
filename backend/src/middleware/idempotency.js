// idempotency.js: safe retries for POST requests (hard rule 2).
// If a client sends the same Idempotency-Key twice, the second request gets
// the first response back and nothing new is created.
const IdempotencyKey = require("../models/IdempotencyKey");
const { conflict } = require("../utils/AppError");

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

async function idempotency(req, res, next) {
  const key = req.get("Idempotency-Key");
  if (req.method !== "POST" || !key) return next(); // the header is optional

  try {
    // Try to claim the key. The unique index lets only ONE request succeed.
    await IdempotencyKey.create({ key, method: req.method, path: req.originalUrl });
  } catch (error) {
    if (error.code !== 11000) throw error;
    return replayFirstResponse(key, req, res);
  }

  // We own the key: when our response is sent, save it for any repeat.
  const originalJson = res.json.bind(res);
  res.json = body => {
    IdempotencyKey.updateOne({ key }, { state: "done", statusCode: res.statusCode, body }).catch(() => {});
    return originalJson(body);
  };
  next();
}

// The key was used before: wait for the first request to finish, then send its response
async function replayFirstResponse(key, req, res) {
  for (let attempt = 0; attempt < 50; attempt++) {
    const saved = await IdempotencyKey.findOne({ key });
    if (saved.path !== req.originalUrl) {
      throw conflict("DUPLICATE", "This Idempotency-Key was already used for a different request");
    }
    if (saved.state === "done") {
      res.set("Idempotent-Replayed", "true");
      return res.status(saved.statusCode).json(saved.body);
    }
    await wait(100); // the first request is still running
  }
  throw conflict("DUPLICATE", "A request with this Idempotency-Key is still being processed");
}

module.exports = idempotency;
