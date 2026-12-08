const fs = require('fs');
const html = fs.readFileSync('miyo.html', 'utf8');

// Find initMain, initCake, and canvas logic
console.log('Searching in miyo.html:');
const lines = html.split('\n');
lines.forEach((l, i) => {
  if (l.includes('function initMain') || l.includes('function initCake') || l.includes('id="page-cake"') || l.includes('id="page-main"')) {
    console.log(`Line ${i+1}: ${l.trim()}`);
  }
});
