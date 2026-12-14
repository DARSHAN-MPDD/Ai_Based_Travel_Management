const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..');
const files = fs.readdirSync(dir)
  .filter(f => f.startsWith('seed-batch-') && f.endsWith('.js'))
  .filter(f => !/^seed-batch-[1-6]\.js$/.test(f))
  .sort();

console.log('Running', files.length, 'update-type seed-batch files');

let success = 0, failed = 0;
for (const f of files) {
  try {
    const output = execSync('node ' + f, { cwd: dir, encoding: 'utf8', timeout: 60000 });
    const lines = output.trim().split('\n');
    const updated = lines.filter(l => l.startsWith('updated')).length;
    const notFound = lines.filter(l => l.startsWith('not found')).length;
    console.log(f, '-> updated:', updated, '| not found:', notFound);
    success++;
  } catch (e) {
    console.error('FAILED', f, ':', e.message);
    failed++;
  }
}

console.log('\nDone: ' + success + ' succeeded, ' + failed + ' failed');
