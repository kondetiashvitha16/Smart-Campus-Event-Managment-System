// db.js: connects Mongoose to MongoDB using MONGO_URI from .env
const mongoose = require("mongoose");
const logger = require("../utils/logger");

async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is missing. Copy .env.example to .env");

  await mongoose.connect(uri);
  logger.info(`MongoDB connected: ${mongoose.connection.name}`);
}

module.exports = connectDB;
