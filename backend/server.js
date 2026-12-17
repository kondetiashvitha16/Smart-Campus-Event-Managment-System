// server.js: the starting point. Loads settings, connects to MongoDB, then starts Express.
require("dotenv").config();
const app = require("./src/app");
const connectDB = require("./src/config/db");

const PORT = process.env.PORT || 5000;

async function start() {
  await connectDB();
  app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
}

start().catch(error => {
  console.error("Server could not start:", error.message);
  process.exit(1);
});
