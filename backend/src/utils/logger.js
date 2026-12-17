// logger.js: writes log lines to the console and to logs/app.log
const fs = require("fs");
const path = require("path");

const logFolder = path.join(__dirname, "..", "..", "logs");
const logFile = path.join(logFolder, "app.log");
fs.mkdirSync(logFolder, { recursive: true });

function write(level, message, details) {
  const line = `${new Date().toISOString()} [${level}] ${message}` +
    (details ? ` ${JSON.stringify(details)}` : "");
  console.log(line);
  fs.appendFile(logFile, line + "\n", () => {}); // a failed log write must never crash the app
}

module.exports = {
  info: (message, details) => write("INFO", message, details),
  error: (message, details) => write("ERROR", message, details)
};
