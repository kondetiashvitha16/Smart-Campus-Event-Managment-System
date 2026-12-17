// server.js: the starting point. Loads settings, connects to MongoDB, then starts Express.
require("dotenv").config();
const app = require("./src/app");
const connectDB = require("./src/config/db");
const logger = require("./src/utils/logger");

const PORT = process.env.PORT || 5000;

async function start() {
  await connectDB();
  app.listen(PORT, () => logger.info(`Server running at http://localhost:${PORT}`));
}

start().catch(error => {
  logger.error("Server could not start", { message: error.message });
  process.exit(1);
});
