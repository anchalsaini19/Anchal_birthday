const https = require('https');
const fs = require('fs');

function download(path, filename) {
  return new Promise((resolve, reject) => {
    https.get('https://miyogift.com' + path, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        fs.writeFileSync(filename, data);
        console.log(`Downloaded ${filename}, status: ${res.statusCode}, size: ${data.length}`);
        resolve();
      });
    }).on('error', reject);
  });
}

async function run() {
  await download('/js/page/chunk-31317b2f1b38.js', 'chunk-31317.js');
  await download('/js/page/chunk-d5a8445e.js', 'chunk-d5a8.js');
}

run();
