/**
 * SkyHorizon V2.0: Realistic Multi-Scattering Atmospheric Sky Shader, Volumetric Cloud Deck,
 * Valley Mist Ribbons, Illuminated Asia Park Sun Wheel & Fractal 3D Đà Nẵng Mountain Ranges:
 * - Bán đảo Sơn Trà (Fractal multi-ridge peninsula + Telecom Radar Towers + Chùa Linh Ứng Lady Buddha)
 * - Dãy Trường Sơn & Đèo Hải Vân (Fractal western mountain range + clinging valley mist)
 * - Ngũ Hành Sơn (5 sculpted limestone karst peaks with cliff facets & canopy crowns)
 * - Vòng Quay Mặt Trời (Glowing Sun Wheel Ferris wheel on the southern horizon)
 */
import * as THREE from 'three';
import { TimeOfDay, WeatherCondition } from '../types/game';

export interface SkyPalette {
  zenith: THREE.Color;
  upperMid: THREE.Color;
  horizon: THREE.Color;
  sunGlow: THREE.Color;
  cloudLit: THREE.Color;
  cloudShadow: THREE.Color;
  orbColor: THREE.Color;
  mountainTint: THREE.Color;
  mistColor: THREE.Color;
  starOpacity: number;
}

export class SkyHorizon {
  public mesh: THREE.Group;

  private skyUniforms: {
    uZenithColor: { value: THREE.Color };
    uUpperMidColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunGlowColor: { value: THREE.Color };
    uCloudLitColor: { value: THREE.Color };
    uCloudShadowColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uTime: { value: number };
    uCloudDensity: { value: number };
  };

  private celestialOrb: THREE.Group;
  private orbCoreMat: THREE.MeshBasicMaterial;
  private orbHaloMat: THREE.MeshBasicMaterial;

  private starPoints: THREE.Points;
  private starMaterial: THREE.PointsMaterial;

  private mistRibbons: { mesh: THREE.Mesh; baseX: number; speed: number; phase: number }[] = [];
  private mistMat: THREE.MeshBasicMaterial;
  private mountainMat: THREE.MeshStandardMaterial;
  private ladyBuddhaMat: THREE.MeshStandardMaterial;
  private towerBeaconMats: THREE.MeshBasicMaterial[] = [];

  // Asia Park Sun Wheel (Vòng Quay Mặt Trời)
  private sunWheelRotor: THREE.Group | null = null;
  private sunWheelNeonMats: THREE.MeshStandardMaterial[] = [];

  public readonly palettes: Record<TimeOfDay, SkyPalette> = {
    morning: {
      zenith: new THREE.Color(0x0369a1),
      upperMid: new THREE.Color(0x38bdf8),
      horizon: new THREE.Color(0xfef3c7),
      sunGlow: new THREE.Color(0xfde68a),
      cloudLit: new THREE.Color(0xffffff),
      cloudShadow: new THREE.Color(0x94a3b8),
      orbColor: new THREE.Color(0xfffbeb),
      mountainTint: new THREE.Color(0x284e4a),
      mistColor: new THREE.Color(0xe0f2fe),
      starOpacity: 0.0,
    },
    noon: {
      zenith: new THREE.Color(0x075985),
      upperMid: new THREE.Color(0x0ea5e9),
      horizon: new THREE.Color(0xbae6fd),
      sunGlow: new THREE.Color(0xe0f2fe),
      cloudLit: new THREE.Color(0xffffff),
      cloudShadow: new THREE.Color(0x93c5fd),
      orbColor: new THREE.Color(0xffffff),
      mountainTint: new THREE.Color(0x224c3d),
      mistColor: new THREE.Color(0xdbeafe),
      starOpacity: 0.0,
    },
    // Golden-Hour Twilight matching the 4 Đà Nẵng reference images:
    // Deep cobalt-violet zenith -> rose-lavender mid-sky -> soft amber horizon & localized golden sun!
    sunset: {
      zenith: new THREE.Color(0x1b3160),
      upperMid: new THREE.Color(0x5b507a),
      horizon: new THREE.Color(0xe88d67),
      sunGlow: new THREE.Color(0xffb74d),
      cloudLit: new THREE.Color(0xffb482),
      cloudShadow: new THREE.Color(0x433d60),
      orbColor: new THREE.Color(0xfff3c4),
      mountainTint: new THREE.Color(0x223042),
      mistColor: new THREE.Color(0x8e9aaf),
      starOpacity: 0.14,
    },
    night: {
      zenith: new THREE.Color(0x030712),
      upperMid: new THREE.Color(0x0b162c),
      horizon: new THREE.Color(0x172554),
      sunGlow: new THREE.Color(0x38bdf8),
      cloudLit: new THREE.Color(0x1e293b),
      cloudShadow: new THREE.Color(0x090d16),
      orbColor: new THREE.Color(0xf8fafc),
      mountainTint: new THREE.Color(0x0b1320),
      mistColor: new THREE.Color(0x1e293b),
      starOpacity: 0.92,
    },
  };

  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.name = 'SkyHorizonV2';

