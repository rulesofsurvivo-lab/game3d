/**
 * TextureGenerator V2.0: Multi-Channel PBR Surface Engine (Albedo sRGB + Sobel Normal + Roughness + Ambient Occlusion + Emissive)
 * - 4-Tier GraphicsQuality scaling ('low' | 'medium' | 'high' | 'ultra')
 * - Dynamic Wetness Response (TextureGenerator.setWetness): roads & slate sidewalks smoothly reflect sunset & rain!
 * - Large Cut-Slate Flagstone Sidewalks (eliminating noisy small-tile repetition) with fallen leaves & tactile strips
 * - Deep Charcoal Basalt Asphalt with tire-polished specular lanes
 */
import * as THREE from 'three';
import { GraphicsQuality } from '../../types/game';

export interface PBRTextureSet {
  map: THREE.Texture;
  normalMap: THREE.DataTexture;
  roughnessMap?: THREE.DataTexture;
  aoMap?: THREE.DataTexture;
  emissiveMap?: THREE.CanvasTexture;
}

interface RegisteredPBRMaterial {
  material: THREE.MeshStandardMaterial;
  baseNormalScale: number;
  baseEnvIntensity: number;
  baseRoughness: number;
  wettable: boolean;
}

export class TextureGenerator {
  private static canvasCache: Map<string, THREE.CanvasTexture> = new Map();
  private static dataCache: Map<string, THREE.DataTexture> = new Map();
  private static pbrSetCache: Map<string, PBRTextureSet> = new Map();
  private static registeredMaterials: RegisteredPBRMaterial[] = [];

  private static maxAnisotropy: number = 8;
  private static currentQuality: GraphicsQuality = 'high';
  private static currentWetness: number = 0.44;

  private static getTargetAnisotropy(quality: GraphicsQuality): number {
    if (quality === 'ultra') return this.maxAnisotropy;
    if (quality === 'high') return Math.min(8, this.maxAnisotropy);
    if (quality === 'medium') return Math.min(4, this.maxAnisotropy);
    return 1;
  }

  public static setMaxAnisotropy(aniso: number) {
    this.maxAnisotropy = Math.max(1, Math.min(16, aniso));
    const targetAniso = this.getTargetAnisotropy(this.currentQuality);

    this.canvasCache.forEach((tex) => {
      tex.anisotropy = targetAniso;
      tex.needsUpdate = true;
    });
    this.dataCache.forEach((tex) => {
      tex.anisotropy = targetAniso;
      tex.needsUpdate = true;
    });
  }

  /**
   * Register a PBR material so its normal relief, reflections, and wet-weather sheen update dynamically
   */
  public static registerMaterial<T extends THREE.MeshStandardMaterial>(
    material: T,
    baseNormalScale: number = 1.0,
    baseEnvIntensity: number = 1.0,
    wettable: boolean = false
  ): T {
    const entry: RegisteredPBRMaterial = {
      material,
      baseNormalScale,
      baseEnvIntensity,
      baseRoughness: material.roughness,
      wettable,
    };
    this.registeredMaterials.push(entry);
    this.applyMaterialParams(entry);
    return material;
  }

  private static applyMaterialParams(entry: RegisteredPBRMaterial) {
    const q = this.currentQuality;
    const normalMult =
      q === 'ultra' ? 1.15 : q === 'high' ? 1.0 : q === 'medium' ? 0.55 : 0.2;
    const envMult =
      q === 'ultra' ? 1.18 : q === 'high' ? 1.0 : q === 'medium' ? 0.78 : 0.55;

    const nScale = entry.baseNormalScale * normalMult;
    if (entry.material.normalMap) {
      entry.material.normalScale.set(nScale, nScale);
    }

    if (entry.wettable) {
      const w = this.currentWetness;
      entry.material.roughness = THREE.MathUtils.lerp(
        entry.baseRoughness,
        Math.max(0.16, entry.baseRoughness * 0.32),
        w
      );
      entry.material.envMapIntensity =
        entry.baseEnvIntensity * envMult * (1.0 + w * 1.15);

      if (entry.material instanceof THREE.MeshPhysicalMaterial) {
        entry.material.clearcoat = THREE.MathUtils.lerp(0.08, 0.85, w);
        entry.material.clearcoatRoughness = THREE.MathUtils.lerp(0.42, 0.11, w);
      }
    } else {
      entry.material.envMapIntensity = entry.baseEnvIntensity * envMult;
    }
  }

  /**
   * Updates wet-surface specular reflection & clearcoat across all roads & sidewalks
   */
  public static setWetness(wetness: number) {
    const clamped = Math.max(0, Math.min(1, wetness));
    if (Math.abs(clamped - this.currentWetness) < 0.008) return;
    this.currentWetness = clamped;
    for (let i = 0; i < this.registeredMaterials.length; i++) {
      if (this.registeredMaterials[i].wettable) {
        this.applyMaterialParams(this.registeredMaterials[i]);
      }
    }
  }

  public static setGraphicsQuality(quality: GraphicsQuality) {
    this.currentQuality = quality;
    const targetAniso = this.getTargetAnisotropy(quality);

    this.canvasCache.forEach((tex) => {
      tex.anisotropy = targetAniso;
      tex.needsUpdate = true;
    });
    this.dataCache.forEach((tex) => {
      tex.anisotropy = targetAniso;
      tex.needsUpdate = true;
    });

    for (let i = 0; i < this.registeredMaterials.length; i++) {
      this.applyMaterialParams(this.registeredMaterials[i]);
    }
  }

  public static getGraphicsQuality(): GraphicsQuality {
    return this.currentQuality;
  }

