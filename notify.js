const { execSync } = require('child_process');
const fs = require('fs');

let oldData = {};
try {
  oldData = JSON.parse(execSync(`git show ${process.env.BEFORE}:executors.json`).toString());
} catch (e) {}

const newData = JSON.parse(fs.readFileSync('executors.json', 'utf8'));

const updated = Object.entries(newData)
  .filter(([id, v]) => oldData[id] && oldData[id].pc === true && v.pc === false)
  .map(([id, v]) => v.name || id);

if (updated.length) {
  fetch(process.env.WEBHOOK, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content: `🔔 **Executor đã update:** ${updated.join(', ')}\nTải bản mới: https://www.phuc03.xyz/`
    })
  }).then(r => console.log('Discord:', r.status));
}
