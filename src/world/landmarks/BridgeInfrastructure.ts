/**
 * BridgeInfrastructure.ts
 * Shared real-world Đà Nẵng bridge engineering module:
 * 1. Grade-separated overpass elevation curve (`computeBridgeDeckY` / `computeBridgeSlopeDyDx`)
 *    clearing Đường Bạch Đằng (X = -85..-71) and Đường Trần Hưng Đạo (X = +71..+85) with a >= 3.65m
 *    vertical headroom underpass (`gầm chui`) before sloping smoothly down to inland boulevards at X = ±124m.
 * 2. Exact Walkable Helical Spiral Pedestrian Staircases (`thang xoắn đi bộ trụ tròn ốp gạch xanh dương` — Image 7)
 *    connecting the riverside plazas (Y = 3.0m) directly to the elevated bridge sidewalks at X = ±58.0m.
 * 3. Standardized Overpass Concrete Portal Frames (`cổng gầm chui`) + Solid Granite Approach Ramps (`mố cầu dẫn`)
 *    with landscaped green median strips (`dải cây xanh giữa đường dẫn` — Image 7).
 */
import * as THREE from 'three';
import { TextureGenerator } from '../textures/TextureGenerator';

export const BRIDGE_SPAN_HALF_X = 124.0;
export const OVERPASS_PORTAL_X = 86.0;
export const OVERPASS_KNEE_Y = 7.68;
export const CITY_GROUND_Y = 3.0;
export const SPIRAL_STAIR_X = 58.0;

export const DRAGON_BRIDGE_CROWN_Y = 9.8;
export const DRAGON_BRIDGE_HALF_W = 8.8;

export const HAN_BRIDGE_CENTER_Z = 135.0;
export const HAN_BRIDGE_CROWN_Y = 9.2;
export const HAN_BRIDGE_HALF_W = 7.6;
export const HAN_BRIDGE_SWING_HALF_X = 38.4;

export const TRAN_THI_LY_CENTER_Z = -155.0;
export const TRAN_THI_LY_CROWN_Y = 9.0;
export const TRAN_THI_LY_HALF_W = 7.6;

/**
 * Piecewise C1-smooth grade-separated bridge deck elevation Y(x):
 * - Over river, riverside plazas, and Bạch Đằng / Trần Hưng Đạo avenues (|x| <= 86.0m):
 *   Gentle parabolic arch from Y = crownY at x = 0 to Y = 7.68m at |x| = 86.0m.
 *   (Gives ~3.65m-4.25m clear soffit headroom above Y = 3.0m avenues!)
 * - Over inland granite approach ramps (86.0m < |x| <= 124.0m):
 *   Smooth Hermite/cosine transition from Y = 7.68m down to city street grade Y = 3.00m at |x| = 124.0m.
 */
export function computeBridgeDeckY(x: number, crownY: number): number {
  const ax = Math.abs(x);
  if (ax >= BRIDGE_SPAN_HALF_X) {
    return CITY_GROUND_Y;
  }
  if (ax <= OVERPASS_PORTAL_X) {
    const u = ax / OVERPASS_PORTAL_X;
    return OVERPASS_KNEE_Y + (crownY - OVERPASS_KNEE_Y) * (1 - u * u);
  }
  const t = (ax - OVERPASS_PORTAL_X) / (BRIDGE_SPAN_HALF_X - OVERPASS_PORTAL_X);
  const smooth = 0.5 * (1 + Math.cos(Math.PI * t));
  return CITY_GROUND_Y + (OVERPASS_KNEE_Y - CITY_GROUND_Y) * smooth;
}

/**
 * Analytical derivative dY/dX for orienting vehicles, lamp posts, stay-cable anchors, and parapet posts
 */
export function computeBridgeSlopeDyDx(x: number, crownY: number): number {
  const ax = Math.abs(x);
  const sign = x >= 0 ? 1 : -1;
  if (ax >= BRIDGE_SPAN_HALF_X || ax < 1e-4) return 0;

  if (ax <= OVERPASS_PORTAL_X) {
    return (-2 * (crownY - OVERPASS_KNEE_Y) * x) / (OVERPASS_PORTAL_X * OVERPASS_PORTAL_X);
  }
  const rampLen = BRIDGE_SPAN_HALF_X - OVERPASS_PORTAL_X;
  const t = (ax - OVERPASS_PORTAL_X) / rampLen;
  const dSmoothDt = -0.5 * Math.PI * Math.sin(Math.PI * t);
  return sign * ((OVERPASS_KNEE_Y - CITY_GROUND_Y) * dSmoothDt) / rampLen;
}

