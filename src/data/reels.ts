export const INSTAGRAM_PROFILE_URL =
  "https://www.instagram.com/know_bhavan.21?utm_source=ig_web_button_share_sheet&lqvp=ZDNlZDc0MzIxNw==";

export interface EditingReel {
  id: string;
  index: string;
  title: string;
  category: string;
  duration: string;
  fps: string;
  accent: string;
  softBg: string;
  posterUrl: string;
  hook: string;
  pacing: string;
  colorPass: string;
  tools: string[];
  /** Optional direct MP4 clip URL (e.g. "/media/reels/love-me.mp4") for live video playback. */
  videoUrl?: string;
  instagramUrl: string;
}

export const EDITING_REELS: readonly EditingReel[] = [
  {
    id: "reel-love-me",
    index: "01",
    title: "Love Me???",
    category: "Mood Edit",
    duration: "00:24",
    fps: "60 FPS",
    accent: "#ff2e55",
    softBg: "rgba(255, 46, 85, 0.28)",
    posterUrl: "/media/reels/reel-love-me.jpg",
    hook: "Golden-hour roadside turn synced straight into the lyric drop.",
    pacing: "Smooth velocity curves and clean match-motion beat cuts.",
    colorPass: "Warm skin tones balanced against soft dusk highlights.",
    tools: ["CapCut", "DaVinci Resolve"],
    instagramUrl: INSTAGRAM_PROFILE_URL,
  },
  {
    id: "reel-choose-song",
    index: "02",
    title: "Choose a Song",
    category: "Creator Hook",
    duration: "00:28",
    fps: "60 FPS",
    accent: "#ffad75",
    softBg: "rgba(255, 173, 117, 0.26)",
    posterUrl: "/media/reels/reel-choose-song.jpg",
    hook: "Paper-cut lyric titles dropping directly over the opening frame.",
    pacing: "Playful beat pauses leading cleanly into the outfit reveal.",
    colorPass: "Crisp daylight greens lifted with subtle dusty-rose warmth.",
    tools: ["CapCut", "DaVinci Resolve"],
    instagramUrl: INSTAGRAM_PROFILE_URL,
  },
  {
    id: "reel-edhaachum",
    index: "03",
    title: "Edhaachum",
    category: "Composite Edit",
    duration: "00:31",
    fps: "60 FPS",
    accent: "#f472b6",
    softBg: "rgba(244, 114, 182, 0.28)",
    posterUrl: "/media/reels/reel-edhaachum.jpg",
    hook: "Glowing cutout silhouette dropped into a cherry-blossom night sky.",
    pacing: "Layered drifting petals, crescent glow, and lyric timing.",
    colorPass: "High-contrast twilight blacks punched with neon blossom pink.",
    tools: ["CapCut", "DaVinci Resolve"],
    instagramUrl: INSTAGRAM_PROFILE_URL,
  },
  {
    id: "reel-game-over",
    index: "04",
    title: "Game Over",
    category: "B&W Story",
    duration: "00:22",
    fps: "24 FPS",
    accent: "#cbd5e1",
    softBg: "rgba(203, 213, 225, 0.22)",
    posterUrl: "/media/reels/reel-game-over.jpg",
    hook: "Bold monochrome title card slicing behind a slow walk-away shot.",
    pacing: "Restrained 24fps film cadence letting the mood breathe.",
    colorPass: "Rich silver monochrome grade with gentle organic grain.",
    tools: ["DaVinci Resolve", "CapCut"],
    instagramUrl: INSTAGRAM_PROFILE_URL,
  },
  {
    id: "reel-pannalama",
    index: "05",
    title: "Pannalama Tribe",
    category: "Identity Intro",
    duration: "00:26",
    fps: "60 FPS",
    accent: "#fb7185",
    softBg: "rgba(251, 113, 133, 0.28)",
    posterUrl: "/media/reels/reel-pannalama.jpg",
    hook: "Creator debut poster pairing bright pink energy with crisp cutout glow.",
    pacing: "Punchy intro cuts built to introduce the channel personality.",
    colorPass: "Vibrant crimson-coral backdrop with clean subject separation.",
    tools: ["CapCut", "DaVinci Resolve"],
    instagramUrl: INSTAGRAM_PROFILE_URL,
  },
  {
    id: "reel-homies",
    index: "06",
    title: "Birthday Series",
    category: "Sunlight Reel",
    duration: "00:29",
    fps: "60 FPS",
    accent: "#59c2ff",
    softBg: "rgba(89, 194, 255, 0.24)",
    posterUrl: "/media/reels/reel-homies.jpg",
    hook: "Hard-shadow golden-hour framing with a confident standing hold.",
    pacing: "Clean rhythmic cuts tuned tightly to the soundtrack groove.",
    colorPass: "Warm sunlit highlights balanced in DaVinci Resolve.",
    tools: ["DaVinci Resolve", "CapCut"],
    instagramUrl: INSTAGRAM_PROFILE_URL,
  },
] as const;

export interface TearShard {
  x: number;
  y: number;
  rot: number;
  size: number;
  delay: number;
  color: string;
}

export const TEAR_SHARDS: readonly TearShard[] = [
  { x: -18, y: -38, rot: -145, size: 10, delay: 0.0, color: "#f8fafc" },
  { x: 16, y: -34, rot: 120, size: 8, delay: 0.02, color: "#ff2e55" },
  { x: -32, y: -22, rot: -210, size: 7, delay: 0.04, color: "#e2e8f0" },
  { x: 29, y: -18, rot: 190, size: 11, delay: 0.01, color: "#ffffff" },
  { x: -12, y: -8, rot: 95, size: 6, delay: 0.03, color: "#ff9eb0" },
  { x: 14, y: -4, rot: -110, size: 9, delay: 0.02, color: "#f8fafc" },
  { x: -42, y: 4, rot: -260, size: 8, delay: 0.05, color: "#59c2ff" },
  { x: 38, y: 8, rot: 225, size: 10, delay: 0.04, color: "#f8fafc" },
  { x: -24, y: 20, rot: -165, size: 12, delay: 0.01, color: "#ff2e55" },
  { x: 26, y: 24, rot: 150, size: 7, delay: 0.03, color: "#ffd0d8" },
  { x: -14, y: 36, rot: 200, size: 9, delay: 0.04, color: "#ffffff" },
  { x: 19, y: 40, rot: -180, size: 8, delay: 0.02, color: "#e2e8f0" },
  { x: -48, y: -12, rot: -310, size: 6, delay: 0.06, color: "#ffb48a" },
  { x: 46, y: -10, rot: 290, size: 6, delay: 0.05, color: "#ff2e55" },
  { x: -38, y: 34, rot: -195, size: 7, delay: 0.06, color: "#e2e8f0" },
  { x: 34, y: 36, rot: 240, size: 9, delay: 0.05, color: "#59c2ff" },
];
