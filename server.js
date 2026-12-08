import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { exec } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 3000;

const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.js': 'application/javascript; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm'
};

const server = http.createServer((req, res) => {
  // 0. Handle /api/time route cleanly for countdown timer synchronization
  if (req.url.split('?')[0] === '/api/time') {
    const payload = JSON.stringify({ now: Date.now() });
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=UTF-8',
      'Cache-Control': 'no-store'
    });
    res.end(payload);
    return;
  }

  // 1. Handle Next.js Image Optimization route: /_next/image?url=...
  if (req.url.startsWith('/_next/image')) {
    try {
      const u = new URL(req.url, `http://${req.headers.host || 'localhost:3000'}`);
      const imageUrl = u.searchParams.get('url');
      if (imageUrl) {
        let cleanUrl = decodeURIComponent(imageUrl).split('?')[0];
        let safeTarget = path.normalize(cleanUrl).replace(/^(\.\.[\/\\])+/, '');
        if (safeTarget.startsWith('/') || safeTarget.startsWith('\\')) {
          safeTarget = safeTarget.slice(1);
        }
        let targetFullPath = path.join(__dirname, safeTarget);
        if (fs.existsSync(targetFullPath) && fs.statSync(targetFullPath).isFile()) {
          const ext = path.extname(targetFullPath).toLowerCase();
          const contentType = MIME_TYPES[ext] || 'image/jpeg';
          const stat = fs.statSync(targetFullPath);
          res.writeHead(200, {
            'Content-Length': stat.size,
            'Content-Type': contentType,
            'Cache-Control': 'public, max-age=31536000, immutable'
          });
          fs.createReadStream(targetFullPath).pipe(res);
          return;
        }
      }
    } catch (err) {
      console.error('Error handling _next/image request:', err);
    }
  }

  // Normalize URL
  let parsedUrl = req.url.split('?')[0];
  let safePath = path.normalize(decodeURIComponent(parsedUrl)).replace(/^(\.\.[\/\\])+/, '');
  
  if (safePath === '/' || safePath === '\\') {
    safePath = '/index.html';
  }

  let fullPath = path.join(__dirname, safePath);

  // If path is a directory, look for index.html
  if (fs.existsSync(fullPath) && fs.statSync(fullPath).isDirectory()) {
    fullPath = path.join(fullPath, 'index.html');
  }

  if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=UTF-8' });
    res.end('404 Not Found: ' + safePath);
    return;
  }

  const stat = fs.statSync(fullPath);
  const ext = path.extname(fullPath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  // Support HTTP range requests for audio and video files (pipi-song.mp3, couple-video.mp4)
  const range = req.headers.range;
  if (range && (contentType.startsWith('audio/') || contentType.startsWith('video/'))) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parts[0] ? parseInt(parts[0], 10) : 0;
    const end = parts[1] ? Math.min(parseInt(parts[1], 10), stat.size - 1) : stat.size - 1;
    if (isNaN(start) || isNaN(end) || start > end || start >= stat.size) {
      res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
      res.end();
      return;
    }
    const chunkSize = end - start + 1;
    const fileStream = fs.createReadStream(fullPath, { start, end });

    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': contentType
    });
    fileStream.pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': stat.size,
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-cache'
    });
    fs.createReadStream(fullPath).pipe(res);
  }
});

server.listen(PORT, () => {
  const url = `http://localhost:${PORT}`;
  console.log(`\n=================================================`);
  console.log(`  🎂 Happy Birthday Anchal Website is LIVE!`);
  console.log(`  URL: ${url}`);
  console.log(`=================================================\n`);

  // Auto-open in default browser on Windows
  if (process.platform === 'win32') {
    exec(`start ${url}`);
  }
});
