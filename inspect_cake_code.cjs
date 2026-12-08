const fs = require('fs');
const html = fs.readFileSync('miyo.html', 'utf8');

const lines = html.split('\n');

console.log('--- HTML around Line 1690 - 1760 ---');
console.log(lines.slice(1690, 1760).join('\n'));

console.log('--- JS initMain & initCake (around Line 2450 - 2530) ---');
console.log(lines.slice(2450, 2530).join('\n'));
