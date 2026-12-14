const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..');
const files = fs.readdirSync(dir)
  .filter(f => f.startsWith('seed-batch-') && f.endsWith('.js'))
  .sort();

console.log('Found', files.length, 'seed-batch files');

for (const f of files) {
  try {
    console.log('Running', f, '...');
    const output = execSync('node ' + f, { cwd: dir, encoding: 'utf8', timeout: 60000 });
    console.log(output.trim());
  } catch (e) {
    console.error('FAILED', f, ':', e.message);
    if (e.stdout) console.error(e.stdout);
    if (e.stderr) console.error(e.stderr);
  }
}

console.log('All seed-batch scripts completed');
