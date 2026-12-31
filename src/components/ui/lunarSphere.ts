import { clamp, lerp, smoothstep } from '../../engine/spring';

const LON_STEPS = 160;
const LAT_STEPS = 80;

interface LunarAtlas {
  albedo: Float32Array;
  gradLon: Float32Array;
  gradLat: Float32Array;
}

interface CraterSpec {
  lon: number;
  lat: number;
  radius: number;
  depth: number;
  rim: number;
  ejecta: number;
}

interface MareSpec {
  lon: number;
  lat: number;
  radius: number;
  darkness: number;
}

let cachedAtlas: LunarAtlas | null = null;

function createPrng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function angularDistance(
  lon1: number,
  lat1: number,
  sinLat2: number,
  cosLat2: number,
  lon2: number
): number {
  const cosD = clamp(
    Math.sin(lat1) * sinLat2 + Math.cos(lat1) * cosLat2 * Math.cos(lon1 - lon2),
    -1,
    1
  );
  return Math.acos(cosD);
}

/**
 * Builds a deterministic spherical lunar topography & maria albedo atlas once on demand.
 * Zero external image assets or network fetches required.
 */
export function getLunarAtlas(): LunarAtlas {
  if (cachedAtlas) return cachedAtlas;

  const rand = createPrng(0x4c554e41);
  const heights = new Float32Array(LON_STEPS * LAT_STEPS);
  const albedo = new Float32Array(LON_STEPS * LAT_STEPS);

  // Near-side basalt maria arrangement
  const maria: MareSpec[] = [
    { lon: -0.34, lat: 0.36, radius: 0.46, darkness: 0.16 }, // Mare Imbrium
    { lon: 0.24, lat: 0.30, radius: 0.32, darkness: 0.14 }, // Mare Serenitatis
    { lon: 0.45, lat: 0.08, radius: 0.36, darkness: 0.15 }, // Mare Tranquillitatis
    { lon: -0.66, lat: 0.05, radius: 0.52, darkness: 0.14 }, // Oceanus Procellarum
    { lon: -0.22, lat: -0.26, radius: 0.34, darkness: 0.12 }, // Mare Nubium
    { lon: 0.88, lat: 0.24, radius: 0.22, darkness: 0.16 }, // Mare Crisium
  ];

  // Sculpted saucer-profile craters (smooth bowls + delicate raised rims)
  const craters: CraterSpec[] = [
    { lon: -0.34, lat: 0.16, radius: 0.145, depth: 0.46, rim: 0.22, ejecta: 0.06 },
    { lon: -0.16, lat: -0.56, radius: 0.135, depth: 0.48, rim: 0.24, ejecta: 0.07 },
    { lon: -0.62, lat: 0.14, radius: 0.11, depth: 0.40, rim: 0.18, ejecta: 0.05 },
    { lon: 0.52, lat: 0.22, radius: 0.115, depth: 0.44, rim: 0.21, ejecta: 0.05 },
    { lon: 0.46, lat: 0.14, radius: 0.075, depth: 0.38, rim: 0.18, ejecta: 0.04 },
    { lon: 0.08, lat: -0.20, radius: 0.14, depth: 0.42, rim: 0.19, ejecta: 0.03 },
    { lon: -0.14, lat: 0.68, radius: 0.13, depth: 0.42, rim: 0.19, ejecta: 0.04 },
  ];

  for (let i = 0; i < 38; i += 1) {
    const lon = (rand() * 2 - 1) * Math.PI * 0.92;
    const lat = Math.asin(clamp(rand() * 1.82 - 0.91, -0.94, 0.94));
    const tier = rand();
    const radius =
      tier < 0.16
        ? lerp(0.105, 0.145, rand())
        : tier < 0.55
          ? lerp(0.062, 0.098, rand())
          : lerp(0.038, 0.06, rand());
    craters.push({
      lon,
      lat,
      radius,
      depth: lerp(0.26, 0.46, rand()),
      rim: lerp(0.12, 0.22, rand()),
      ejecta: rand() < 0.35 ? lerp(0.02, 0.055, rand()) : 0.01,
    });
  }

  for (let j = 0; j < LAT_STEPS; j += 1) {
    const v = (j + 0.5) / LAT_STEPS;
    const lat = (v - 0.5) * Math.PI;
    const sinLat = Math.sin(lat);
    const cosLat = Math.cos(lat);

    for (let i = 0; i < LON_STEPS; i += 1) {
      const u = (i + 0.5) / LON_STEPS;
      const lon = (u - 0.5) * Math.PI * 2;
      const idx = j * LON_STEPS + i;

      let h =
        0.035 * Math.sin(lon * 3.0 + 0.4) * Math.cos(lat * 2.0) +
        0.02 * Math.cos(lon * 7.0 - lat * 5.0);
      let alb = 0.87 + 0.02 * Math.sin(lon * 4.0 + lat * 3.0);

      for (const m of maria) {
        const d = angularDistance(m.lon, m.lat, sinLat, cosLat, lon);
        if (d < m.radius * 1.7) {
          const w = Math.exp(-(d * d) / (2 * m.radius * m.radius * 0.46));
          alb -= m.darkness * w;
          h -= 0.04 * w;
        }
      }

      for (const c of craters) {
        const d = angularDistance(c.lon, c.lat, sinLat, cosLat, lon);
        const outer = c.radius * 1.55;
        if (d < outer) {
          const q = d / c.radius;
          if (q < 0.86) {
            const bowl = 1 - (q / 0.86) * (q / 0.86);
            h -= c.depth * bowl;
            alb -= 0.018 * bowl;
          }
          const rimDelta = (q - 0.95) / 0.22;
          const rimWave = Math.exp(-rimDelta * rimDelta);
          h += c.rim * rimWave;
          alb += c.ejecta * Math.exp(-((q - 0.96) * (q - 0.96)) / 0.24);
        }
      }

      heights[idx] = h;
      albedo[idx] = clamp(alb, 0.60, 0.98);
    }
  }

  const gradLon = new Float32Array(LON_STEPS * LAT_STEPS);
  const gradLat = new Float32Array(LON_STEPS * LAT_STEPS);
  const dLon = (Math.PI * 2) / LON_STEPS;
  const dLat = Math.PI / LAT_STEPS;

  for (let j = 0; j < LAT_STEPS; j += 1) {
    const jPrev = Math.max(0, j - 1);
    const jNext = Math.min(LAT_STEPS - 1, j + 1);
    const lat = ((j + 0.5) / LAT_STEPS - 0.5) * Math.PI;
    const cosLat = Math.max(0.18, Math.cos(lat));

    for (let i = 0; i < LON_STEPS; i += 1) {
      const iPrev = (i - 1 + LON_STEPS) % LON_STEPS;
      const iNext = (i + 1) % LON_STEPS;
      const idx = j * LON_STEPS + i;

      gradLon[idx] =
        (heights[j * LON_STEPS + iNext] - heights[j * LON_STEPS + iPrev]) /
        (2 * dLon * cosLat);
      gradLat[idx] =
        (heights[jNext * LON_STEPS + i] - heights[jPrev * LON_STEPS + i]) /
        (2 * dLat);
    }
  }

  cachedAtlas = { albedo, gradLon, gradLat };
  return cachedAtlas;
}

