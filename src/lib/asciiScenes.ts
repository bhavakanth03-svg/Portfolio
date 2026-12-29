// Procedural ASCII animatic geometry generators for the Canvas Envelope ("KNOW ME") -> Vortex -> Rose sequence.

export const GRID_COLS = 86;
export const GRID_ROWS = 44;

export interface AsciiCellTarget {
  col: number;
  row: number;
  char: string;
  r: number;
  g: number;
  b: number;
  alpha: number;
  group: "border" | "flap" | "body" | "seal" | "text" | "petal" | "stem" | "leaf";
}

// Crisp 5x5 uppercase bitmap glyphs for "KNOW ME"
const BLOCK_FONT: Record<string, string[]> = {
  K: ["#...#", "#..#.", "###..", "#..#.", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", ".###."],
  W: ["#...#", "#...#", "#.#.#", "##.##", "#...#"],
  M: ["#...#", "##.##", "#.#.#", "#...#", "#...#"],
  E: ["#####", "#....", "####.", "#....", "#####"],
  " ": ["...", "...", "...", "...", "..."],
};

// Unmistakable symmetric 11x6 heart bitmap centered on the envelope V-flap apex
// '.' = soft glowing rim, 'R' = rich crimson #ff2e55, 'H' = bright blush lobe highlight
const HEART_BITMAP = [
  " .RR. .RR. ",
  "RRHRRRRRHRR",
  "RRRRRRRRRRR",
  " .RRRRRRR. ",
  "   .RRR.   ",
  "     R     ",
];

const DENSITY_RAMP = " .,:;-=+*#%@";

function pickChar(brightness: number): string {
  const clamped = Math.max(0, Math.min(1, brightness));
  const idx = Math.floor(clamped * (DENSITY_RAMP.length - 1));
  return DENSITY_RAMP[idx];
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

function deterministicHash(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Generates the dense ASCII-shaded "KNOW ME" Envelope with:
 * - sharp V-flap crease & ribbed horizontal dusk-rose weave
 * - unmistakable glowing red ASCII heart seal centered at the flap apex
 * - crisp high-contrast "KNOW ME" block lettering with clean cutout halo
 */
export function buildEnvelopeTargets(
  cols = GRID_COLS,
  rows = GRID_ROWS
): AsciiCellTarget[] {
  const cells: AsciiCellTarget[] = [];
  const left = 10;
  const right = cols - 11;
  const top = 8;
  const bottom = rows - 8;
  const width = right - left;
  const height = bottom - top;
  const cx = Math.round((left + right) / 2);
  const sealCenterY = Math.round(top + height * 0.42);

  // Build heart lookup map centered at (cx, sealCenterY)
  const heartW = HEART_BITMAP[0].length;
  const heartH = HEART_BITMAP.length;
  const heartStartX = Math.round(cx - heartW / 2);
  const heartStartY = Math.round(sealCenterY - heartH / 2);
  const heartMap = new Map<string, string>();
  const heartHalo = new Set<string>();

  for (let hy = 0; hy < heartH; hy++) {
    for (let hx = 0; hx < heartW; hx++) {
      const ch = HEART_BITMAP[hy][hx];
      if (ch !== " ") {
        const gx = heartStartX + hx;
        const gy = heartStartY + hy;
        heartMap.set(`${gx},${gy}`, ch);
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            heartHalo.add(`${gx + dx},${gy + dy}`);
          }
        }
      }
    }
  }

  // Rasterize "KNOW ME" bitmap lettering centered in the lower envelope face
  const phrase = "KNOW ME";
  const textCoords = new Set<string>();
  const glyphEntries = phrase.split("").map((ch) => ({
    char: ch,
    lines: BLOCK_FONT[ch] ?? BLOCK_FONT[" "],
  }));
  const gap = 1;
  const totalTextWidth =
    glyphEntries.reduce((acc, g) => acc + g.lines[0].length, 0) +
    (glyphEntries.length - 1) * gap;
  const textStartX = Math.round(cx - totalTextWidth / 2);
  const textStartY = Math.round(top + height * 0.65);

  let cursorX = textStartX;
  for (const g of glyphEntries) {
    for (let gy = 0; gy < g.lines.length; gy++) {
      for (let gx = 0; gx < g.lines[gy].length; gx++) {
        if (g.lines[gy][gx] === "#") {
          textCoords.add(`${cursorX + gx},${textStartY + gy}`);
        }
      }
    }
    cursorX += g.lines[0].length + gap;
  }

  for (let row = top; row <= bottom; row++) {
    for (let col = left; col <= right; col++) {
      const key = `${col},${row}`;
      const isTopEdge = row === top;
      const isBottomEdge = row === bottom;
      const isLeftEdge = col === left;
      const isRightEdge = col === right;

      const nx = Math.abs(col - cx) / (width / 2);
      const flapLineY = sealCenterY - nx * (sealCenterY - top);
      const distFlap = Math.abs(row - flapLineY);
      const lowerLineY = sealCenterY + nx * (bottom - sealCenterY);
      const distLower = Math.abs(row - lowerLineY);

      // 1. Crisp outer frame border
      if (isTopEdge || isBottomEdge || isLeftEdge || isRightEdge) {
        const corner = (isTopEdge || isBottomEdge) && (isLeftEdge || isRightEdge);
        cells.push({
          col,
          row,
          char: corner ? "+" : isTopEdge || isBottomEdge ? "=" : "|",
          r: 238,
          g: 232,
          b: 244,
          alpha: 0.94,
          group: "border",
        });
        continue;
      }

      // 2. Iconic glowing crimson ASCII Heart seal at center apex
      const heartCell = heartMap.get(key);
      if (heartCell) {
        if (heartCell === "H") {
          cells.push({
            col,
            row,
            char: "@",
            r: 255,
            g: 174,
            b: 194,
            alpha: 1,
            group: "seal",
          });
        } else if (heartCell === "R") {
          cells.push({
            col,
            row,
            char: "#",
            r: 255,
            g: 46,
            b: 85,
            alpha: 1,
            group: "seal",
          });
        } else {
          cells.push({
            col,
            row,
            char: "*",
            r: 255,
            g: 78,
            b: 112,
            alpha: 0.9,
            group: "seal",
          });
        }
        continue;
      }

      // Clean dark cutout halo directly around the heart so both lobes & point read razor-sharp
      if (heartHalo.has(key)) {
        continue;
      }

      // 3. Bold "KNOW ME" ASCII block text
      if (textCoords.has(key)) {
        cells.push({
          col,
          row,
          char: "#",
          r: 255,
          g: 246,
          b: 250,
          alpha: 1,
          group: "text",
        });
        continue;
      }

      // 4. Clean negative-space buffer immediately around "KNOW ME" lettering
      const inTextZone =
        row >= textStartY - 1 &&
        row <= textStartY + 5 &&
        col >= textStartX - 2 &&
        col <= textStartX + totalTextWidth + 1;

      const isNearText =
        textCoords.has(`${col - 1},${row}`) ||
        textCoords.has(`${col + 1},${row}`) ||
        textCoords.has(`${col},${row - 1}`) ||
        textCoords.has(`${col},${row + 1}`);

      if (isNearText) {
        continue;
      }

      // 5. Crisp diagonal V-flap crease descending to the heart
      if (distFlap < 0.62 && row <= sealCenterY + 0.5) {
        const ch = col < cx ? "\\" : col > cx ? "/" : "v";
        cells.push({
          col,
          row,
          char: ch,
          r: 248,
          g: 236,
          b: 246,
          alpha: 0.92,
          group: "flap",
        });
        continue;
      }

      // 6. Subtle lower diagonal fold seams (pause cleanly outside the text zone)
      if (!inTextZone && distLower < 0.55 && row > sealCenterY) {
        cells.push({
          col,
          row,
          char: col < cx ? "/" : "\\",
          r: 196,
          g: 138,
          b: 160,
          alpha: 0.52,
          group: "body",
        });
        continue;
      }

      // 7. Top triangular flap ribbed shading (silver -> dusk rose)
      if (row < flapLineY) {
        const t = (row - top) / Math.max(1, sealCenterY - top);
        const stripe = row % 2 === 0 ? 1 : 0.68;
        const [r, g, b] = mixRgb([214, 218, 236], [220, 118, 146], t);
        cells.push({
          col,
          row,
          char: row % 2 === 0 ? "=" : "-",
          r: Math.round(r * stripe),
          g: Math.round(g * stripe),
          b: Math.round(b * stripe),
          alpha: 0.44 + t * 0.24,
          group: "flap",
        });
        continue;
      }

      // 8. Lower envelope body horizontal weave
      const vertT = (row - top) / height;
      const noise = deterministicHash(col, row) * 0.14;
      const weave = inTextZone ? 0.26 : row % 2 === 0 ? 0.62 : 0.36;
      const [r, g, b] = mixRgb([186, 114, 142], [238, 150, 168], vertT * 0.8 + noise);
      cells.push({
        col,
        row,
        char: inTextZone ? "." : row % 2 === 0 ? "=" : "-",
        r: Math.round(r * weave),
        g: Math.round(g * weave),
        b: Math.round(b * weave),
        alpha: inTextZone ? 0.2 : 0.38 + vertT * 0.16,
        group: "body",
      });
    }
  }

  return cells;
}

/**
 * Generates a full-body mathematically shaded 3D ASCII Rose:
 * velvet crimson-coral layered petals on top, icy silver-blue curved stem, sepals & serrated leaves below.
 */
export function buildRoseTargets(
  cols = GRID_COLS,
  rows = GRID_ROWS
): AsciiCellTarget[] {
  const cells: AsciiCellTarget[] = [];
  const cx = cols / 2;
  const bloomY = rows * 0.34;

  const lx = -0.35;
  const ly = -0.45;
  const lz = 0.82;

  for (let row = 1; row < rows - 1; row++) {
    for (let col = 2; col < cols - 2; col++) {
      const x = (col - cx) / 1.85;
      const y = row - bloomY;

      const ry = y / 1.02;
      const dist = Math.hypot(x, ry);
      const angle = Math.atan2(ry, x);

      const petalWave =
        1 +
        0.11 * Math.cos(angle * 5 - 0.5) +
        0.07 * Math.sin(angle * 3 + 0.9) -
        (ry > 0 ? 0.08 * (ry / 8) : 0);
      const bloomRadius = 8.4 * petalWave;

      if (dist <= bloomRadius && ry < 7.8) {
        const nz = Math.sqrt(Math.max(0.02, 1 - (dist / bloomRadius) ** 2));
        const nx = (x / bloomRadius) * 0.9;
        const ny = (ry / bloomRadius) * 0.9;

        const spiral = Math.sin(dist * 1.45 + Math.cos(angle * 2.5) * 1.35 + angle * 1.8);
        const ridge = Math.pow((spiral + 1) * 0.5, 1.35);

        const dot = Math.max(0, nx * lx + ny * ly + nz * lz);
        const brightness = Math.min(1, 0.22 + dot * 0.45 + ridge * 0.42);

        let rgb: [number, number, number];
        if (brightness < 0.48) {
          rgb = mixRgb([126, 22, 48], [225, 42, 78], brightness / 0.48);
        } else if (brightness < 0.78) {
          rgb = mixRgb([225, 42, 78], [255, 98, 122], (brightness - 0.48) / 0.3);
        } else {
          rgb = mixRgb([255, 98, 122], [255, 198, 208], (brightness - 0.78) / 0.22);
        }

        const isRim = dist > bloomRadius - 0.85;
        cells.push({
          col,
          row,
          char: pickChar(isRim ? Math.max(0.62, brightness) : brightness),
          r: rgb[0],
          g: rgb[1],
          b: rgb[2],
          alpha: 0.78 + brightness * 0.22,
          group: "petal",
        });
        continue;
      }

      const sepalY = row - (bloomY + 7.2);
      if (sepalY >= -0.6 && sepalY <= 2.6) {
        const leftSepalX = -2.2 - sepalY * 1.15;
        const rightSepalX = 2.2 + sepalY * 1.15;
        const nearLeft = Math.abs(x - leftSepalX) < 1.25 - sepalY * 0.25;
        const nearRight = Math.abs(x - rightSepalX) < 1.25 - sepalY * 0.25;
        const nearCenter = Math.abs(x) < 2.6 - sepalY * 0.55 && sepalY < 2.4;
        if (nearLeft || nearRight || nearCenter) {
          const b = 0.65 + (nearCenter ? 0.25 : 0.05);
          cells.push({
            col,
            row,
            char: nearLeft ? "\\" : nearRight ? "/" : "v",
            r: Math.round(175 + b * 60),
            g: Math.round(196 + b * 48),
            b: Math.round(220 + b * 32),
            alpha: 0.88,
            group: "leaf",
          });
          continue;
        }
      }

      const stemStart = bloomY + 7.6;
      const stemEnd = rows - 2.5;
      if (row >= stemStart && row <= stemEnd) {
        const t = (row - stemStart) / Math.max(1, stemEnd - stemStart);
        const stemCenterX = Math.sin(t * Math.PI * 1.15) * 1.5 - t * 0.4;
        const dx = x - stemCenterX;
        if (Math.abs(dx) < 0.72) {
          const shine = 1 - Math.abs(dx) / 0.72;
          cells.push({
            col,
            row,
            char: Math.abs(dx) < 0.35 ? "|" : "/",
            r: Math.round(140 + shine * 95),
            g: Math.round(166 + shine * 80),
            b: Math.round(198 + shine * 55),
            alpha: 0.78 + shine * 0.2,
            group: "stem",
          });
          continue;
        }

        if (
          (Math.abs(t - 0.34) < 0.03 && dx > 0.7 && dx < 1.5) ||
          (Math.abs(t - 0.64) < 0.03 && dx < -0.7 && dx > -1.5)
        ) {
          cells.push({
            col,
            row,
            char: dx > 0 ? ">" : "<",
            r: 205,
            g: 218,
            b: 238,
            alpha: 0.75,
            group: "stem",
          });
          continue;
        }

        const llx = -(x - (stemCenterX - 0.6));
        const lly = (row - (stemStart + (stemEnd - stemStart) * 0.36)) * 0.9;
        if (llx > 0 && llx < 8.8) {
          const curveY = -llx * 0.32 + Math.sin((llx / 8.8) * Math.PI) * 0.4;
          const halfW = Math.sin((llx / 8.8) * Math.PI) * 2.55;
          const serration = Math.sin(llx * 2.6) * 0.22;
          if (Math.abs(lly - curveY) < halfW + serration) {
            const vein = Math.abs(lly - curveY) < 0.38;
            const shade = 1 - Math.abs(lly - curveY) / Math.max(0.5, halfW + 0.3);
            cells.push({
              col,
              row,
              char: vein ? "-" : pickChar(0.28 + shade * 0.55),
              r: Math.round(138 + shade * (vein ? 110 : 76)),
              g: Math.round(164 + shade * (vein ? 88 : 66)),
              b: Math.round(202 + shade * (vein ? 53 : 48)),
              alpha: 0.58 + shade * 0.36,
              group: "leaf",
            });
            continue;
          }
        }

        const rlx = x - (stemCenterX + 0.6);
        const rly = (row - (stemStart + (stemEnd - stemStart) * 0.34)) * 0.88;
        if (rlx > 0 && rlx < 8.8) {
          const curveY = -rlx * 0.26 + Math.sin((rlx / 8.8) * Math.PI) * 0.35;
          const halfW = Math.sin((rlx / 8.8) * Math.PI) * 2.55;
          const serration = Math.sin(rlx * 2.7) * 0.22;
          if (Math.abs(rly - curveY) < halfW + serration) {
            const vein = Math.abs(rly - curveY) < 0.38;
            const shade = 1 - Math.abs(rly - curveY) / Math.max(0.5, halfW + 0.3);
            cells.push({
              col,
              row,
              char: vein ? "-" : pickChar(0.28 + shade * 0.55),
              r: Math.round(138 + shade * (vein ? 110 : 76)),
              g: Math.round(164 + shade * (vein ? 88 : 66)),
              b: Math.round(202 + shade * (vein ? 53 : 48)),
              alpha: 0.58 + shade * 0.36,
              group: "leaf",
            });
            continue;
          }
        }

        const r2x = x - (stemCenterX + 0.5);
        const r2y = (row - (stemStart + (stemEnd - stemStart) * 0.62)) * 1.05;
        if (r2x > 0 && r2x < 6.0) {
          const curveY = r2x * 0.14;
          const halfW = Math.sin((r2x / 6.0) * Math.PI) * 1.7;
          if (Math.abs(r2y - curveY) < halfW) {
            const shade = 1 - Math.abs(r2y - curveY) / Math.max(0.4, halfW + 0.2);
            cells.push({
              col,
              row,
              char: pickChar(0.24 + shade * 0.5),
              r: Math.round(126 + shade * 80),
              g: Math.round(150 + shade * 70),
              b: Math.round(188 + shade * 52),
              alpha: 0.48 + shade * 0.36,
              group: "leaf",
            });
            continue;
          }
        }
      }
    }
  }

  return cells;
}
