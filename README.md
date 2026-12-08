# Anchal_birthday

## 🎂 Sweety's 15th Birthday Special Edition
### *Exact 1:1 Complete Clone of https://birthday-four-three.vercel.app/*

---

## 🌟 Overview

This workspace contains the complete, pixel-perfect clone of **[https://birthday-four-three.vercel.app/](https://birthday-four-three.vercel.app/)** with all original assets, animations, interactive sections, audio, and styling preserved.

All external/temporary files from the second site have been completely removed.

---

## 🚀 Key Sections & Features

1. **Section 1: Interactive Birthday Reveal (`birthday.html`)**
   - High-fidelity counter & intro animation
   - Interactive balloon floating & popping effects (`balloons.esm.js`)
   - Original background music track: `/sounds/pipi-song.mp3` with streaming audio player
   - Background aesthetic imagery: `/bg2.jpg`

2. **Section 2: Vogue Editorial Hero Section**
   - Elegant typography with `Bodoni Moda`, `Playfair Display`, and `Montserrat`
   - Headlines: *"Happy Birthday · Sweety"*, *"Special Birthday Edition"*, *"Made for you"*
   - Interactive polaroid tilt & date highlights

3. **Section 3: Velvet Theater Curtains & 20-Page Flipbook Magazine**
   - Grand red velvet theater curtains (`curtain.svg`) with opening physics and countdown
   - Interactive 20-Page Vogue Magazine Flipbook:
     - **Page 1 (Cover):** Editorial magazine cover (`magzine-ref/cover.jpg`)
     - **Page 2:** Table of Contents (Editorial index with 10 chapters)
     - **Page 3:** Who's That Girl? (Spotlight portrait of `ref/girl.jpg` with heartfelt words)
     - **Page 4:** The Instagram Queen (`@sweety_queen` aesthetic feed with post grid, likes, and comments)
     - **Page 5:** Melting Music Player frame (`frames/melting_player_frame.png`)
     - **Page 6:** Things About Sweety (Personality traits & fun facts)
     - **Page 7:** 12 Things I Adore About You (Mesmerizing eyes, smile, jhumkas, giggles...)
     - **Page 8:** 5 Reasons You Own My Heart (Pure heart, radiant smile, safe place...)
     - **Page 9:** My Only Love · 11-Photo Heart Spread (`ref/heart.jpg` mosaic)
     - **Page 10:** Favourite Memory of Us & Love Story
     - **Page 11:** Photo Dump & Polaroids with washi tape
     - **Page 12:** My Message To You (Love letter celebrating her 15th chapter)
     - **Page 13:** Meet My Birthday Princess
     - **Page 14:** Back Cover

4. **Section 4: Polaroid Memory Gallery**
   - Curated photos (`ref/girl1.jpg` through `ref/girl11.jpg`) with authentic captions and tilt angles

5. **Section 5: Cinematic Black Room Section**
   - Dark mode contrast with ambient glow and romantic quotes

6. **Section 6 & 7: Photo Mosaic & Birthday Wishes**
   - Soulful promises and heartfelt birthday wishes for Sweety

7. **Section 8: Finale Birthday Message (`last.html`)**
   - Closing message with golden sparkles, GSAP animations, and celebration wishes

---

## 💻 How to Run

### Option 1: Using Node (Recommended)
Run the following command in terminal/PowerShell:
```bash
npm start
# or
npm run dev
```
The server will start on **`http://localhost:3000`** and automatically open in your default browser.

### Option 2: Direct Browser Opening
You can also open `index.html`, `birthday.html`, or `last.html` directly in any modern web browser.

## Deploy to Vercel

This is a static HTML site; `vercel.json` configures the project root as the output directory and skips a build step. The `/api/time` endpoint is provided by `api/time.js` for compatibility with the local server.

To deploy, import this repository in Vercel and use the repository root as the project root. The Vercel configuration is included, so no framework preset or custom build command is required. You can also deploy from the project directory with:

```bash
npx vercel
```

---

## 📁 Repository Structure

```text
d:\birthday wish\
├── index.html                 # Main Next.js application entrypoint
├── birthday.html              # Interactive intro balloon reveal
├── last.html                  # Finale birthday celebration message
├── server.js                  # High-performance zero-dependency static server
├── package.json               # Project metadata & npm scripts
├── README.md                  # Documentation
├── balloons.esm.js            # Balloon animation engine for birthday.html
├── bg2.jpg                    # Background texture for reveal screen
├── curtain.svg                # Velvet curtain SVG graphic
├── favicon.ico                # Website favicon
├── frames/
│   └── melting_player_frame.png
├── magzine-ref/
│   └── cover.jpg              # Vogue magazine cover
├── ref/                       # Photo collection of Sweety
│   ├── girl.jpg to girl11.jpg
│   └── heart.jpg              # 11-photo heart collage mosaic
├── sounds/
│   └── pipi-song.mp3          # Full high-quality audio track (3.15 MB)
└── _next/                     # Original Next.js static chunks, CSS & woff2 fonts
```