function sampleAtlasBilinear(
  atlas: LunarAtlas,
  lon: number,
  lat: number
): { alb: number; gLon: number; gLat: number } {
  let u = lon / (Math.PI * 2) + 0.5;
  u -= Math.floor(u);
  const v = clamp(lat / Math.PI + 0.5, 0.001, 0.999);

  const fx = u * LON_STEPS - 0.5;
  const fy = v * LAT_STEPS - 0.5;

  const i0 = ((Math.floor(fx) % LON_STEPS) + LON_STEPS) % LON_STEPS;
  const i1 = (i0 + 1) % LON_STEPS;
  const tx = fx - Math.floor(fx);

  const j0 = clamp(Math.floor(fy), 0, LAT_STEPS - 1);
  const j1 = clamp(j0 + 1, 0, LAT_STEPS - 1);
  const ty = fy - Math.floor(fy);

  const idx00 = j0 * LON_STEPS + i0;
  const idx10 = j0 * LON_STEPS + i1;
  const idx01 = j1 * LON_STEPS + i0;
  const idx11 = j1 * LON_STEPS + i1;

  const bilerp = (arr: Float32Array) =>
    lerp(lerp(arr[idx00], arr[idx10], tx), lerp(arr[idx01], arr[idx11], tx), ty);

  return {
    alb: bilerp(atlas.albedo),
    gLon: bilerp(atlas.gradLon),
    gLat: bilerp(atlas.gradLat),
  };
}

