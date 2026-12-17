// IdempotencyKey.js: remembers the first response for each Idempotency-Key (hard rule 2)
const mongoose = require("mongoose");

const idempotencyKeySchema = new mongoose.Schema({
  key: { type: String, required: true },
  method: { type: String, required: true },
  path: { type: String, required: true },
  state: { type: String, enum: ["processing", "done"], default: "processing" },
  statusCode: { type: Number },
  body: { type: mongoose.Schema.Types.Mixed }
}, { collection: "idempotencykeys", timestamps: true });

// The unique index is what makes this safe: two requests with the same key
// cannot both insert, so only the first one runs.
idempotencyKeySchema.index({ key: 1 }, { unique: true });

module.exports = mongoose.model("IdempotencyKey", idempotencyKeySchema);
