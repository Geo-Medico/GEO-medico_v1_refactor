#!/usr/bin/env node
// Kills any process listening on PORT before nodemon starts.
const { execSync } = require('child_process');
const PORT = process.env.PORT || 3003;

try {
  const netstat = execSync('netstat -ano', { timeout: 4000 }).toString();
  const regex = new RegExp(`TCP\\s+[^\\s]+:${PORT}\\s+[^\\s]+\\s+LISTENING\\s+(\\d+)`, 'gi');
  let match;
  const pids = new Set();
  while ((match = regex.exec(netstat)) !== null) {
    if (match[1] !== '0') pids.add(match[1]);
  }
  for (const pid of pids) {
    try {
      execSync(`taskkill /F /PID ${pid}`, { timeout: 3000 });
      console.log(`Cleared PID ${pid} from port ${PORT}`);
    } catch (e) {
      console.warn(`Could not kill PID ${pid}: ${e.message.trim()}`);
    }
  }
} catch (_) {
  // port is free or netstat unavailable
}
