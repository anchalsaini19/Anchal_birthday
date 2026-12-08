const fs = require('fs');
const path = require('path');

const dir = 'nuxt_chunks';
const files = fs.readdirSync(dir);

for (const f of files) {
  const content = fs.readFileSync(path.join(dir, f), 'utf8');
  // Check for keywords
  const keywords = ['/gift/', 'gift/', 'page/view', 'view/', 'decrypt', 'template', 'firework', 'stars'];
  for (const kw of keywords) {
    if (content.includes(kw)) {
      console.log(`File ${f} contains keyword "${kw}"`);
    }
  }
}