export interface SpiralStairSpec {
  id: string;
  bridgeCenterZ: number;
  bridgeHalfW: number;
  crownY: number;
  cx: number;
  cz: number;
  /** +1 if stair is on +Z flank of bridge, -1 if on -Z flank */
  flankSign: 1 | -1;
  innerRadius: number;
  outerRadius: number;
  bottomY: number;
  topY: number;
  /** Angle (atan2(z - cz, x - cx)) pointing straight from stair core toward the bridge sidewalk */
  bridgeFacingAngle: number;
  /** +1 counter-clockwise climb, -1 clockwise climb */
  turnDir: 1 | -1;
  deckStyle: 'terracotta' | 'granite';
}

function createBridgeSpiralSpecs(
  prefix: string,
  bridgeCenterZ: number,
  bridgeHalfW: number,
  crownY: number,
  deckStyle: 'terracotta' | 'granite'
): SpiralStairSpec[] {
  const specs: SpiralStairSpec[] = [];
  const coreOffsetFromBridgeEdge = 3.15;
  const innerRadius = 1.05;
  const outerRadius = 3.05;
  const topY = computeBridgeDeckY(SPIRAL_STAIR_X, crownY) + 0.15;

  const banks: Array<-1 | 1> = [-1, 1];
  const flanks: Array<-1 | 1> = [-1, 1];

  for (const bankSign of banks) {
    const cx = bankSign * SPIRAL_STAIR_X;
    for (const flankSign of flanks) {
      const cz = bridgeCenterZ + flankSign * (bridgeHalfW + coreOffsetFromBridgeEdge);
      // Vector from stair core (cx, cz) back to bridge sidewalk edge (cx, bridgeCenterZ + flankSign * bridgeHalfW):
      // dz = -flankSign * coreOffsetFromBridgeEdge -> angle is -PI/2 when flankSign=+1, +PI/2 when flankSign=-1
      const bridgeFacingAngle = flankSign === 1 ? -Math.PI / 2 : Math.PI / 2;
      // Choose turnDir so bottom entrance faces toward the riverside plaza (toward river X=0) for intuitive access!
      const turnDir: 1 | -1 = (bankSign * flankSign > 0 ? 1 : -1) as 1 | -1;

      specs.push({
        id: `${prefix}_${bankSign > 0 ? 'E' : 'W'}_${flankSign > 0 ? 'N' : 'S'}`,
        bridgeCenterZ,
        bridgeHalfW,
        crownY,
        cx,
        cz,
        flankSign,
        innerRadius,
        outerRadius,
        bottomY: CITY_GROUND_Y + 0.04,
        topY,
        bridgeFacingAngle,
        turnDir,
        deckStyle,
      });
    }
  }
  return specs;
}

export const ALL_SPIRAL_STAIRS: SpiralStairSpec[] = [
  ...createBridgeSpiralSpecs(
    'dragon_stair',
    0,
    DRAGON_BRIDGE_HALF_W,
    DRAGON_BRIDGE_CROWN_Y,
    'terracotta'
  ),
  ...createBridgeSpiralSpecs(
    'han_stair',
    HAN_BRIDGE_CENTER_Z,
    HAN_BRIDGE_HALF_W,
    HAN_BRIDGE_CROWN_Y,
    'granite'
  ),
  ...createBridgeSpiralSpecs(
    'ttl_stair',
    TRAN_THI_LY_CENTER_Z,
    TRAN_THI_LY_HALF_W,
    TRAN_THI_LY_CROWN_Y,
    'granite'
  ),
];

const BALCONY_HALF_SECTOR = 0.42; // ~24 deg each side = 48 deg upper landing sector
const HELIX_ARC = Math.PI * 2 - BALCONY_HALF_SECTOR * 2;

function normalizePositiveAngle(rad: number): number {
  let a = rad % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a;
}

/**
 * Evaluates whether (x, z) at actor elevation `referenceY` is on one of the 12 walkable
 * helical spiral staircases (or its cantilevered sidewalk connector balcony / ground entry pad).
 * Returns exact walkable surface Y, or `null` if the actor is on normal ground/underneath.
 */