  /**
   * Clone a PBR texture set with independent UV tiling repeats while sharing pixel buffers
   */
  public static clonePBRSet(base: PBRTextureSet, repeatX: number, repeatY: number): PBRTextureSet {
    const aniso = this.getTargetAnisotropy(this.currentQuality);

    const map = base.map.clone();
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(repeatX, repeatY);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = aniso;
    map.needsUpdate = true;

    const normalMap = base.normalMap.clone();
    normalMap.wrapS = THREE.RepeatWrapping;
    normalMap.wrapT = THREE.RepeatWrapping;
    normalMap.repeat.set(repeatX, repeatY);
    normalMap.anisotropy = aniso;
    normalMap.needsUpdate = true;

    let roughnessMap: THREE.DataTexture | undefined;
    if (base.roughnessMap) {
      roughnessMap = base.roughnessMap.clone();
      roughnessMap.wrapS = THREE.RepeatWrapping;
      roughnessMap.wrapT = THREE.RepeatWrapping;
      roughnessMap.repeat.set(repeatX, repeatY);
      roughnessMap.anisotropy = aniso;
      roughnessMap.needsUpdate = true;
    }

    let aoMap: THREE.DataTexture | undefined;
    if (base.aoMap) {
      aoMap = base.aoMap.clone();
      aoMap.wrapS = THREE.RepeatWrapping;
      aoMap.wrapT = THREE.RepeatWrapping;
      aoMap.repeat.set(repeatX, repeatY);
      aoMap.channel = 0;
      aoMap.anisotropy = aniso;
      aoMap.needsUpdate = true;
    }

    let emissiveMap: THREE.CanvasTexture | undefined;
    if (base.emissiveMap) {
      emissiveMap = base.emissiveMap.clone();
      emissiveMap.wrapS = THREE.RepeatWrapping;
      emissiveMap.wrapT = THREE.RepeatWrapping;
      emissiveMap.repeat.set(repeatX, repeatY);
      emissiveMap.colorSpace = THREE.SRGBColorSpace;
      emissiveMap.anisotropy = aniso;
      emissiveMap.needsUpdate = true;
    }

    return { map, normalMap, roughnessMap, aoMap, emissiveMap };
  }

