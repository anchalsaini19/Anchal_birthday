const fs = require('fs');
const html = fs.readFileSync('miyo.html', 'utf8');

const idx = html.indexOf('function createParticleSystem');
console.log('createParticleSystem index:', idx);
if (idx !== -1) {
  console.log(html.slice(idx, idx + 2500));
}
