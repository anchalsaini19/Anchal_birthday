const https = require('https');
const fs = require('fs');

const pageId = 'b7043843856d4d6aaa88566f08a0379e';
const url = `https://api.miyogift.com/page/view/${pageId}?skipPassword=true&skipTrack=true&viewType=direct`;

https.get(url, {
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Origin': 'https://miyogift.com',
    'Referer': `https://miyogift.com/gift/${pageId}`
  }
}, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('Status:', res.statusCode);
    console.log('Response length:', data.length);
    fs.writeFileSync('example_page_res.json', data);
    console.log('Response preview:', data.slice(0, 500));
  });
});