    const init = this.palettes.sunset;

    // 1. MULTI-SCATTERING ATMOSPHERIC SKY & FBM VOLUMETRIC CLOUD DOME SHADER
    this.skyUniforms = {
      uZenithColor: { value: init.zenith.clone() },
      uUpperMidColor: { value: init.upperMid.clone() },
      uHorizonColor: { value: init.horizon.clone() },
      uSunGlowColor: { value: init.sunGlow.clone() },
      uCloudLitColor: { value: init.cloudLit.clone() },
      uCloudShadowColor: { value: init.cloudShadow.clone() },
      uSunDir: { value: new THREE.Vector3(-0.92, 0.18, 0.34).normalize() },
      uTime: { value: 0 },
      uCloudDensity: { value: 0.54 },
    };

    const skyGeo = new THREE.SphereGeometry(860, 48, 32);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uZenithColor;
        uniform vec3 uUpperMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunGlowColor;
        uniform vec3 uCloudLitColor;
        uniform vec3 uCloudShadowColor;
        uniform vec3 uSunDir;
        uniform float uTime;
        uniform float uCloudDensity;
        varying vec3 vWorldDir;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.52;
          mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
          for (int i = 0; i < 5; i++) {
            v += a * noise(p);
            p = rot * p * 2.06 + vec2(17.3, 9.2);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);

          // Multi-stop atmospheric Rayleigh gradient (keeps upper sky crisp blue-indigo!)
          vec3 sky = mix(uHorizonColor, uUpperMidColor, smoothstep(0.0, 0.24, h));
          sky = mix(sky, uZenithColor, smoothstep(0.20, 0.78, h));

          // Directional Mie scattering halo concentrated around the sun azimuth
          float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
          float mieWide = pow(sunAmt, 4.0) * (1.0 - smoothstep(0.0, 0.55, h));
          float mieTight = pow(sunAmt, 28.0) * 0.65;
          sky += uSunGlowColor * (mieWide * 0.42 + mieTight * 0.48);

          // Perspective-projected FBM Cumulus / Altocumulus Cloud Deck
          if (dir.y > 0.015) {
            vec2 cloudUv = dir.xz / (dir.y + 0.19) * 1.45;
            vec2 wind = vec2(uTime * 0.008, uTime * 0.003);
            float n1 = fbm(cloudUv + wind);
            float n2 = fbm(cloudUv * 2.3 - wind * 1.4 + n1 * 0.45);
            float cloudShape = n1 * 0.68 + n2 * 0.32;

            float threshold = 1.0 - uCloudDensity;
            float cloudMask = smoothstep(threshold - 0.14, threshold + 0.24, cloudShape);
            // Fade clouds smoothly near horizon to blend into mountain mist
            cloudMask *= smoothstep(0.015, 0.14, dir.y) * (1.0 - smoothstep(0.75, 0.98, dir.y) * 0.35);

            // Sample slightly toward sun for silver/golden cloud rim lighting
            vec2 sunStep = normalize(uSunDir.xz + vec2(0.0001)) * 0.08;
            float nSun = fbm(cloudUv + wind + sunStep);
            float rimLight = clamp((cloudShape - nSun) * 3.2 + 0.45, 0.0, 1.0);
            float forwardScatter = pow(sunAmt, 6.0) * 0.55;

            vec3 cloudCol = mix(uCloudShadowColor, uCloudLitColor, clamp(rimLight * 0.78 + forwardScatter, 0.0, 1.0));
            cloudCol += uSunGlowColor * forwardScatter * (1.0 - cloudShape * 0.4) * 0.45;

            sky = mix(sky, cloudCol, cloudMask * 0.88);
          }

