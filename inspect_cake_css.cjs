const fs = require('fs');
const html = fs.readFileSync('miyo.html', 'utf8');

const lines = html.split('\n');
console.log(lines.slice(810, 940).join('\n'));
