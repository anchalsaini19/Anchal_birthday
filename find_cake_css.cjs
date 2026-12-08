const fs = require('fs');
const html = fs.readFileSync('miyo.html', 'utf8');

// Find all CSS rules mentioning page-cake or cake
const lines = html.split('\n');
lines.forEach((l, i) => {
  if (l.includes('#page-cake') || l.includes('#cake-container') || l.includes('.cake-topper') || l.includes('#cake')) {
    console.log(`Line ${i+1}: ${l.trim()}`);
  }
});
