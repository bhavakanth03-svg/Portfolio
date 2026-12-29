# Bhavakanth as Bhavan — Interactive Animatic Portfolio

Scrolltide-inspired cinematic Next.js 16 portfolio featuring:

- **ASCII Envelope → Ember Vortex → 3D Rose Opening Curtain** with cursor ember repulsion, click heartbeat shockwave, clickable phase scrub bar, and skip button.
- **Raw WebGL2 Domain-Warped Caustic Aurora Shader** (`WebGLAurora.tsx`) that morphs across chapters, cursor movement, and scroll velocity with zero Three.js bloat.
- **Studio Web Audio Foley & Spatial Sound Engine** (`src/lib/sfx.ts`): compressor-protected master bus, stereo panning, live FFT EQ visualizer, 25+ procedural foley cues (zero external MP3s), and an optional chapter-adaptive **Ambient Cinema Drone**.
- **Lenis Smooth Scrolling** synced with **GSAP ScrollTrigger**.
- **Persistent Glass CinemaHUD Dock & `Ctrl+K` Command Palette** (`1–4` chapters, `M` mute, `A` ambient pad, `R` replay intro, `Ctrl+K` palette).
- **3D Holographic Battle Card Hero** with orbital diffraction rings, lens tick ring, mode switching (`Video Editor`, `Content Creator`, `Web Developer Trainee`), and velocity-reactive editorial marquees.
- **Video Editing Reel Deck**: perforated QR stamp tear-apart with scrub-synced paper-rip audio, 3D curved Rotunda carousel, filmstrip thumbnail scrubber, play/pause toggle, and a **Before/After Color Grade Split Slider** inside the Reel Breakdown lightbox.
- **Web Developer Code Lab**: interactive constellation canvas, animated coding mascot, **live command-enabled terminal** (`help`, `about`, `skills`, `reels`, `contact`, `sound`, `ambient`, `matrix`, `sunset`, `aurora`, `party`, `clear`), live WebGL shader mood switcher, scroll-scrubbed manifesto quote, and spotlight-border skill matrix.
- **Contact & Scannable QR Stamps**: fixed aurora orb & sparkle animations, 3D holographic tilt on WhatsApp & Private Instagram QR stamps, copy-to-clipboard toasts, Supabase contact submission (`supabase/schema.sql`), and confetti spark burst on submit.

## Getting Started

```bash
npm install
cp .env.example .env.local   # Add your Supabase credentials for form saving
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `Ctrl+K` / `Cmd+K` | Open Command Palette |
| `1` – `4` | Jump to chapter |
| `M` | Mute / unmute SFX |
| `A` | Toggle ambient cinema drone |
| `R` | Replay ASCII opening sequence |
| `Esc` | Close active modal / palette |
