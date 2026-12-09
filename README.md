# Anchal's Birthday Wish

A multi-section interactive birthday celebration website built for **Anchal** — combining a velvet theatre curtain reveal, editorial hero section, interactive magazine flipbook with cinema video, polaroid collage, scratch-to-reveal portrait, living animated ASCII art, crystal hearts, and a starry fireworks finale.

## Experiences & Pages

- **`index.html`** — Main prebuilt Next.js static experience:
  - Velvet theatre curtain & countdown gate (`19 Jan`)
  - **Section 1 (`birthday.html`)**: Balloon pop reveal & background audio player (`/sounds/pipi-song.mp3`)
  - **Section 2**: Editorial hero section with drifting memory ribbon (`/photos/`)
  - **Section 3**: Interactive magazine flipbook (`/ref/album_*.jpg`, `/frames/melting_player_frame.png`) & 16:9 cinema couple video (`/videos/couple-video.mp4`)
  - **Section 4–5**: Interactive draggable polaroid collage (`/ref/girl*.jpg`) & heart spread
  - **Section 6**: Scratch-to-reveal portrait (`/ref/girl_reveal.jpg`)
  - **Section 7 (`ascii-portrait.html`)**: Living animated ASCII portrait (`/assets/anchal-ascii-portrait.png`, `/assets/animated-ascii.js`)
  - **Section 8 (`last.html` → `miyo.html`)**: Birthday finale letter, secret gift unlock, and starry fireworks celebration (`/sounds/secret-gift-song.mp3`)

## Local Development

Zero runtime npm dependencies are required. Run the local Node static server (`server.js`) with:

```bash
npm start
# or
npm run dev
```

The site will be served at **`http://localhost:3000`**.

## Deploying to Vercel (Static Hosting)

This repository is pre-configured for zero-build static deployment via `vercel.json`:

- `"framework": null`
- `"buildCommand": null`
- `"outputDirectory": "."`
- Extensionless HTML rewrites (`/birthday`, `/ascii-portrait`, `/last`, `/miyo`)
- Explicit `Content-Type`, `Accept-Ranges: bytes` (for `.mp4`/`.mp3` range streaming), and `Cache-Control` headers (including `/css2` as `text/css; charset=UTF-8` and immutable caching for `/_next/static/*`)

Deploy with the Vercel CLI (`vercel --prod`) or connect the GitHub repository directly in the Vercel dashboard (no build step or environment variables required).

## Project Structure

```text
.
├── index.html               # Main multi-section birthday experience
├── birthday.html            # Section 1 balloon reveal & music player
├── ascii-portrait.html      # Section 7 living animated ASCII portrait
├── last.html                # Section 8 finale message & secret gift gate
├── miyo.html                # Starry fireworks & music finale
├── vercel.json              # Vercel static routing, MIME & cache headers
├── package.json             # Local dev scripts (`node server.js`)
├── server.js                # Local Node dev server (excluded from Vercel deploy)
├── _next/                   # Prebuilt Next.js static JS chunks, CSS & woff2 fonts
├── assets/                  # ASCII script & starry backdrop assets
├── frames/                  # Melting music player frame overlay
├── photos/                  # Hero ribbon photo set
├── ref/                     # Editorial, polaroid, album & reveal imagery
├── sounds/                  # Background & secret gift audio tracks (`pipi-song.mp3`, `secret-gift-song.mp3`)
└── videos/                  # Couple video (`couple-video.mp4`)
```