          gl_FragColor = vec4(sky, 1.0);
        }
      `,
    });

    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    skyDome.renderOrder = -20;
    this.mesh.add(skyDome);

    // 2. CELESTIAL ORB (CRISP SOLAR DISK / MOON)
    this.celestialOrb = new THREE.Group();
    this.orbCoreMat = new THREE.MeshBasicMaterial({
      color: init.orbColor.clone(),
      fog: false,
    });
    this.orbHaloMat = new THREE.MeshBasicMaterial({
      color: init.sunGlow.clone(),
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      fog: false,
    });
    const core = new THREE.Mesh(new THREE.SphereGeometry(9.5, 24, 24), this.orbCoreMat);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(24, 24, 24), this.orbHaloMat);
    this.celestialOrb.add(core, halo);
    this.mesh.add(this.celestialOrb);

    // 3. TWINKLING STARFIELD
    const starCount = 650;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 29432.1234;
      const u = s1 - Math.floor(s1);
      const v = s2 - Math.floor(s2);
      const theta = u * Math.PI * 2;
      const phi = Math.acos(0.14 + v * 0.86);
      const r = 790;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    this.starMaterial = new THREE.PointsMaterial({
      color: 0xfef9c3,
      size: 1.6,
      sizeAttenuation: true,
      transparent: true,
      opacity: init.starOpacity,
      depthWrite: false,
      fog: false,
    });
    this.starPoints = new THREE.Points(starGeo, this.starMaterial);
    this.mesh.add(this.starPoints);

    // 4. NATURAL FRACTAL MOUNTAIN TERRAIN & VALLEY MIST MATERIALS
    this.mountainMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.93,
      metalness: 0.02,
    });

    this.ladyBuddhaMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xfef3c7,
      emissiveIntensity: 0.35,
      roughness: 0.3,
    });

    this.mistMat = new THREE.MeshBasicMaterial({
      map: this.createSoftMistTexture(),
      color: init.mistColor.clone(),
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: true,
    });

    this.buildDaNangFractalGeography();
    this.buildSunWheelFerrisLandmark();
  }

  private createSoftMistTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 128);

    const puffs = [
      { x: 64, y: 68, rx: 56, ry: 34, a: 0.55 },
      { x: 128, y: 60, rx: 78, ry: 42, a: 0.72 },
      { x: 192, y: 70, rx: 58, ry: 32, a: 0.52 },
      { x: 105, y: 76, rx: 64, ry: 28, a: 0.48 },
    ];
    for (const p of puffs) {
      const grad = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.rx);
      grad.addColorStop(0, `rgba(255,255,255,${p.a})`);
      grad.addColorStop(0.55, `rgba(248,250,252,${p.a * 0.45})`);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(1, p.ry / p.rx);
      ctx.translate(-p.x, -p.y);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private hash2D(x: number, z: number): number {
    const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  private smoothNoise(x: number, z: number): number {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uz = fz * fz * (3 - 2 * fz);
    const a = this.hash2D(ix, iz);
    const b = this.hash2D(ix + 1, iz);
    const c = this.hash2D(ix, iz + 1);
    const d = this.hash2D(ix + 1, iz + 1);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }

  private ridgedFbm(x: number, z: number): number {
    let sum = 0;
    let amp = 0.55;
    let freq = 1.0;
    for (let i = 0; i < 4; i++) {
      const n = this.smoothNoise(x * freq, z * freq);
      const ridge = 1.0 - Math.abs(n * 2.0 - 1.0);
      sum += ridge * ridge * amp;
      freq *= 2.12;
      amp *= 0.48;
    }
    return sum;
  }

  /**
   * Builds a natural multi-ridge fractal 3D mountain range (eliminating primitive ConeGeometry)
   */
  private createFractalMountainRange(
    centerX: number,
    centerZ: number,
    widthX: number,
    depthZ: number,
    maxHeight: number,
    rotY: number,
    seed: number,
    segsX: number = 56,
    segsZ: number = 32
  ): { mesh: THREE.Mesh; peakWorldPos: THREE.Vector3; secondPeakWorldPos: THREE.Vector3 } {
    const geo = new THREE.PlaneGeometry(widthX, depthZ, segsX, segsZ);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const lowCol = new THREE.Color(0x163429); // Lush tropical jungle base
    const midCol = new THREE.Color(0x1f423b); // Deep forest slope
    const highCol = new THREE.Color(0x2f4858); // Misty granite ridge
    const tmpCol = new THREE.Color();

    let bestH1 = -1;
    const peak1 = new THREE.Vector3();
    let bestH2 = -1;
    const peak2 = new THREE.Vector3();

    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const lz = pos.getZ(i);
      const nx = lx / (widthX * 0.5);
      const nz = lz / (depthZ * 0.5);

      // Natural elliptical mountain massif envelope (zero sharp flat cutoff!)
      const radial = Math.max(0, 1.0 - (nx * nx * 0.85 + nz * nz * 0.95));
      const envelope = Math.pow(radial, 1.35);

      // Multi-peak spine undulation + fractal ridged valleys/spurs
      const spine =
        0.65 +
        0.35 * Math.cos(nx * 2.6 + seed) +
        0.22 * Math.sin(nx * 5.1 - nz * 1.8 + seed * 1.7);
      const fbm = this.ridgedFbm(lx * 0.014 + seed * 7.3, lz * 0.014 + seed * 3.9);

      const h = Math.max(0, envelope * spine * (0.42 + fbm * 0.82) * maxHeight);
      pos.setY(i, h);

      if (h > bestH1) {
        bestH1 = h;
        peak1.set(lx, h, lz);
      } else if (h > bestH2 && Math.abs(lx - peak1.x) > widthX * 0.18) {
        bestH2 = h;
        peak2.set(lx, h, lz);
      }

      const hNorm = Math.min(1, h / (maxHeight * 0.85));
      if (hNorm < 0.5) {
        tmpCol.copy(lowCol).lerp(midCol, hNorm * 2.0);
      } else {
        tmpCol.copy(midCol).lerp(highCol, (hNorm - 0.5) * 2.0);
      }
      colors[i * 3] = tmpCol.r;
      colors[i * 3 + 1] = tmpCol.g;
      colors[i * 3 + 2] = tmpCol.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, this.mountainMat);
    mesh.position.set(centerX, 0.5, centerZ);
    mesh.rotation.y = rotY;
    this.mesh.add(mesh);

    mesh.updateMatrixWorld();
    const peakWorldPos = peak1.applyMatrix4(mesh.matrixWorld);
    const secondPeakWorldPos = peak2.applyMatrix4(mesh.matrixWorld);

    return { mesh, peakWorldPos, secondPeakWorldPos };
  }

  /**
   * Builds iconic Sơn Trà / Hải Vân summit telecommunication & radar towers (visible in reference shots)
   */
  private addSummitTelecomTower(pos: THREE.Vector3, height: number = 18) {
    const tower = new THREE.Group();
    tower.position.copy(pos);

    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.7,
      roughness: 0.35,
    });
    const redBandMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.5,
    });

    // Lattice tapered spire
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.35, height * 0.65, 6), steelMat);
    lower.position.y = height * 0.325;
    tower.add(lower);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.45, height * 0.45, 6), redBandMat);
    upper.position.y = height * 0.82;
    tower.add(upper);

    // Microwave dish rings
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.3, 8), steelMat);
    dish.position.y = height * 0.58;
    tower.add(dish);

    // Aviation red warning beacon at tip
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff3b30, fog: false });
    this.towerBeaconMats.push(beaconMat);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 8), beaconMat);
    beacon.position.y = height * 1.06;
    tower.add(beacon);

    this.mesh.add(tower);
  }

  private addValleyMistRibbon(x: number, y: number, z: number, width: number, height: number, rotY: number, phase: number) {
    const geo = new THREE.PlaneGeometry(width, height);
    const ribbon = new THREE.Mesh(geo, this.mistMat);
    ribbon.position.set(x, y, z);
    ribbon.rotation.y = rotY;
    ribbon.renderOrder = 2;
    this.mesh.add(ribbon);
    this.mistRibbons.push({ mesh: ribbon, baseX: x, speed: 0.8 + (phase % 0.7), phase });
  }

  private buildDaNangFractalGeography() {
    // A. BÁN ĐẢO SƠN TRÀ (Sweeping North-East Peninsula & Monkey Mountain Range)
    const sonTraMain = this.createFractalMountainRange(225, 315, 390, 185, 96, -0.18, 1.4, 64, 36);
    const sonTraHeadland = this.createFractalMountainRange(375, 255, 240, 165, 82, -0.55, 2.8, 48, 28);
    // North-Central bay ridge connecting Sơn Trà toward Hải Vân across Đà Nẵng Bay
    const bayNorthRidge = this.createFractalMountainRange(-35, 345, 340, 160, 78, 0.08, 4.1, 52, 28);

    // Summit radar & TV broadcast towers on Sơn Trà (matches the reference sunset skyline!)
    this.addSummitTelecomTower(sonTraMain.peakWorldPos, 21);
    this.addSummitTelecomTower(sonTraMain.secondPeakWorldPos, 17);
    this.addSummitTelecomTower(sonTraHeadland.peakWorldPos, 16);
    this.addSummitTelecomTower(bayNorthRidge.peakWorldPos, 18);

    // Clinging valley cloud/mist ribbons along Sơn Trà slopes
    this.addValleyMistRibbon(195, 34, 255, 195, 34, -0.15, 0.4);
    this.addValleyMistRibbon(295, 42, 238, 175, 30, -0.35, 1.7);
    this.addValleyMistRibbon(-25, 32, 285, 210, 32, 0.05, 2.9);

    // Sculpted Chùa Linh Ứng Lady Buddha Statue (Tượng Phật Bà Quan Âm 67m) overlooking Mỹ Khê Bay
    const buddhaGroup = new THREE.Group();
    buddhaGroup.position.set(292, 20, 238);
    buddhaGroup.rotation.y = -0.55;
    buddhaGroup.scale.setScalar(1.42);

    const lotusBase = new THREE.Mesh(new THREE.LatheGeometry([
      new THREE.Vector2(0, 0),
      new THREE.Vector2(4.4, 0.4),
      new THREE.Vector2(3.8, 1.8),
      new THREE.Vector2(4.2, 2.8),
      new THREE.Vector2(2.8, 3.4),
    ], 16), this.ladyBuddhaMat);
    buddhaGroup.add(lotusBase);

    const robeProfile = [
      new THREE.Vector2(2.5, 3.4),
      new THREE.Vector2(2.1, 6.8),
      new THREE.Vector2(1.65, 10.5),
      new THREE.Vector2(1.25, 13.6),
      new THREE.Vector2(0.55, 14.8),
    ];
    const robeMesh = new THREE.Mesh(new THREE.LatheGeometry(robeProfile, 16), this.ladyBuddhaMat);
    buddhaGroup.add(robeMesh);

    const head = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 14), this.ladyBuddhaMat);
    head.position.y = 15.8;
    buddhaGroup.add(head);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.65, 0.9, 10), this.ladyBuddhaMat);
    crown.position.y = 16.9;
    buddhaGroup.add(crown);

    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.12, 8, 24), this.ladyBuddhaMat);
    haloRing.position.set(0, 15.8, -0.35);
    buddhaGroup.add(haloRing);
    this.mesh.add(buddhaGroup);

    // B. DÃY TRƯỜNG SƠN & ĐÈO HẢI VÂN (Western & North-Western Mountain Backdrop behind Cầu Rồng!)
    const truongSonCentral = this.createFractalMountainRange(-355, -20, 220, 460, 98, Math.PI * 0.5, 5.6, 64, 34);
    const haiVanPass = this.createFractalMountainRange(-275, 285, 290, 185, 88, 0.42, 7.2, 52, 30);
    this.addSummitTelecomTower(truongSonCentral.peakWorldPos, 20);
    this.addSummitTelecomTower(truongSonCentral.secondPeakWorldPos, 16);
    this.addSummitTelecomTower(haiVanPass.peakWorldPos, 17);

    // Clinging valley mist ribbons on Western mountains (visible behind Dragon Bridge at sunset!)
    this.addValleyMistRibbon(-275, 34, -45, 220, 34, Math.PI * 0.48, 1.1);
    this.addValleyMistRibbon(-265, 40, 85, 200, 32, Math.PI * 0.44, 2.3);
    this.addValleyMistRibbon(-215, 32, 225, 185, 28, 0.45, 3.6);

    // C. NGŨ HÀNH SƠN (5 Sculpted Limestone Karst Marble Mountains in the South-East)
    const marbleConfigs = [
      { x: 215, z: -265, rx: 38, rz: 32, h: 56, seed: 9.1 },  // Thủy Sơn
      { x: 262, z: -278, rx: 32, rz: 28, h: 46, seed: 10.4 }, // Mộc Sơn
      { x: 178, z: -282, rx: 30, rz: 26, h: 40, seed: 11.8 }, // Hỏa Sơn
      { x: 238, z: -305, rx: 34, rz: 30, h: 48, seed: 13.2 }, // Kim Sơn
      { x: 288, z: -256, rx: 28, rz: 26, h: 38, seed: 14.7 }, // Thổ Sơn
    ];
    for (const mk of marbleConfigs) {
      this.createFractalMountainRange(mk.x, mk.z, mk.rx * 2.2, mk.rz * 2.2, mk.h, mk.seed * 0.4, mk.seed, 24, 24);
    }
    this.addValleyMistRibbon(225, 22, -245, 165, 24, -0.2, 4.2);
  }

  /**
   * Builds Đà Nẵng's famous Asia Park "Sun Wheel" (Vòng Quay Mặt Trời) on the Southern skyline
   */
  private buildSunWheelFerrisLandmark() {
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(108, 3.0, -242);
    wheelGroup.rotation.y = 0.35;

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.75,
      roughness: 0.3,
    });

    const hubHeight = 36;
    const radius = 27;

    // 4 A-frame support legs straddling base
    [-1, 1].forEach((sideZ) => {
      [-1, 1].forEach((sideX) => {
        const legStart = new THREE.Vector3(sideX * 14, 0, sideZ * 5.5);
        const legEnd = new THREE.Vector3(0, hubHeight, sideZ * 1.8);
        const curve = new THREE.LineCurve3(legStart, legEnd);
        const leg = new THREE.Mesh(new THREE.TubeGeometry(curve, 2, 0.55, 6, false), frameMat);
        wheelGroup.add(leg);
      });
    });

    // Rotating wheel rim, spokes & LED neon rings
    this.sunWheelRotor = new THREE.Group();
    this.sunWheelRotor.position.set(0, hubHeight, 0);

    const outerNeonMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xf43f5e,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });
    const innerNeonMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.1,
      roughness: 0.2,
    });
    const hubNeonMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.3,
      roughness: 0.2,
    });
    this.sunWheelNeonMats.push(outerNeonMat, innerNeonMat, hubNeonMat);

    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.55, 8, 48), outerNeonMat);
    const innerRim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.76, 0.38, 8, 40), innerNeonMat);
    const centerHub = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 4.2, 16), hubNeonMat);
    centerHub.rotation.x = Math.PI / 2;
    this.sunWheelRotor.add(outerRim, innerRim, centerHub);

    // 20 radial spokes + gondola capsules
    const spokeCount = 20;
    for (let i = 0; i < spokeCount; i++) {
      const a = (i / spokeCount) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, radius, 5), frameMat);
      spoke.position.set(Math.cos(a) * (radius * 0.5), Math.sin(a) * (radius * 0.5), 0);
      spoke.rotation.z = a - Math.PI / 2;
      this.sunWheelRotor.add(spoke);

      const gondola = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 8, 8),
        i % 2 === 0 ? outerNeonMat : hubNeonMat
      );
      gondola.position.set(Math.cos(a) * (radius + 0.8), Math.sin(a) * (radius + 0.8), 0);
      this.sunWheelRotor.add(gondola);
    }

    wheelGroup.add(this.sunWheelRotor);
    this.mesh.add(wheelGroup);
  }

  public updateAtmosphere(
    zenith: THREE.Color,
    upperMid: THREE.Color,
    horizon: THREE.Color,
    sunGlow: THREE.Color,
    cloudLit: THREE.Color,
    cloudShadow: THREE.Color,
    orbColor: THREE.Color,
    mistColor: THREE.Color,
    starOpacity: number,
    cloudDensity: number,
    sunElevation: number,
    sunAzimuth: number,
    isNightOrSunset: boolean
  ) {
    this.skyUniforms.uZenithColor.value.copy(zenith);
    this.skyUniforms.uUpperMidColor.value.copy(upperMid);
    this.skyUniforms.uHorizonColor.value.copy(horizon);
    this.skyUniforms.uSunGlowColor.value.copy(sunGlow);
    this.skyUniforms.uCloudLitColor.value.copy(cloudLit);
    this.skyUniforms.uCloudShadowColor.value.copy(cloudShadow);
    this.skyUniforms.uCloudDensity.value = cloudDensity;

    this.orbCoreMat.color.copy(orbColor);
    this.orbHaloMat.color.copy(sunGlow);
    this.orbHaloMat.opacity = cloudDensity > 0.72 ? 0.08 : isNightOrSunset ? 0.36 : 0.24;
    this.celestialOrb.visible = cloudDensity < 0.82;

    this.mistMat.color.copy(mistColor);
    this.mistMat.opacity = 0.28 + cloudDensity * 0.26;
    this.starMaterial.opacity = starOpacity * Math.max(0, 1.0 - cloudDensity * 1.1);
    this.ladyBuddhaMat.emissiveIntensity = isNightOrSunset ? 0.72 : 0.12;

    const neonIntensity = isNightOrSunset ? 1.35 : 0.15;
    for (const nm of this.sunWheelNeonMats) {
      nm.emissiveIntensity = neonIntensity;
    }

    const orbElevation = sunElevation < 0 ? 0.48 : Math.max(0.085, sunElevation);
    const orbAzimuth = sunElevation < 0 ? 0.85 : sunAzimuth;
    const cosE = Math.cos(orbElevation);
    const sinE = Math.sin(orbElevation);

    this.skyUniforms.uSunDir.value.set(
      Math.sin(orbAzimuth) * cosE,
      sinE,
      Math.cos(orbAzimuth) * cosE
    ).normalize();

    const dist = 730;
    this.celestialOrb.position.copy(this.skyUniforms.uSunDir.value).multiplyScalar(dist);
  }

  public getPalette(time: TimeOfDay, condition: WeatherCondition): SkyPalette & { cloudDensity: number } {
    const base = this.palettes[time];
    if (condition === 'clear') {
      return {
        ...base,
        cloudDensity: time === 'sunset' ? 0.56 : 0.36,
      };
    }

    const overcastFactor = condition === 'rain' ? 0.72 : 0.42;
    const greyZenith = new THREE.Color(time === 'night' ? 0x090f1d : 0x334155);
    const greyMid = new THREE.Color(time === 'night' ? 0x111827 : 0x475569);
    const greyHorizon = new THREE.Color(time === 'night' ? 0x1e293b : 0x64748b);

    return {
      zenith: base.zenith.clone().lerp(greyZenith, overcastFactor),
      upperMid: base.upperMid.clone().lerp(greyMid, overcastFactor),
      horizon: base.horizon.clone().lerp(greyHorizon, overcastFactor),
      sunGlow: base.sunGlow.clone().lerp(greyHorizon, overcastFactor * 0.75),
      cloudLit: base.cloudLit.clone().lerp(new THREE.Color(0x94a3b8), overcastFactor * 0.65),
      cloudShadow: base.cloudShadow.clone().lerp(new THREE.Color(0x1e293b), overcastFactor * 0.7),
      orbColor: base.orbColor.clone(),
      mountainTint: base.mountainTint.clone(),
      mistColor: base.mistColor.clone().lerp(new THREE.Color(0x94a3b8), overcastFactor * 0.5),
      starOpacity: base.starOpacity * (1 - overcastFactor),
      cloudDensity: condition === 'rain' ? 0.88 : 0.72,
    };
  }

  public update(dt: number) {
    this.skyUniforms.uTime.value += dt;

    // Gentle valley mist drift along Sơn Trà & Hải Vân mountains
    const t = this.skyUniforms.uTime.value;
    for (let i = 0; i < this.mistRibbons.length; i++) {
      const m = this.mistRibbons[i];
      m.mesh.position.x = m.baseX + Math.sin(t * 0.08 * m.speed + m.phase) * 14;
    }

    // Slow majestic rotation of Asia Park Sun Wheel
    if (this.sunWheelRotor) {
      this.sunWheelRotor.rotation.z += dt * 0.09;
    }

    // Blinking red aviation warning beacons on Sơn Trà & Hải Vân towers
    const blink = Math.sin(t * 3.2) > 0.15 ? 1.0 : 0.25;
    for (let i = 0; i < this.towerBeaconMats.length; i++) {
      this.towerBeaconMats[i].color.setRGB(blink, 0.12 * blink, 0.08 * blink);
    }

    if (this.starMaterial.opacity > 0.01) {
      this.starPoints.rotation.y += dt * 0.006;
    }
  }
}
