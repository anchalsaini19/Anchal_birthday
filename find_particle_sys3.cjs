const fs = require('fs');
const html = fs.readFileSync('miyo.html', 'utf8');

const idx = html.indexOf('function createParticleSystem');
console.log(html.slice(idx + 6000, idx + 10000));