export interface LunarRenderParams {
  diameterPx: number;
  moonProgress: number;
  hoverLean: number;
  dawnBias: number;
}

export class LunarSphereRenderer {
  private offscreen: HTMLCanvasElement | null = null;
  private imageData: ImageData | null = null;
  private lastKey = '';

  render(params: LunarRenderParams): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;

    const size = clamp(Math.round(params.diameterPx), 16, 192);
    const m = clamp(params.moonProgress, 0, 1);
    const lean = clamp(params.hoverLean, 0, 1);
    const dawn = clamp(params.dawnBias, 0, 1);

    const key = `${size}|${Math.round(m * 240)}|${Math.round(lean * 80)}|${Math.round(dawn * 40)}`;
    if (this.offscreen && key === this.lastKey) {
      return this.offscreen;
    }

    if (!this.offscreen) {
      this.offscreen = document.createElement('canvas');
    }
    if (this.offscreen.width !== size || this.offscreen.height !== size || !this.imageData) {
      this.offscreen.width = size;
      this.offscreen.height = size;
      const ctx = this.offscreen.getContext('2d');
      if (!ctx) return null;
      this.imageData = ctx.createImageData(size, size);
    }

    const ctx = this.offscreen.getContext('2d');
    if (!ctx || !this.imageData) return null;

    renderLunarPixels(this.imageData.data, size, m, lean, dawn);
    ctx.putImageData(this.imageData, 0, 0);
    this.lastKey = key;
    return this.offscreen;
  }
}

/**
 * Pure renderer writing shaded 3D dark-globe lunar pixels into an RGBA `Uint8ClampedArray`.
 * - `moonProgress = 0` (separated to the left of the Sun, e.g. in the hovered pill):
 *   renders a deep, cratered dark lunar globe with a crisp warm golden sunlit crescent
 *   along its Sun-facing right limb.
 * - `moonProgress = 1` (totality directly over the Sun):
 *   renders deep nocturnal earthshine across the dark cratered face with a backlit solar rim.
 */