  private static heightFieldToNormalMap(
    key: string,
    heights: Float32Array,
    size: number,
    strength: number = 3.2
  ): THREE.DataTexture {
    if (this.dataCache.has(key)) return this.dataCache.get(key)!;

    const data = new Uint8Array(size * size * 4);
    const sample = (x: number, y: number) => {
      const wx = ((x % size) + size) % size;
      const wy = ((y % size) + size) % size;
      return heights[wy * size + wx];
    };

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const tl = sample(x - 1, y - 1);
        const t = sample(x, y - 1);
        const tr = sample(x + 1, y - 1);
        const l = sample(x - 1, y);
        const r = sample(x + 1, y);
        const bl = sample(x - 1, y + 1);
        const b = sample(x, y + 1);
        const br = sample(x + 1, y + 1);

        const dX = tr + 2 * r + br - (tl + 2 * l + bl);
        const dY = bl + 2 * b + br - (tl + 2 * t + tr);

        let nx = -dX * strength;
        let ny = -dY * strength;
        let nz = 1.0;
        const invLen = 1.0 / Math.hypot(nx, ny, nz);
        nx *= invLen;
        ny *= invLen;
        nz *= invLen;

        const idx = (y * size + x) * 4;
        data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
        data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        data[idx + 3] = 255;
      }
    }

    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = this.maxAnisotropy;
    tex.needsUpdate = true;
    this.dataCache.set(key, tex);
    return tex;
  }

  private static arrayToLinearDataMap(key: string, values: Float32Array, size: number): THREE.DataTexture {
    if (this.dataCache.has(key)) return this.dataCache.get(key)!;

    const data = new Uint8Array(size * size * 4);
    for (let i = 0; i < size * size; i++) {
      const v = Math.max(0, Math.min(255, Math.round(values[i] * 255)));
      const idx = i * 4;
      data[idx] = v;
      data[idx + 1] = v;
      data[idx + 2] = v;
      data[idx + 3] = 255;
    }

    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.channel = 0;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = this.maxAnisotropy;
    tex.needsUpdate = true;
    this.dataCache.set(key, tex);
    return tex;
  }

  private static heightFieldToAOMap(key: string, heights: Float32Array, size: number): THREE.DataTexture {
    if (this.dataCache.has(key)) return this.dataCache.get(key)!;
    const ao = new Float32Array(size * size);
    const sample = (x: number, y: number) => {
      const wx = ((x % size) + size) % size;
      const wy = ((y % size) + size) % size;
      return heights[wy * size + wx];
    };

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const c = sample(x, y);
        const avgNeighbor =
          (sample(x - 2, y) +
            sample(x + 2, y) +
            sample(x, y - 2) +
            sample(x, y + 2)) *
          0.25;
        const cavity = Math.max(0, avgNeighbor - c);
        ao[y * size + x] = Math.max(0.28, Math.min(1.0, 0.58 + c * 0.42 - cavity * 1.6));
      }
    }
    return this.arrayToLinearDataMap(key, ao, size);
  }

  private static finalizeCanvasTex(key: string, canvas: HTMLCanvasElement): THREE.CanvasTexture {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = this.maxAnisotropy;
    tex.needsUpdate = true;
    this.canvasCache.set(key, tex);
    return tex;
  }

  private static hash2(x: number, y: number): number {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  // ============================================================================
  // 1. ARCHITECTURAL CUT-SLATE FLAGSTONE SIDEWALK PBR SET (Đá granite phiến lớn Đà Nẵng)
  // Large low-noise rectangular slabs + subtle stone veins + scattered golden leaves
  // ============================================================================
  public static getGranitePBRSet(): PBRTextureSet {
    const key = 'granite_pbr';
    if (this.pbrSetCache.has(key)) return this.pbrSetCache.get(key)!;

    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    const heights = new Float32Array(size * size);
    const rough = new Float32Array(size * size);
    const imgData = ctx.createImageData(size, size);
    const px = imgData.data;

    // Large architectural rectangular stone slabs (2x3 per tile = zero noisy moiré!)
    const cols = 2;
    const rows = 3;
    const tileW = size / cols;
    const tileH = size / rows;

    for (let y = 0; y < size; y++) {
      const row = Math.floor(y / tileH);
      const localY = y - row * tileH;
      const offsetX = (row % 2) * (tileW * 0.5);

      for (let x = 0; x < size; x++) {
        const shiftedX = (x + offsetX) % size;
        const col = Math.floor(shiftedX / tileW);
        const localX = shiftedX - col * tileW;

        const tileSeed = this.hash2(col * 17 + 3, row * 29 + 11);
        // Smooth stone cleavage wave instead of harsh pixel noise
        const stoneWave =
          Math.sin((x + tileSeed * 100) * 0.045 + Math.cos(y * 0.032) * 1.6) * 0.5 + 0.5;
        const microGrain = this.hash2(Math.floor(x * 0.5), Math.floor(y * 0.5));

        const distEdgeX = Math.min(localX, tileW - localX);
        const distEdgeY = Math.min(localY, tileH - localY);
        const distSeam = Math.min(distEdgeX, distEdgeY);

        const idx = y * size + x;
        const pIdx = idx * 4;

        if (distSeam < 2.2) {
          // Clean dark mortar seam
          heights[idx] = 0.16;
          rough[idx] = 0.94;
          px[pIdx] = 44;
          px[pIdx + 1] = 48;
          px[pIdx + 2] = 56;
          px[pIdx + 3] = 255;
        } else {
          const bevel = Math.min(1.0, (distSeam - 2.2) / 5.0);
          heights[idx] = 0.45 + bevel * 0.42 + (stoneWave - 0.5) * 0.08 + (microGrain - 0.5) * 0.04;
          // Honed slate roughness with subtle wet-stone variation
          rough[idx] = 0.44 + (stoneWave - 0.5) * 0.16 + (1.0 - bevel) * 0.2;

          // Rich charcoal-warm-slate stone palette matching the 4 reference images
          const base = 96 + (tileSeed - 0.5) * 18 + (stoneWave - 0.5) * 16 + (microGrain - 0.5) * 8;
          const bevelLight = (bevel - 0.5) * 10;
          const r = Math.max(36, Math.min(210, base + 4 + bevelLight));
          const g = Math.max(38, Math.min(212, base + 5 + bevelLight));
          const b = Math.max(44, Math.min(220, base + 10 + bevelLight));

          px[pIdx] = r;
          px[pIdx + 1] = g;
          px[pIdx + 2] = b;
          px[pIdx + 3] = 255;
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);

    // Subtle scattered golden-autumn Cây Bàng / Cassia leaves on sidewalk slabs (subtle, sparse)
    for (let l = 0; l < 9; l++) {
      const lx = 28 + this.hash2(l * 7, 1) * (size - 56);
      const ly = 28 + this.hash2(l * 7, 2) * (size - 56);
      const rot = this.hash2(l * 7, 3) * Math.PI * 2;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.fillStyle = l % 2 === 0 ? '#d97706' : '#eab308';
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const map = this.finalizeCanvasTex('granite_tile', canvas);
    const normalMap = this.heightFieldToNormalMap('granite_normal', heights, size, 2.4);
    const roughnessMap = this.arrayToLinearDataMap('granite_rough', rough, size);
    const aoMap = this.heightFieldToAOMap('granite_ao', heights, size);

    const set: PBRTextureSet = { map, normalMap, roughnessMap, aoMap };
    this.pbrSetCache.set(key, set);
    return set;
  }

  public static getGraniteTileTexture(): THREE.CanvasTexture {
    return this.getGranitePBRSet().map as THREE.CanvasTexture;
  }

  // ============================================================================
  // 2. DEEP CHARCOAL BASALT ASPHALT ROADWAY PBR SET (Mặt đường nhựa đen bóng phản chiếu)
  // ============================================================================
  public static getAsphaltPBRSet(): PBRTextureSet {
    const key = 'asphalt_pbr';
    if (this.pbrSetCache.has(key)) return this.pbrSetCache.get(key)!;

    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const imgData = ctx.createImageData(size, size);
    const px = imgData.data;

    const heights = new Float32Array(size * size);
    const rough = new Float32Array(size * size);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = y * size + x;
        const pIdx = idx * 4;

        const g1 = this.hash2(x * 1.9, y * 1.9);
        const g2 = this.hash2(Math.floor(x * 0.5) * 2.7, Math.floor(y * 0.5) * 2.7);
        const patchWave =
          Math.sin(x * 0.025 + Math.cos(y * 0.02) * 2.1) * 0.5 + 0.5;
        const pebble = g1 * 0.55 + g2 * 0.45;

        // Tire-polished specular lanes + subtle evening damp patches for realistic road reflections!
        const u = x / size;
        const trackWear =
          Math.exp(-Math.pow((u - 0.26) / 0.11, 2)) +
          Math.exp(-Math.pow((u - 0.74) / 0.11, 2));

        heights[idx] = 0.42 + pebble * 0.45 - trackWear * 0.1;
        // Polished wheel tracks & damp patches drop roughness to ~0.22 so golden bridge & headlights streak!
        rough[idx] = Math.max(
          0.18,
          Math.min(0.88, 0.74 - trackWear * 0.34 - patchWave * 0.16 + (g1 - 0.5) * 0.1)
        );

        const sparkle = g1 > 0.95 ? 20 : 0;
        const shade = 25 + pebble * 17 + sparkle - trackWear * 5;

        px[pIdx] = Math.max(12, Math.min(140, shade));
        px[pIdx + 1] = Math.max(14, Math.min(145, shade + 2));
        px[pIdx + 2] = Math.max(18, Math.min(155, shade + 6));
        px[pIdx + 3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);

    const map = this.finalizeCanvasTex('asphalt_road', canvas);
    const normalMap = this.heightFieldToNormalMap('asphalt_normal', heights, size, 2.1);
    const roughnessMap = this.arrayToLinearDataMap('asphalt_rough', rough, size);
    const aoMap = this.heightFieldToAOMap('asphalt_ao', heights, size);

    const set: PBRTextureSet = { map, normalMap, roughnessMap, aoMap };
    this.pbrSetCache.set(key, set);
    return set;
  }

  public static getAsphaltTexture(): THREE.CanvasTexture {
    return this.getAsphaltPBRSet().map as THREE.CanvasTexture;
  }

  // ============================================================================
  // 3. GOLDEN LY-DYNASTY DRAGON SCALE PBR SET (Vibrant Imperial Gold - Zero Muddy Seams)
  // ============================================================================
  public static getDragonScalePBRSet(): PBRTextureSet {
    const key = 'dragon_scale_pbr';
    if (this.pbrSetCache.has(key)) return this.pbrSetCache.get(key)!;

    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const imgData = ctx.createImageData(size, size);
    const px = imgData.data;

    const heights = new Float32Array(size * size);
    const rough = new Float32Array(size * size);

    const scaleCols = 10;
    const scaleRows = 12;
    const cellW = size / scaleCols;
    const cellH = size / scaleRows;

    for (let y = 0; y < size; y++) {
      const row = Math.floor(y / cellH);
      const ly = (y - row * cellH) / cellH;
      const shiftX = (row % 2) * (cellW * 0.5);

      for (let x = 0; x < size; x++) {
        const sx = (x + shiftX) % size;
        const col = Math.floor(sx / cellW);
        const lx = (sx - col * cellW) / cellW - 0.5;

        const archY = Math.sqrt(Math.max(0, 0.28 - lx * lx * 0.95));
        const distFromRim = archY - ly * 0.52;
        const brush = Math.sin(y * 1.4 + x * 0.2) * 0.02;

        let h = 0.5;
        let rVal = 0.24;
        let goldMult = 1.0;

        if (Math.abs(distFromRim) < 0.05) {
          h = 0.22;
          rVal = 0.38;
          goldMult = 0.86; // Warm amber-gold seam instead of dark muddy shadow
        } else {
          const centerCrest = Math.max(0, 1.0 - Math.abs(lx) * 3.0) * 0.16;
          h = 0.6 + (1.0 - lx * lx * 1.6) * 0.24 + centerCrest + brush;
          rVal = 0.2 + Math.abs(lx) * 0.08;
          goldMult = 0.98 + centerCrest * 0.45 + brush;
        }

        const idx = y * size + x;
        heights[idx] = h;
        rough[idx] = rVal;

        const pIdx = idx * 4;
        px[pIdx] = Math.min(255, Math.round(255 * goldMult));
        px[pIdx + 1] = Math.min(255, Math.round(206 * goldMult));
        px[pIdx + 2] = Math.min(255, Math.round(34 * goldMult));
        px[pIdx + 3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);

    const map = this.finalizeCanvasTex('dragon_scale_albedo', canvas);
    const normalMap = this.heightFieldToNormalMap('dragon_scale_normal', heights, size, 3.8);
    const roughnessMap = this.arrayToLinearDataMap('dragon_scale_rough', rough, size);
    const aoMap = this.heightFieldToAOMap('dragon_scale_ao', heights, size);

    const set: PBRTextureSet = { map, normalMap, roughnessMap, aoMap };
    this.pbrSetCache.set(key, set);
    return set;
  }

  // ============================================================================
  // 3B. BOTANICAL DAPPLED TROPICAL LEAF CANOPY PBR SET (Tán lá cây nhiệt đới tự nhiên)
  // ============================================================================
  public static getFoliageCanopyPBRSet(): PBRTextureSet {
    const key = 'foliage_canopy_pbr';
    if (this.pbrSetCache.has(key)) return this.pbrSetCache.get(key)!;

    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#2d5a36';
    ctx.fillRect(0, 0, size, size);

    const leafPalette = ['#1e4628', '#255832', '#2f6f3e', '#3d8549', '#529b56', '#6eb062'];
    for (let i = 0; i < 620; i++) {
      const lx = this.hash2(i * 1.7, 3) * size;
      const ly = this.hash2(i * 1.7, 7) * size;
      const rot = this.hash2(i * 2.3, 11) * Math.PI * 2;
      const rx = 5.5 + this.hash2(i, 13) * 7.5;
      const ry = rx * (0.42 + this.hash2(i, 17) * 0.18);
      const col = leafPalette[Math.floor(this.hash2(i, 19) * leafPalette.length)];

      // Draw wrapped across tile borders for seamless repeat
      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          const px = lx + ox;
          const py = ly + oy;
          if (px < -18 || px > size + 18 || py < -18 || py > size + 18) continue;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(rot);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(18, 42, 24, 0.32)';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(-rx * 0.85, 0);
          ctx.lineTo(rx * 0.85, 0);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    const imgData = ctx.getImageData(0, 0, size, size);
    const px = imgData.data;
    const heights = new Float32Array(size * size);
    const rough = new Float32Array(size * size);
    for (let i = 0; i < size * size; i++) {
      const g = px[i * 4 + 1] / 255;
      heights[i] = g;
      rough[i] = Math.max(0.45, Math.min(0.88, 0.84 - g * 0.28));
    }

    const map = this.finalizeCanvasTex('foliage_canopy_albedo', canvas);
    const normalMap = this.heightFieldToNormalMap('foliage_canopy_normal', heights, size, 2.8);
    const roughnessMap = this.arrayToLinearDataMap('foliage_canopy_rough', rough, size);

    const set: PBRTextureSet = { map, normalMap, roughnessMap };
    this.pbrSetCache.set(key, set);
    return set;
  }

  // ============================================================================
  // 4. TERRACOTTA YIN-YANG CLAY ROOF TILES PBR SET
  // ============================================================================
  public static getTerracottaRoofPBRSet(): PBRTextureSet {
    const key = 'terracotta_roof_pbr';
    if (this.pbrSetCache.has(key)) return this.pbrSetCache.get(key)!;

    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const imgData = ctx.createImageData(size, size);
    const px = imgData.data;

    const heights = new Float32Array(size * size);
    const rough = new Float32Array(size * size);

    const cols = 12;
    const rows = 10;

    for (let y = 0; y < size; y++) {
      const v = (y / size) * rows;
      const rowFrac = v - Math.floor(v);

      for (let x = 0; x < size; x++) {
        const u = (x / size) * cols;
        const barrel = Math.cos(u * Math.PI * 2) * 0.5 + 0.5;
        const overlapLip = rowFrac < 0.1 ? 0.22 : 0.85 + rowFrac * 0.15;
        const clayGrain = this.hash2(x * 1.9, y * 1.9);

        const idx = y * size + x;
        const h = barrel * 0.65 * overlapLip + clayGrain * 0.08;
        heights[idx] = h;
        rough[idx] = 0.68 + clayGrain * 0.18 - barrel * 0.1;

        const shade = 0.68 + barrel * 0.34 - (rowFrac < 0.1 ? 0.24 : 0) + (clayGrain - 0.5) * 0.08;
        const pIdx = idx * 4;
        px[pIdx] = Math.min(255, Math.round(188 * shade));
        px[pIdx + 1] = Math.min(255, Math.round(54 * shade));
        px[pIdx + 2] = Math.min(255, Math.round(32 * shade));
        px[pIdx + 3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);

    const map = this.finalizeCanvasTex('terracotta_albedo', canvas);
    const normalMap = this.heightFieldToNormalMap('terracotta_normal', heights, size, 4.0);
    const roughnessMap = this.arrayToLinearDataMap('terracotta_rough', rough, size);
    const aoMap = this.heightFieldToAOMap('terracotta_ao', heights, size);

    const set: PBRTextureSet = { map, normalMap, roughnessMap, aoMap };
    this.pbrSetCache.set(key, set);
    return set;
  }

  // ============================================================================
  // 5. ARCHITECTURAL STUCCO WALL PBR SET
  // ============================================================================
  public static getStuccoWallPBRSet(): PBRTextureSet {
    const key = 'stucco_wall_pbr';
    if (this.pbrSetCache.has(key)) return this.pbrSetCache.get(key)!;

    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const imgData = ctx.createImageData(size, size);
    const px = imgData.data;

    const heights = new Float32Array(size * size);
    const rough = new Float32Array(size * size);

    for (let y = 0; y < size; y++) {
      const groove = y % 64 < 3 ? -0.24 : 0;

      for (let x = 0; x < size; x++) {
        const idx = y * size + x;
        const plaster1 = this.hash2(x * 1.3, y * 1.3);
        const plaster2 = this.hash2(Math.floor(x * 0.35), Math.floor(y * 0.35));
        const h = Math.max(0.05, 0.62 + (plaster1 - 0.5) * 0.16 + (plaster2 - 0.5) * 0.14 + groove);

        heights[idx] = h;
        rough[idx] = 0.76 + (plaster1 - 0.5) * 0.12;

        const tone = Math.round(238 + (h - 0.6) * 36);
        const c = Math.max(195, Math.min(255, tone));
        const pIdx = idx * 4;
        px[pIdx] = c;
        px[pIdx + 1] = c - 2;
        px[pIdx + 2] = c - 5;
        px[pIdx + 3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);

    const map = this.finalizeCanvasTex('stucco_albedo', canvas);
    const normalMap = this.heightFieldToNormalMap('stucco_normal', heights, size, 2.2);
    const roughnessMap = this.arrayToLinearDataMap('stucco_rough', rough, size);
    const aoMap = this.heightFieldToAOMap('stucco_ao', heights, size);

    const set: PBRTextureSet = { map, normalMap, roughnessMap, aoMap };
    this.pbrSetCache.set(key, set);
    return set;
  }

  // ============================================================================
  // 6. MODERN HOTEL GLASS CURTAIN-WALL PBR + NIGHT EMISSIVE SET
  // ============================================================================
  public static getHotelCurtainWallPBRSet(): PBRTextureSet {
    const key = 'hotel_curtain_pbr';
    if (this.pbrSetCache.has(key)) return this.pbrSetCache.get(key)!;

    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    const emCanvas = document.createElement('canvas');
    emCanvas.width = size;
    emCanvas.height = size;
    const emCtx = emCanvas.getContext('2d')!;
    emCtx.fillStyle = '#000000';
    emCtx.fillRect(0, 0, size, size);

    const heights = new Float32Array(size * size);
    const rough = new Float32Array(size * size);

    const winCols = 8;
    const winRows = 8;
    const cellW = size / winCols;
    const cellH = size / winRows;

    const imgData = ctx.createImageData(size, size);
    const px = imgData.data;

    for (let y = 0; y < size; y++) {
      const row = Math.floor(y / cellH);
      const ly = y - row * cellH;

      for (let x = 0; x < size; x++) {
        const col = Math.floor(x / cellW);
        const lx = x - col * cellW;
        const idx = y * size + x;
        const pIdx = idx * 4;

        const isMullion = lx < 4 || lx > cellW - 4 || ly < 5 || ly > cellH - 5;
        const isSpandrel = ly < 14;

        if (isMullion) {
          heights[idx] = 0.92;
          rough[idx] = 0.36;
          px[pIdx] = 148;
          px[pIdx + 1] = 163;
          px[pIdx + 2] = 184;
          px[pIdx + 3] = 255;
        } else if (isSpandrel) {
          heights[idx] = 0.52;
          rough[idx] = 0.14;
          px[pIdx] = 15;
          px[pIdx + 1] = 36;
          px[pIdx + 2] = 64;
          px[pIdx + 3] = 255;
        } else {
          heights[idx] = 0.35;
          rough[idx] = 0.05;
          const roomSeed = this.hash2(col * 13 + 5, row * 19 + 3);
          const grad = (ly - 14) / (cellH - 19);
          px[pIdx] = 20 + Math.round(grad * 24 + roomSeed * 16);
          px[pIdx + 1] = 78 + Math.round(grad * 36 + roomSeed * 18);
          px[pIdx + 2] = 136 + Math.round(grad * 42 + roomSeed * 20);
          px[pIdx + 3] = 255;
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);

    for (let r = 0; r < winRows; r++) {
      for (let c = 0; c < winCols; c++) {
        const seed = this.hash2(c * 13 + 5, r * 19 + 3);
        if (seed > 0.38) {
          const warm = seed > 0.74 ? '#fef08a' : seed > 0.52 ? '#fdba74' : '#bae6fd';
          emCtx.fillStyle = warm;
          emCtx.fillRect(c * cellW + 6, r * cellH + 16, cellW - 12, cellH - 23);
          emCtx.fillStyle = 'rgba(15, 23, 42, 0.35)';
          emCtx.fillRect(c * cellW + 6, r * cellH + 16, (cellW - 12) * 0.28, cellH - 23);
        }
      }
    }

    const map = this.finalizeCanvasTex('hotel_curtain_albedo', canvas);
    const normalMap = this.heightFieldToNormalMap('hotel_curtain_normal', heights, size, 3.4);
    const roughnessMap = this.arrayToLinearDataMap('hotel_curtain_rough', rough, size);
    const aoMap = this.heightFieldToAOMap('hotel_curtain_ao', heights, size);
    const emissiveMap = this.finalizeCanvasTex('hotel_curtain_emissive', emCanvas);

    const set: PBRTextureSet = { map, normalMap, roughnessMap, aoMap, emissiveMap };
    this.pbrSetCache.set(key, set);
    return set;
  }

  // ============================================================================
  // 7. WEATHERED STONE & CONCRETE QUAY WALL PBR SET
  // ============================================================================
  public static getConcreteWallPBRSet(): PBRTextureSet {
    const key = 'concrete_wall_pbr';
    if (this.pbrSetCache.has(key)) return this.pbrSetCache.get(key)!;

    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const imgData = ctx.createImageData(size, size);
    const px = imgData.data;

    const heights = new Float32Array(size * size);
    const rough = new Float32Array(size * size);

    const blockRows = 4;
    const blockCols = 2;
    const bW = size / blockCols;
    const bH = size / blockRows;

    for (let y = 0; y < size; y++) {
      const row = Math.floor(y / bH);
      const ly = y - row * bH;
      const shiftX = (row % 2) * (bW * 0.5);

      for (let x = 0; x < size; x++) {
        const sx = (x + shiftX) % size;
        const col = Math.floor(sx / bW);
        const lx = sx - col * bW;

        const idx = y * size + x;
        const pIdx = idx * 4;
        const n1 = this.hash2(Math.floor(x * 0.5), Math.floor(y * 0.5));
        const n2 = this.hash2(Math.floor(x * 0.2), Math.floor(y * 0.2));
        const blockTone = this.hash2(col * 11, row * 23);

        const isJoint = lx < 2.5 || lx > bW - 2.5 || ly < 2.5 || ly > bH - 2.5;

        if (isJoint) {
          heights[idx] = 0.18;
          rough[idx] = 0.95;
          px[pIdx] = 44;
          px[pIdx + 1] = 50;
          px[pIdx + 2] = 60;
          px[pIdx + 3] = 255;
        } else {
          heights[idx] = 0.56 + (n1 - 0.5) * 0.16 + (n2 - 0.5) * 0.16;
          rough[idx] = 0.8 + (n1 - 0.5) * 0.1;
          const base = 104 + (blockTone - 0.5) * 16 + (n1 - 0.5) * 18 + (n2 - 0.5) * 14;
          px[pIdx] = Math.max(46, Math.min(205, base));
          px[pIdx + 1] = Math.max(50, Math.min(210, base + 4));
          px[pIdx + 2] = Math.max(56, Math.min(218, base + 9));
          px[pIdx + 3] = 255;
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);

    const map = this.finalizeCanvasTex('concrete_wall', canvas);
    const normalMap = this.heightFieldToNormalMap('concrete_wall_normal', heights, size, 3.0);
    const roughnessMap = this.arrayToLinearDataMap('concrete_wall_rough', rough, size);
    const aoMap = this.heightFieldToAOMap('concrete_wall_ao', heights, size);

    const set: PBRTextureSet = { map, normalMap, roughnessMap, aoMap };
    this.pbrSetCache.set(key, set);
    return set;
  }

  public static getConcreteWallTexture(): THREE.CanvasTexture {
    return this.getConcreteWallPBRSet().map as THREE.CanvasTexture;
  }

  // ============================================================================
  // 8. LUSH TROPICAL PARK LAWN GRASS PBR SET
  // ============================================================================
  public static getLawnGrassPBRSet(): PBRTextureSet {
    const key = 'lawn_grass_pbr';
    if (this.pbrSetCache.has(key)) return this.pbrSetCache.get(key)!;

    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#1e4a31';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 320; i++) {
      const cx = this.hash2(i, 1) * size;
      const cy = this.hash2(i, 2) * size;
      const rad = 18 + this.hash2(i, 3) * 36;
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      const isLighter = this.hash2(i, 4) > 0.44;
      grad.addColorStop(0, isLighter ? 'rgba(74, 222, 128, 0.26)' : 'rgba(20, 83, 45, 0.42)');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < 42000; i++) {
      const x = this.hash2(i * 1.1, 5) * size;
      const y = this.hash2(i * 1.1, 6) * size;
      const len = 3 + this.hash2(i, 7) * 5;
      const angle = (this.hash2(i, 8) - 0.5) * 0.85 - Math.PI / 2;
      const bladeShade = this.hash2(i, 9);
      ctx.strokeStyle = bladeShade > 0.68 ? '#4ade80' : bladeShade > 0.34 ? '#22c55e' : '#15803d';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
      ctx.stroke();
    }

    const imgData = ctx.getImageData(0, 0, size, size);
    const px = imgData.data;
    const heights = new Float32Array(size * size);
    for (let i = 0; i < size * size; i++) {
      heights[i] = px[i * 4 + 1] / 255;
    }

    const map = this.finalizeCanvasTex('lawn_grass', canvas);
    const normalMap = this.heightFieldToNormalMap('lawn_grass_normal', heights, size, 2.2);
    const aoMap = this.heightFieldToAOMap('lawn_grass_ao', heights, size);

    const set: PBRTextureSet = { map, normalMap, aoMap };
    this.pbrSetCache.set(key, set);
    return set;
  }

  public static getLawnGrassTexture(): THREE.CanvasTexture {
    return this.getLawnGrassPBRSet().map as THREE.CanvasTexture;
  }

  // ============================================================================
  // 9. DUAL-WAVE HAN RIVER WATER NORMAL & CAUSTIC MAPS
  // ============================================================================
  public static getWaterRippleTexture(): THREE.CanvasTexture {
    const key = 'water_ripples';
    if (this.canvasCache.has(key)) return this.canvasCache.get(key)!;

    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 64; i++) {
      const y = (i / 64) * size;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(56, 189, 248, 0.24)' : 'rgba(12, 74, 110, 0.38)';
      ctx.lineWidth = 3.5 + Math.sin(i * 0.4) * 1.5;
      ctx.beginPath();
      for (let x = 0; x <= size; x += 8) {
        const wave = Math.sin((x / size) * Math.PI * 6 + i * 0.5) * 7;
        if (x === 0) ctx.moveTo(x, y + wave);
        else ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }

    return this.finalizeCanvasTex(key, canvas);
  }

  public static getWaterWaveNormalMap(): THREE.DataTexture {
    const key = 'water_wave_normal';
    if (this.dataCache.has(key)) return this.dataCache.get(key)!;

    const size = 512;
    const heights = new Float32Array(size * size);

    for (let y = 0; y < size; y++) {
      const ny = (y / size) * Math.PI * 2;
      for (let x = 0; x < size; x++) {
        const nx = (x / size) * Math.PI * 2;
        const w1 = Math.sin(nx * 4 + ny * 6) * 0.32;
        const w2 = Math.sin(nx * 7 - ny * 5 + 1.3) * 0.24;
        const w3 = Math.cos(nx * 11 + ny * 9 + 0.7) * 0.16;
        const w4 = Math.sin(nx * 16 - ny * 14) * 0.09;
        heights[y * size + x] = 0.5 + (w1 + w2 + w3 + w4) * 0.5;
      }
    }

    return this.heightFieldToNormalMap(key, heights, size, 3.6);
  }

  // ============================================================================
  // 10. NATURAL TEAK WOOD SLAT, PALM BARK, NON NUOC MARBLE & BEACH SAND PBR SETS
  // ============================================================================
  public static getTeakWoodPBRSet(): PBRTextureSet {
    const key = 'teak_wood_pbr';
    if (this.pbrSetCache.has(key)) return this.pbrSetCache.get(key)!;

    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const imgData = ctx.createImageData(size, size);
    const px = imgData.data;
    const heights = new Float32Array(size * size);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const ring = Math.sin(y * 0.22 + Math.sin(x * 0.035) * 4.5) * 0.5 + 0.5;
        const pore = this.hash2(x * 0.6, y * 2.4);
        const h = 0.45 + ring * 0.38 + (pore - 0.5) * 0.14;
        const idx = y * size + x;
        heights[idx] = h;

        const pIdx = idx * 4;
        const shade = 0.68 + ring * 0.42;
        px[pIdx] = Math.min(255, Math.round(146 * shade));
        px[pIdx + 1] = Math.min(255, Math.round(72 * shade));
        px[pIdx + 2] = Math.min(255, Math.round(24 * shade));
        px[pIdx + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);

    const map = this.finalizeCanvasTex('teak_wood', canvas);
    const normalMap = this.heightFieldToNormalMap('teak_wood_normal', heights, size, 2.2);
    const set: PBRTextureSet = { map, normalMap };
    this.pbrSetCache.set(key, set);
    return set;
  }

  public static getTeakWoodTexture(): THREE.CanvasTexture {
    return this.getTeakWoodPBRSet().map as THREE.CanvasTexture;
  }

  public static getPalmBarkPBRSet(): PBRTextureSet {
    const key = 'palm_bark_pbr';
    if (this.pbrSetCache.has(key)) return this.pbrSetCache.get(key)!;

    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const imgData = ctx.createImageData(size, size);
    const px = imgData.data;
    const heights = new Float32Array(size * size);

    for (let y = 0; y < size; y++) {
      const ringScar = Math.pow(Math.sin((y / size) * Math.PI * 10), 2);
      for (let x = 0; x < size; x++) {
        const fiber = this.hash2(x * 2.2, y * 0.7);
        const h = 0.35 + ringScar * 0.45 + fiber * 0.2;
        const idx = y * size + x;
        heights[idx] = h;

        const pIdx = idx * 4;
        const s = 0.62 + h * 0.55;
        px[pIdx] = Math.round(98 * s);
        px[pIdx + 1] = Math.round(74 * s);
        px[pIdx + 2] = Math.round(54 * s);
        px[pIdx + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);

    const map = this.finalizeCanvasTex('palm_bark_albedo', canvas);
    const normalMap = this.heightFieldToNormalMap('palm_bark_normal', heights, size, 3.4);
    const set: PBRTextureSet = { map, normalMap };
    this.pbrSetCache.set(key, set);
    return set;
  }

  public static getNonNuocMarblePBRSet(): PBRTextureSet {
    const key = 'marble_pbr';
    if (this.pbrSetCache.has(key)) return this.pbrSetCache.get(key)!;

    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const imgData = ctx.createImageData(size, size);
    const px = imgData.data;
    const heights = new Float32Array(size * size);
    const rough = new Float32Array(size * size);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const turb =
          Math.sin(x * 0.03 + y * 0.02 + Math.sin(x * 0.015 - y * 0.025) * 3.5) * 0.5 + 0.5;
        const vein = Math.pow(1.0 - Math.abs(turb - 0.5) * 2.0, 6.0);
        const idx = y * size + x;

        heights[idx] = 0.75 - vein * 0.15;
        rough[idx] = 0.14 + vein * 0.22;

        const pIdx = idx * 4;
        px[pIdx] = Math.round(248 - vein * 55);
        px[pIdx + 1] = Math.round(250 - vein * 52);
        px[pIdx + 2] = Math.round(252 - vein * 42);
        px[pIdx + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);

    const map = this.finalizeCanvasTex('marble_albedo', canvas);
    const normalMap = this.heightFieldToNormalMap('marble_normal', heights, size, 1.4);
    const roughnessMap = this.arrayToLinearDataMap('marble_rough', rough, size);
    const set: PBRTextureSet = { map, normalMap, roughnessMap };
    this.pbrSetCache.set(key, set);
    return set;
  }

  public static getBeachSandPBRSet(): PBRTextureSet {
    const key = 'beach_sand_pbr';
    if (this.pbrSetCache.has(key)) return this.pbrSetCache.get(key)!;

    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const imgData = ctx.createImageData(size, size);
    const px = imgData.data;
    const heights = new Float32Array(size * size);
    const rough = new Float32Array(size * size);

    for (let y = 0; y < size; y++) {
      const ny = (y / size) * Math.PI * 2;
      for (let x = 0; x < size; x++) {
        const nx = (x / size) * Math.PI * 2;
        const ripple =
          Math.sin(nx * 6 + Math.sin(ny * 2) * 1.4) * 0.28 +
          Math.sin(nx * 13 + ny * 3) * 0.12;
        const grain = this.hash2(x * 1.7, y * 1.7);
        const shellSpeck = this.hash2(x * 0.35 + 19, y * 0.35 + 47) > 0.96 ? 0.14 : 0;

        const h = 0.5 + ripple * 0.42 + (grain - 0.5) * 0.22 + shellSpeck;
        const idx = y * size + x;
        heights[idx] = h;
        rough[idx] = 0.72 + (grain - 0.5) * 0.18 - shellSpeck * 0.25;

        const shade = 0.88 + ripple * 0.09 + (grain - 0.5) * 0.08 + shellSpeck;
        const pIdx = idx * 4;
        px[pIdx] = Math.min(255, Math.round(244 * shade));
        px[pIdx + 1] = Math.min(255, Math.round(223 * shade));
        px[pIdx + 2] = Math.min(255, Math.round(182 * shade));
        px[pIdx + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);

    const map = this.finalizeCanvasTex('beach_sand_albedo', canvas);
    const normalMap = this.heightFieldToNormalMap('beach_sand_normal', heights, size, 2.4);
    const roughnessMap = this.arrayToLinearDataMap('beach_sand_rough', rough, size);
    const aoMap = this.heightFieldToAOMap('beach_sand_ao', heights, size);
    const set: PBRTextureSet = { map, normalMap, roughnessMap, aoMap };
    this.pbrSetCache.set(key, set);
    return set;
  }

  // ============================================================================
  // 11. TERRACOTTA RED INTERLOCKING BRICK & CERAMIC BLUE SPIRAL CORE TILE PBR SETS
  // ============================================================================
  public static getTerracottaBrickPBRSet(repeatX = 1, repeatY = 1): PBRTextureSet {
    const baseKey = 'terracotta_brick_pbr_base';
    let base = this.pbrSetCache.get(baseKey);

    if (!base) {
      const size = 512;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d')!;
      const imgData = ctx.createImageData(size, size);
      const px = imgData.data;
      const heights = new Float32Array(size * size);
      const rough = new Float32Array(size * size);

      // Interlocking herringbone / running-bond terracotta pavers (Images 1 & 7)
      const rows = 16;
      const cols = 8;
      const rowH = size / rows;
      const colW = size / cols;

      for (let y = 0; y < size; y++) {
        const row = Math.floor(y / rowH);
        const ly = (y % rowH) / rowH;
        const rowOffset = (row % 2) * 0.5 * colW;

        for (let x = 0; x < size; x++) {
          const sx = (x + rowOffset) % size;
          const col = Math.floor(sx / colW);
          const lx = (sx % colW) / colW;

          const mortarX = Math.min(lx, 1 - lx);
          const mortarY = Math.min(ly, 1 - ly);
          const isMortar = mortarX < 0.045 || mortarY < 0.075;
          const bevel = Math.min(1, Math.min(mortarX / 0.11, mortarY / 0.16));

          const brickSeed = this.hash2(col * 13.7 + row * 7.3, row * 19.1 + col * 3.7);
          const grain = this.hash2(x * 1.4, y * 1.4);

          const idx = y * size + x;
          const pIdx = idx * 4;

          if (isMortar) {
            heights[idx] = 0.18 + grain * 0.08;
            rough[idx] = 0.92;
            const m = Math.round(132 + grain * 20);
            px[pIdx] = m;
            px[pIdx + 1] = m - 8;
            px[pIdx + 2] = m - 14;
            px[pIdx + 3] = 255;
          } else {
            heights[idx] = 0.45 + bevel * 0.45 + (grain - 0.5) * 0.08;
            rough[idx] = 0.66 + (brickSeed - 0.5) * 0.12 + (grain - 0.5) * 0.08;

            // Warm sun-baked Đà Nẵng terracotta red-orange brick tone
            const tone = 0.88 + (brickSeed - 0.5) * 0.18 + (grain - 0.5) * 0.07 + bevel * 0.08;
            px[pIdx] = Math.min(255, Math.round(204 * tone));
            px[pIdx + 1] = Math.min(255, Math.round(92 * tone));
            px[pIdx + 2] = Math.min(255, Math.round(54 * tone));
            px[pIdx + 3] = 255;
          }
        }
      }
      ctx.putImageData(imgData, 0, 0);

      const map = this.finalizeCanvasTex('terracotta_brick_albedo', canvas);
      const normalMap = this.heightFieldToNormalMap('terracotta_brick_normal', heights, size, 3.1);
      const roughnessMap = this.arrayToLinearDataMap('terracotta_brick_rough', rough, size);
      const aoMap = this.heightFieldToAOMap('terracotta_brick_ao', heights, size);
      base = { map, normalMap, roughnessMap, aoMap };
      this.pbrSetCache.set(baseKey, base);
    }

    if (repeatX === 1 && repeatY === 1) return base;
    return this.clonePBRSet(base, repeatX, repeatY);
  }

  public static getCeramicBlueTilePBRSet(repeatX = 1, repeatY = 1): PBRTextureSet {
    const baseKey = 'ceramic_blue_tile_pbr_base';
    let base = this.pbrSetCache.get(baseKey);

    if (!base) {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d')!;
      const imgData = ctx.createImageData(size, size);
      const px = imgData.data;
      const heights = new Float32Array(size * size);
      const rough = new Float32Array(size * size);

      const grid = 12;
      const cell = size / grid;

      for (let y = 0; y < size; y++) {
        const ty = Math.floor(y / cell);
        const ly = (y % cell) / cell;
        for (let x = 0; x < size; x++) {
          const tx = Math.floor(x / cell);
          const lx = (x % cell) / cell;
          const edge = Math.min(Math.min(lx, 1 - lx), Math.min(ly, 1 - ly));
          const grout = edge < 0.065;
          const seed = this.hash2(tx * 11.3, ty * 17.9);
          const idx = y * size + x;
          const pIdx = idx * 4;

          if (grout) {
            heights[idx] = 0.25;
            rough[idx] = 0.78;
            px[pIdx] = 218;
            px[pIdx + 1] = 228;
            px[pIdx + 2] = 238;
            px[pIdx + 3] = 255;
          } else {
            const pillow = Math.min(1, edge / 0.22);
            heights[idx] = 0.62 + pillow * 0.34;
            rough[idx] = 0.18 + (seed - 0.5) * 0.06;
            const shade = 0.9 + (seed - 0.5) * 0.16 + pillow * 0.08;
            px[pIdx] = Math.min(255, Math.round(14 * shade));
            px[pIdx + 1] = Math.min(255, Math.round(132 * shade));
            px[pIdx + 2] = Math.min(255, Math.round(198 * shade));
            px[pIdx + 3] = 255;
          }
        }
      }
      ctx.putImageData(imgData, 0, 0);

      const map = this.finalizeCanvasTex('ceramic_blue_tile_albedo', canvas);
      const normalMap = this.heightFieldToNormalMap('ceramic_blue_tile_normal', heights, size, 2.4);
      const roughnessMap = this.arrayToLinearDataMap('ceramic_blue_tile_rough', rough, size);
      base = { map, normalMap, roughnessMap };
      this.pbrSetCache.set(baseKey, base);
    }

    if (repeatX === 1 && repeatY === 1) return base;
    return this.clonePBRSet(base, repeatX, repeatY);
  }
}
