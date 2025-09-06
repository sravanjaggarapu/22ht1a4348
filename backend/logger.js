// This is a placeholder for your custom logger middleware.
// Replace this with your actual implementation if needed.
// This logger logs each request to a file or in-memory array (not console.log).
const fs = require('fs');
const path = require('path');
const logFile = path.join(__dirname, 'access.log');

function logger(req, res, next) {
  const { method, url } = req;
  const logEntry = `${new Date().toISOString()} ${method} ${url}\n`;
  fs.appendFile(logFile, logEntry, err => {});
  next();
}

module.exports = logger;