export function renderLunarPixels(
  buf: Uint8ClampedArray,
  size: number,
  moonProgress: number,
  hoverLean = 0,
  dawnBias = 0
): void {
  const atlas = getLunarAtlas();
  const m = clamp(moonProgress, 0, 1);

  // Gentle spherical Y-axis roll as the Moon travels between the pill cap and eclipse center
  const rotY = -0.18 + m * 0.62 + hoverLean * 0.14;
  const cosR = Math.cos(rotY);
  const sinR = Math.sin(rotY);

  // Raking side-sunlight from the Sun to the right (+X) when separated (m = 0),
  // rotating smoothly behind the Moon (-Z) as it moves into eclipse totality (m = 1).
  const sunX = lerp(0.97, 0.10, smoothstep(0.42, 1.0, m));
  const sunY = -0.04;
  const sunZ = lerp(0.22, -0.99, smoothstep(0.14, 0.96, m));
  const sunLen = Math.hypot(sunX, sunY, sunZ) || 1;
  const lx = sunX / sunLen;
  const ly = sunY / sunLen;
  const lz = sunZ / sunLen;

  const sideExposure = 1 - smoothstep(0.28, 0.92, m);
  const totalityMask = smoothstep(0.72, 0.99, m);
  const sunIntensity = (1 - smoothstep(0.84, 0.995, m)) * (1.12 + hoverLean * 0.1);

  const chromoMix = smoothstep(0.55, 0.95, m);
  const sunTintR = lerp(1.06, lerp(1.10, 1.18, dawnBias), chromoMix);
  const sunTintG = lerp(0.97, lerp(0.75, 0.56, dawnBias), chromoMix);
  const sunTintB = lerp(0.82, lerp(0.48, 0.28, dawnBias), chromoMix);

  const half = size * 0.5;
  const invR = 1 / Math.max(1, half - 0.65);
  const aaWidth = Math.max(0.02, 1.35 / size);
  const bumpScale = 0.13;

  for (let py = 0; py < size; py += 1) {
    const nyScreen = -((py + 0.5 - half) * invR);

    for (let px = 0; px < size; px += 1) {
      const nxScreen = (px + 0.5 - half) * invR;
      const r2 = nxScreen * nxScreen + nyScreen * nyScreen;
      const outIdx = (py * size + px) * 4;

      if (r2 >= 1.04) {
        buf[outIdx] = 0;
        buf[outIdx + 1] = 0;
        buf[outIdx + 2] = 0;
        buf[outIdx + 3] = 0;
        continue;
      }

      const r = Math.sqrt(r2);
      const alpha = 1 - smoothstep(1 - aaWidth, 1 + aaWidth * 0.4, r);
      if (alpha <= 0.001) {
        buf[outIdx] = 0;
        buf[outIdx + 1] = 0;
        buf[outIdx + 2] = 0;
        buf[outIdx + 3] = 0;
        continue;
      }

      const clampedR2 = Math.min(0.9992, r2);
      const sx = nxScreen;
      const sy = nyScreen;
      const sz = Math.sqrt(1 - clampedR2);

      // Rotate surface point into lunar body frame around vertical Y-axis
      const bx = sx * cosR + sz * sinR;
      const by = sy;
      const bz = -sx * sinR + sz * cosR;

      const lat = Math.asin(clamp(by, -1, 1));
      const lon = Math.atan2(bx, bz);

      const sample = sampleAtlasBilinear(atlas, lon, lat);

      const cosLon = Math.cos(lon);
      const sinLon = Math.sin(lon);
      const sinLat = Math.sin(lat);
      const cosLat = Math.cos(lat);

      const tLonBx = cosLon;
      const tLonBz = -sinLon;
      const tLatBx = -sinLat * sinLon;
      const tLatBy = cosLat;
      const tLatBz = -sinLat * cosLon;

      let pBx = bx - bumpScale * (sample.gLon * tLonBx + sample.gLat * tLatBx);
      let pBy = by - bumpScale * (sample.gLat * tLatBy);
      let pBz = bz - bumpScale * (sample.gLon * tLonBz + sample.gLat * tLatBz);
      const pLen = Math.hypot(pBx, pBy, pBz) || 1;
      pBx /= pLen;
      pBy /= pLen;
      pBz /= pLen;

      const vx = pBx * cosR - pBz * sinR;
      const vy = pBy;
      const vz = pBx * sinR + pBz * cosR;

      // Macro-sphere terminator keeps the shadowed hemisphere truly dark while sculpting crater rims near the crescent
      const macroSunDot = sx * lx + sy * ly + sz * lz;
      const horizonGate = smoothstep(-0.10, 0.16, macroSunDot);

      const ndotl = vx * lx + vy * ly + vz * lz;
      const diffuseRaw = Math.max(0, ndotl);
      const lommel = diffuseRaw > 0 ? diffuseRaw / (diffuseRaw + Math.max(0.22, vz) * 0.68) : 0;
      const directSun = lerp(diffuseRaw, lommel, 0.4) * horizonGate * sunIntensity;

      // Deep dark-globe nocturnal earthshine so the unlit side always reads as a dark cratered globe
      const earthshine =
        sideExposure * (0.075 + 0.068 * Math.max(0, vz)) +
        totalityMask * (0.042 + 0.038 * Math.max(0, vz));

      // Subtle cool starlight rim on the outer night limb + warm backlit solar rim near totality
      const limbFactor = Math.pow(1 - sz, 2.7);
      const rightBias = clamp(0.3 + 0.7 * sx, 0, 1);
      const solarRim =
        limbFactor *
        (smoothstep(0.25, 0.92, m) * (1 - totalityMask * 0.55) * rightBias * 0.58 +
          totalityMask * 0.22 +
          sideExposure * rightBias * 0.30);
      const coolNightRim = limbFactor * sideExposure * clamp(0.55 - sx * 0.65, 0, 1) * 0.24;

      const alb = sample.alb;

      let red =
        alb * (earthshine * 182 + directSun * 214 * sunTintR) +
        solarRim * 255 * sunTintR +
        coolNightRim * 155;
      let green =
        alb * (earthshine * 188 + directSun * 206 * sunTintG) +
        solarRim * 240 * lerp(0.94, sunTintG, 0.65) +
        coolNightRim * 172;
      let blue =
        alb * (earthshine * 212 + directSun * 184 * sunTintB) +
        solarRim * 218 * lerp(0.90, sunTintB, 0.55) +
        coolNightRim * 210;

      buf[outIdx] = clamp(Math.round(red), 0, 255);
      buf[outIdx + 1] = clamp(Math.round(green), 0, 255);
      buf[outIdx + 2] = clamp(Math.round(blue), 0, 255);
      buf[outIdx + 3] = clamp(Math.round(alpha * 255), 0, 255);
    }
  }
}