export function sampleSpiralStairElevation(
  x: number,
  z: number,
  referenceY?: number
): { y: number; spec: SpiralStairSpec; zone: 'helix' | 'balcony' | 'entry' } | null {
  if (referenceY === undefined) return null;

  for (let i = 0; i < ALL_SPIRAL_STAIRS.length; i++) {
    const s = ALL_SPIRAL_STAIRS[i];
    if (Math.abs(x - s.cx) > s.outerRadius + 1.8 || Math.abs(z - s.cz) > s.outerRadius + 2.2) {
      continue;
    }

    // 1. Check cantilevered connector bridge between bridge sidewalk edge and stair core
    const bridgeEdgeZ = s.bridgeCenterZ + s.flankSign * (s.bridgeHalfW - 0.35);
    const minConnZ = Math.min(bridgeEdgeZ, s.cz);
    const maxConnZ = Math.max(bridgeEdgeZ, s.cz);
    if (
      Math.abs(x - s.cx) <= 1.72 &&
      z >= minConnZ &&
      z <= maxConnZ &&
      Math.hypot(x - s.cx, z - s.cz) >= s.innerRadius - 0.05
    ) {
      if (Math.abs(referenceY - s.topY) <= 1.85) {
        return { y: s.topY, spec: s, zone: 'balcony' };
      }
    }

    // 2. Check circular annulus around the blue ceramic core column
    const dx = x - s.cx;
    const dz = z - s.cz;
    const r = Math.hypot(dx, dz);
    if (r < s.innerRadius - 0.08 || r > s.outerRadius + 0.35) {
      continue;
    }

    const theta = Math.atan2(dz, dx);
    // Measure angular progression `rel` in [0, 2*PI) starting from bridgeFacingAngle along `turnDir`
    const rel = normalizePositiveAngle((theta - s.bridgeFacingAngle) * s.turnDir);

    // Upper landing sector: rel in [0, BALCONY_HALF_SECTOR] or [2*PI - BALCONY_HALF_SECTOR, 2*PI)
    if (rel <= BALCONY_HALF_SECTOR || rel >= Math.PI * 2 - BALCONY_HALF_SECTOR) {
      if (Math.abs(referenceY - s.topY) <= 1.85) {
        return { y: s.topY, spec: s, zone: 'balcony' };
      }
      continue;
    }

    // Helical stair ramp: rel in (BALCONY_HALF_SECTOR, 2*PI - BALCONY_HALF_SECTOR)
    // At rel = BALCONY_HALF_SECTOR -> u = 0 (bottom entrance at Y = bottomY)
    // At rel = 2*PI - BALCONY_HALF_SECTOR -> u = 1 (arrives at upper balcony at Y = topY!)
    const u = THREE.MathUtils.clamp((rel - BALCONY_HALF_SECTOR) / HELIX_ARC, 0, 1);
    const stepCount = 28;
    // Blend 75% smooth helix + 25% subtle tactile step feel so camera never jitters
    const steppedU = Math.floor(u * stepCount) / stepCount;
    const smoothStepU = u * 0.82 + steppedU * 0.18;
    const stairY = s.bottomY + smoothStepU * (s.topY - s.bottomY);

    if (Math.abs(referenceY - stairY) <= 1.95) {
      return { y: stairY, spec: s, zone: u < 0.08 ? 'entry' : 'helix' };
    }
  }

  return null;
}

/**
 * Builds a continuous UV-mapped ribbon mesh following `computeBridgeDeckY(x, crownY) + yOffset`
 */
export function buildBridgeDeckRibbon(
  xStart: number,
  xEnd: number,
  segments: number,
  zMin: number,
  zMax: number,
  crownY: number,
  yOffset: number,
  uvRepeatLength: number = 1,
  uvRepeatWidth: number = 1
): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const pos: number[] = [];
  const uvs: number[] = [];
  const ind: number[] = [];
  const span = xEnd - xStart;

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const x = xStart + u * span;
    const y = computeBridgeDeckY(x, crownY) + yOffset;

    pos.push(x, y, zMin, x, y, zMax);
    uvs.push(0, u * uvRepeatLength, uvRepeatWidth, u * uvRepeatLength);
  }

  for (let i = 0; i < segments; i++) {
    const p = i * 2;
    ind.push(p, p + 1, p + 2, p + 1, p + 3, p + 2);
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('uv2', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(ind);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an extruded-profile box girder / fascia beam following `computeBridgeDeckY(x, crownY)`
 */
export function buildProfileExtrusionAlongBridge(
  xStart: number,
  xEnd: number,
  segments: number,
  crownY: number,
  profileYZ: Array<[number, number]>
): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const pos: number[] = [];
  const uvs: number[] = [];
  const ind: number[] = [];
  const ringLen = profileYZ.length;
  const span = xEnd - xStart;

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const x = xStart + u * span;
    const baseY = computeBridgeDeckY(x, crownY);

    for (let j = 0; j < ringLen; j++) {
      const [py, pz] = profileYZ[j];
      pos.push(x, baseY + py, pz);
      uvs.push(j / Math.max(1, ringLen - 1), u * (span / 8));
    }
  }

  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < ringLen; j++) {
      const nextJ = (j + 1) % ringLen;
      const a = i * ringLen + j;
      const b = i * ringLen + nextJ;
      const c = (i + 1) * ringLen + j;
      const d = (i + 1) * ringLen + nextJ;
      ind.push(a, c, b, b, c, d);
    }
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(ind);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the 3D Walkable Helical Spiral Staircase (`Thang xoắn đi bộ trụ ốp gạch xanh dương` — Image 7):
 * - Cylindrical cobalt/cerulean ceramic-tiled central core tower with white concrete architectural ring bands
 * - 28 beveled non-slip granite/concrete spiral treads + risers + continuous curved white concrete stringer
 * - Cantilevered curved upper landing balcony connecting seamlessly into the bridge sidewalk
 * - Brushed stainless-steel / white double tubular guardrails + vertical balusters
 */
