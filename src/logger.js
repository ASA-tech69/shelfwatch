// Writes one JSON object per line, to the screen and (if set) to a file
const fs = require('fs');
const owner = `${process.env.STUDENT_NAME || 'Abdulkarim Alsadek'} (${process.env.STUDENT_ID || '20232022005'})`;

function log(level, message, extra = {}) {
  const line = JSON.stringify({ time: new Date().toISOString(), level, message, student: owner, ...extra });
  console.log(line);
  if (process.env.LOG_FILE) fs.appendFileSync(process.env.LOG_FILE, line + '\n');
}
log.owner = owner;
module.exports = { log };