export function buildHelicalSpiralStaircaseMesh(spec: SpiralStairSpec): THREE.Group {
  const group = new THREE.Group();
  group.name = spec.id;

  const blueTilePBR = TextureGenerator.getCeramicBlueTilePBRSet(4, 5);
  const granitePBR = TextureGenerator.clonePBRSet(TextureGenerator.getGranitePBRSet(), 2, 2);
  const terracottaPBR = TextureGenerator.getTerracottaBrickPBRSet(2, 2);

  const blueCoreMat = new THREE.MeshStandardMaterial({
    map: blueTilePBR.map,
    normalMap: blueTilePBR.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: blueTilePBR.roughnessMap,
    roughness: 0.24,
    metalness: 0.08,
  });

  const whiteConcreteMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.58,
    metalness: 0.06,
  });

  const treadMat = new THREE.MeshStandardMaterial({
    map: granitePBR.map,
    normalMap: granitePBR.normalMap,
    roughness: 0.72,
    metalness: 0.08,
    color: 0xe2e8f0,
  });

  const balconyPavingMat =
    spec.deckStyle === 'terracotta'
      ? new THREE.MeshStandardMaterial({
          map: terracottaPBR.map,
          normalMap: terracottaPBR.normalMap,
          roughnessMap: terracottaPBR.roughnessMap,
          roughness: 0.74,
          metalness: 0.05,
        })
      : treadMat;

  const stainlessRailMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.24,
    metalness: 0.84,
  });

  const darkSteelBracketMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.44,
    metalness: 0.76,
  });

  // 1. Central Cylindrical Blue-Tiled Core Column (Image 7 red square!)
  const coreBottomY = CITY_GROUND_Y - 0.1;
  const coreTopY = spec.topY + 1.18;
  const coreH = coreTopY - coreBottomY;

  const coreMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(spec.innerRadius, spec.innerRadius, coreH, 28),
    blueCoreMat
  );
  coreMesh.position.set(spec.cx, coreBottomY + coreH * 0.5, spec.cz);
  coreMesh.castShadow = true;
  coreMesh.receiveShadow = true;
  group.add(coreMesh);

  // White concrete base plinth, mid-height architectural ring band (exact match to Image 7!), and top cap cornice
  const ringHeights = [
    { y: CITY_GROUND_Y + 0.18, h: 0.36, r: spec.innerRadius + 0.12 },
    { y: (CITY_GROUND_Y + spec.topY) * 0.52, h: 0.34, r: spec.innerRadius + 0.08 },
    { y: coreTopY - 0.12, h: 0.26, r: spec.innerRadius + 0.14 },
  ];
  for (const rh of ringHeights) {
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(rh.r, rh.r, rh.h, 28),
      whiteConcreteMat
    );
    ring.position.set(spec.cx, rh.y, spec.cz);
    ring.castShadow = true;
    group.add(ring);
  }

  // 2. Cantilevered Upper Balcony Ring Sector + Connector Walkway to Bridge Sidewalk
  const bridgeEdgeZ = spec.bridgeCenterZ + spec.flankSign * (spec.bridgeHalfW - 0.18);
  const connLenZ = Math.abs(spec.cz - bridgeEdgeZ);
  const connCenterZ = (spec.cz + bridgeEdgeZ) * 0.5;
  const balconyWidthX = 3.35;
  const slabThickness = 0.28;

  // Connector slab from bridge sidewalk to stair core
  const connSlab = new THREE.Mesh(
    new THREE.BoxGeometry(balconyWidthX, slabThickness, connLenZ),
    whiteConcreteMat
  );
  connSlab.position.set(spec.cx, spec.topY - slabThickness * 0.5, connCenterZ);
  connSlab.castShadow = true;
  connSlab.receiveShadow = true;
  group.add(connSlab);

  const connPaving = new THREE.Mesh(
    new THREE.BoxGeometry(balconyWidthX - 0.24, 0.05, connLenZ + 0.15),
    balconyPavingMat
  );
  connPaving.position.set(spec.cx, spec.topY + 0.015, connCenterZ);
  connPaving.receiveShadow = true;
  group.add(connPaving);

  // Diagonal steel cantilever support struts under the upper walkway balcony
  for (const xSide of [-1.15, 1.15]) {
    const strutStart = new THREE.Vector3(
      spec.cx + xSide * 0.65,
      spec.topY - 1.85,
      spec.cz - spec.flankSign * (spec.innerRadius * 0.75)
    );
    const strutEnd = new THREE.Vector3(
      spec.cx + xSide,
      spec.topY - slabThickness,
      bridgeEdgeZ + spec.flankSign * 0.65
    );
    const strutDir = new THREE.Vector3().subVectors(strutEnd, strutStart);
    const strutLen = strutDir.length();
    const strut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.11, strutLen, 10),
      darkSteelBracketMat
    );
    strut.position.copy(strutStart).add(strutEnd).multiplyScalar(0.5);
    strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), strutDir.normalize());
    group.add(strut);
  }

  // Circular sector balcony wrapping the bridge-facing side of the core
  const sectorSegs = 10;
  for (let s = 0; s < sectorSegs; s++) {
    const f0 = -BALCONY_HALF_SECTOR + (s / sectorSegs) * (BALCONY_HALF_SECTOR * 2);
    const f1 = -BALCONY_HALF_SECTOR + ((s + 1) / sectorSegs) * (BALCONY_HALF_SECTOR * 2);
    const angMid = spec.bridgeFacingAngle + ((f0 + f1) * 0.5) * spec.turnDir;
    const midR = (spec.innerRadius + spec.outerRadius) * 0.5;
    const radialSpan = spec.outerRadius - spec.innerRadius;
    const chordW = midR * Math.abs(f1 - f0) * 1.12;

    const wedge = new THREE.Mesh(
      new THREE.BoxGeometry(radialSpan, slabThickness, chordW),
      whiteConcreteMat
    );
    wedge.position.set(
      spec.cx + Math.cos(angMid) * midR,
      spec.topY - slabThickness * 0.5,
      spec.cz + Math.sin(angMid) * midR
    );
    wedge.rotation.y = -angMid;
    wedge.castShadow = true;
    group.add(wedge);

    const topTile = new THREE.Mesh(
      new THREE.BoxGeometry(radialSpan - 0.08, 0.05, chordW * 1.02),
      balconyPavingMat
    );
    topTile.position.set(
      spec.cx + Math.cos(angMid) * midR,
      spec.topY + 0.015,
      spec.cz + Math.sin(angMid) * midR
    );
    topTile.rotation.y = -angMid;
    group.add(topTile);
  }

  // 3. 28 Helical Concrete/Granite Steps + Continuous Curved Outer Stringer Ribbon + Railings
  const stepCount = 28;
  const midR = (spec.innerRadius + spec.outerRadius) * 0.52;
  const radialW = spec.outerRadius - spec.innerRadius - 0.04;
  const outerRailPts: THREE.Vector3[] = [];
  const outerMidRailPts: THREE.Vector3[] = [];
  const innerRailPts: THREE.Vector3[] = [];
  const stringerPts: THREE.Vector3[] = [];

  for (let i = 0; i <= stepCount; i++) {
    const u = i / stepCount;
    const theta = spec.bridgeFacingAngle + (BALCONY_HALF_SECTOR + u * HELIX_ARC) * spec.turnDir;
    const stepY = spec.bottomY + u * (spec.topY - spec.bottomY);

    const ox = spec.cx + Math.cos(theta) * (spec.outerRadius - 0.08);
    const oz = spec.cz + Math.sin(theta) * (spec.outerRadius - 0.08);
    outerRailPts.push(new THREE.Vector3(ox, stepY + 1.02, oz));
    outerMidRailPts.push(new THREE.Vector3(ox, stepY + 0.54, oz));
    stringerPts.push(new THREE.Vector3(ox, stepY - 0.14, oz));

    const ix = spec.cx + Math.cos(theta) * (spec.innerRadius + 0.08);
    const iz = spec.cz + Math.sin(theta) * (spec.innerRadius + 0.08);
    innerRailPts.push(new THREE.Vector3(ix, stepY + 0.94, iz));

    if (i < stepCount) {
      const uMid = (i + 0.5) / stepCount;
      const thetaMid =
        spec.bridgeFacingAngle + (BALCONY_HALF_SECTOR + uMid * HELIX_ARC) * spec.turnDir;
      const treadY = spec.bottomY + ((i + 1) / stepCount) * (spec.topY - spec.bottomY);
      const chord = midR * (HELIX_ARC / stepCount) * 1.18;
      const riserH = (spec.topY - spec.bottomY) / stepCount + 0.14;

      const tread = new THREE.Mesh(
        new THREE.BoxGeometry(radialW, riserH, chord),
        i % 2 === 0 ? treadMat : whiteConcreteMat
      );
      tread.position.set(
        spec.cx + Math.cos(thetaMid) * midR,
        treadY - riserH * 0.5,
        spec.cz + Math.sin(thetaMid) * midR
      );
      tread.rotation.y = -thetaMid;
      tread.castShadow = true;
      tread.receiveShadow = true;
      group.add(tread);
    }

    // Vertical stainless balusters every 2 steps
    if (i % 2 === 0) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.028, 1.08, 8),
        stainlessRailMat
      );
      post.position.set(ox, stepY + 0.48, oz);
      group.add(post);
    }
  }

  // Smooth helical outer concrete fascia ribbon + double stainless handrails
  const stringerCurve = new THREE.CatmullRomCurve3(stringerPts);
  const stringerTube = new THREE.Mesh(
    new THREE.TubeGeometry(stringerCurve, 44, 0.16, 8, false),
    whiteConcreteMat
  );
  stringerTube.castShadow = true;
  group.add(stringerTube);

  const outerTopCurve = new THREE.CatmullRomCurve3(outerRailPts);
  group.add(
    new THREE.Mesh(new THREE.TubeGeometry(outerTopCurve, 44, 0.042, 8, false), stainlessRailMat)
  );

  const outerMidCurve = new THREE.CatmullRomCurve3(outerMidRailPts);
  group.add(
    new THREE.Mesh(new THREE.TubeGeometry(outerMidCurve, 44, 0.026, 8, false), stainlessRailMat)
  );

  const innerTopCurve = new THREE.CatmullRomCurve3(innerRailPts);
  group.add(
    new THREE.Mesh(new THREE.TubeGeometry(innerTopCurve, 40, 0.034, 8, false), stainlessRailMat)
  );

  // 4. Upper Connector Sidewalk Guardrails (on the side NOT joined to the spiral arrival)
  // Spiral arrives on `turnDir * (-1)` side of bridgeFacingAngle (`2*PI - BALCONY_HALF_SECTOR`),
  // while the `u = 0` side is at `+BALCONY_HALF_SECTOR` (high drop-off -> needs safety railing on upper balcony!).
  for (const xSign of [-1, 1] as const) {
    // Check whether this side of the connector slab faces the open drop-off or merges with u=1 arrival
    const testTheta = Math.atan2(
      bridgeEdgeZ + spec.flankSign * 1.2 - spec.cz,
      xSign * (balconyWidthX * 0.5)
    );
    const testRel = normalizePositiveAngle((testTheta - spec.bridgeFacingAngle) * spec.turnDir);
    const isArrivalSide = testRel > Math.PI;

    const railZStart = bridgeEdgeZ;
    const railZEnd = isArrivalSide
      ? spec.cz - spec.flankSign * (spec.outerRadius * 0.68)
      : spec.cz - spec.flankSign * 0.15;
    const segLen = Math.abs(railZEnd - railZStart);
    if (segLen > 0.35) {
      const railX = spec.cx + xSign * (balconyWidthX * 0.5 - 0.08);
      const railMidZ = (railZStart + railZEnd) * 0.5;

      const topBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.06, segLen),
        stainlessRailMat
      );
      topBar.position.set(railX, spec.topY + 1.02, railMidZ);
      group.add(topBar);

      const midBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.04, segLen),
        stainlessRailMat
      );
      midBar.position.set(railX, spec.topY + 0.54, railMidZ);
      group.add(midBar);

      const posts = Math.max(2, Math.ceil(segLen / 1.1));
      for (let p = 0; p <= posts; p++) {
        const pz = railZStart + (p / posts) * (railZEnd - railZStart);
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.028, 0.028, 1.04, 8),
          stainlessRailMat
        );
        post.position.set(railX, spec.topY + 0.52, pz);
        group.add(post);
      }
    }
  }

  // 5. Ground-Level Granite Entry Pad at u = 0 so pedestrians clearly spot the staircase entrance!
  const entryTheta = spec.bridgeFacingAngle + BALCONY_HALF_SECTOR * spec.turnDir;
  const entryPad = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 2.4), treadMat);
  entryPad.position.set(
    spec.cx + Math.cos(entryTheta) * (midR + 0.15),
    CITY_GROUND_Y + 0.03,
    spec.cz + Math.sin(entryTheta) * (midR + 0.15)
  );
  entryPad.rotation.y = -entryTheta;
  entryPad.receiveShadow = true;
  group.add(entryPad);

  return group;
}

export interface OverpassApproachOptions {
  centerZ: number;
  halfWidth: number;
  crownY: number;
  includePlantedRampMedian?: boolean;
  medianHalfWidth?: number;
}

/**
 * Builds standardized Overpass Concrete Portal Piers (`cổng gầm chui`) flanking Đường Bạch Đằng & Trần Hưng Đạo,
 * plus solid Granite-Clad Approach Ramps (`|X| = 86..124`) and landscaped green ramp medians (Image 7).
 */
export function buildOverpassPortalAndRampGroup(opts: OverpassApproachOptions): {
  group: THREE.Group;
  underpassBulbs: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const { centerZ, halfWidth, crownY } = opts;

  const granitePBR = TextureGenerator.clonePBRSet(TextureGenerator.getGranitePBRSet(), 6, 2);
  const concretePBR = TextureGenerator.clonePBRSet(TextureGenerator.getConcreteWallPBRSet(), 3, 2);

  const rampWallMat = new THREE.MeshStandardMaterial({
    map: granitePBR.map,
    normalMap: granitePBR.normalMap,
    roughnessMap: granitePBR.roughnessMap,
    roughness: 0.72,
    metalness: 0.08,
    color: 0xcbd5e1,
  });

  const portalConcreteMat = new THREE.MeshStandardMaterial({
    map: concretePBR.map,
    normalMap: concretePBR.normalMap,
    roughnessMap: concretePBR.roughnessMap,
    roughness: 0.78,
    metalness: 0.06,
    color: 0xe2e8f0,
  });

  const copingMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.52,
    metalness: 0.1,
  });

  const underpassBulbs = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });

  const signBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.38,
    metalness: 0.25,
  });

  const hedgeMat = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.85,
    metalness: 0.02,
  });

  // 1. Concrete Portal Frames at X = ±50.5 (riverside plaza pier), ±69.4 (inner road curb), ±86.4 (outer road curb)
  // Leaving 100% unobstructed 17.0m clear span across Bạch Đằng (-85..-71) and Trần Hưng Đạo (+71..+85)!
  const portalXs = [-86.4, -69.4, -50.5, 50.5, 69.4, 86.4];
  const colOffsetZ = halfWidth - 1.35;

  for (const px of portalXs) {
    const deckY = computeBridgeDeckY(px, crownY);
    const beamTopY = deckY - 0.96;
    const beamH = 0.68;
    const colH = Math.max(1.2, beamTopY - beamH - (CITY_GROUND_Y - 0.15));

    // Cross headstock beam under the bridge girder
    const crossBeam = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, beamH, halfWidth * 2 - 0.7),
      portalConcreteMat
    );
    crossBeam.position.set(px, beamTopY - beamH * 0.5, centerZ);
    crossBeam.castShadow = true;
    crossBeam.receiveShadow = true;
    group.add(crossBeam);

    // North, Center, & South chamfered concrete portal columns (placed outside traffic lanes!)
    const zPositions = [-colOffsetZ, 0, colOffsetZ];
    for (const zOff of zPositions) {
      // Skip center column right next to roadway if needed? No, px = ±69.4 and ±86.4 are on sidewalks OUTSIDE the 14m road!
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.78, colH, 12),
        portalConcreteMat
      );
      col.position.set(px, CITY_GROUND_Y - 0.15 + colH * 0.5, centerZ + zOff);
      col.castShadow = true;
      col.receiveShadow = true;
      group.add(col);

      const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(0.92, 0.98, 0.36, 12),
        copingMat
      );
      plinth.position.set(px, CITY_GROUND_Y + 0.14, centerZ + zOff);
      group.add(plinth);
    }
  }

  // 2. Underpass Ceiling LED Luminaires & "4.2M" Clearance Badges over Bạch Đằng (-78) & Trần Hưng Đạo (+78)
  for (const roadX of [-78.0, 78.0]) {
    const soffitY = computeBridgeDeckY(roadX, crownY) - 1.02;
    for (const lz of [-4.2, 0, 4.2]) {
      const fixture = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.42), underpassBulbs);
      fixture.position.set(roadX, soffitY, centerZ + lz);
      group.add(fixture);
    }

    // Clearance sign plaques on North & South bridge fascia facing oncoming N-S avenue traffic
    for (const zSide of [-1, 1]) {
      const plaque = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.52, 0.08), signBlueMat);
      plaque.position.set(roadX, soffitY + 0.46, centerZ + zSide * (halfWidth + 0.04));
      group.add(plaque);

      const border = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.6, 0.05), copingMat);
      border.position.set(roadX, soffitY + 0.46, centerZ + zSide * (halfWidth + 0.02));
      group.add(border);
    }
  }

  // 3. Solid Inclined Granite Retaining Ramps (|X| = 86.4m .. 124.0m)
  const rampSegs = 16;
  const rampStart = 86.2;
  const rampEnd = BRIDGE_SPAN_HALF_X;

  for (const bankSign of [-1, 1]) {
    const x0 = bankSign > 0 ? rampStart : -rampEnd;
    const x1 = bankSign > 0 ? rampEnd : -rampStart;

    // Build solid closed granite retaining embankment following computeBridgeDeckY
    const wallGeo = new THREE.BufferGeometry();
    const pos: number[] = [];
    const uvs: number[] = [];
    const ind: number[] = [];

    for (let i = 0; i <= rampSegs; i++) {
      const u = i / rampSegs;
      const x = x0 + u * (x1 - x0);
      const topY = computeBridgeDeckY(x, crownY) - 0.04;
      const botY = CITY_GROUND_Y - 0.08;

      // 4 vertices per cross-section: South-Bot, South-Top, North-Top, North-Bot
      pos.push(
        x,
        botY,
        centerZ - halfWidth + 0.08,
        x,
        topY,
        centerZ - halfWidth + 0.08,
        x,
        topY,
        centerZ + halfWidth - 0.08,
        x,
        botY,
        centerZ + halfWidth - 0.08
      );
      uvs.push(u * 4, 0, u * 4, 1, u * 4, 2, u * 4, 3);
    }

    for (let i = 0; i < rampSegs; i++) {
      const a = i * 4;
      const b = (i + 1) * 4;
      // South vertical retaining wall
      ind.push(a + 0, b + 0, a + 1, a + 1, b + 0, b + 1);
      // North vertical retaining wall
      ind.push(a + 2, b + 2, a + 3, a + 3, b + 2, b + 3);
    }

    // End cap wall at |X| = 86.2 facing the portal
    const portalIdx = bankSign > 0 ? 0 : rampSegs * 4;
    if (bankSign > 0) {
      ind.push(
        portalIdx + 0,
        portalIdx + 1,
        portalIdx + 2,
        portalIdx + 0,
        portalIdx + 2,
        portalIdx + 3
      );
    } else {
      ind.push(
        portalIdx + 0,
        portalIdx + 2,
        portalIdx + 1,
        portalIdx + 0,
        portalIdx + 3,
        portalIdx + 2
      );
    }

    wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    wallGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    wallGeo.setIndex(ind);
    wallGeo.computeVertexNormals();

    const rampWallMesh = new THREE.Mesh(wallGeo, rampWallMat);
    rampWallMesh.castShadow = true;
    rampWallMesh.receiveShadow = true;
    group.add(rampWallMesh);

    // Architectural vertical granite pilasters along the approach ramp walls
    for (let pxAbs = 92; pxAbs <= 118; pxAbs += 6.5) {
      const px = bankSign * pxAbs;
      const h = Math.max(0.4, computeBridgeDeckY(px, crownY) - CITY_GROUND_Y);
      for (const zSide of [-1, 1]) {
        const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.55, h, 0.24), copingMat);
        pilaster.position.set(
          px,
          CITY_GROUND_Y + h * 0.5,
          centerZ + zSide * (halfWidth + 0.02)
        );
        pilaster.castShadow = true;
        group.add(pilaster);
      }
    }

    // 4. Planted Green Median Transition on Inland Approach Ramp (|X| = 88.5..123.5 — Exact match to Image 7!)
    if (opts.includePlantedRampMedian) {
      const medHalfW = opts.medianHalfWidth ?? 1.15;
      const mx0 = bankSign > 0 ? 88.4 : -123.2;
      const mx1 = bankSign > 0 ? 123.2 : -88.4;

      const curbRibbon = new THREE.Mesh(
        buildBridgeDeckRibbon(
          mx0,
          mx1,
          12,
          centerZ - medHalfW,
          centerZ + medHalfW,
          crownY,
          0.18,
          6,
          1
        ),
        copingMat
      );
      group.add(curbRibbon);

      const hedgeRibbon = new THREE.Mesh(
        buildBridgeDeckRibbon(
          mx0,
          mx1,
          12,
          centerZ - (medHalfW - 0.22),
          centerZ + (medHalfW - 0.22),
          crownY,
          0.42,
          6,
          1
        ),
        hedgeMat
      );
      hedgeRibbon.castShadow = true;
      group.add(hedgeRibbon);

      // Ornamental trimmed bougainvillea / ficus shrubs along the planted ramp median
      for (let sxAbs = 91; sxAbs <= 120; sxAbs += 5.5) {
        const sx = bankSign * sxAbs;
        const sy = computeBridgeDeckY(sx, crownY) + 0.55;
        const shrub = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), hedgeMat);
        shrub.scale.set(1.35, 0.85, 0.95);
        shrub.position.set(sx, sy, centerZ);
        shrub.castShadow = true;
        group.add(shrub);
      }
    }
  }

  return { group, underpassBulbs };
}
