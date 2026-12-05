/**
 * DragonBridge (Cầu Rồng Đà Nẵng) - V2.0 Sculpted Imperial Lý-Dynasty Landmark
 * - Terminates cleanly at X = ±71.0m (flush with Đường Trần Hưng Đạo & Đường Bạch Đằng, zero road protrusion)
 * - Solid granite retaining abutments under both land approaches + violet-lit river & promenade piers
 * - Calibrated painted imperial golden-yellow PBR structural steel (radiant in Morning, Noon, Sunset & Night)
 * - Continuous variable-radius sinusoidal golden dragon arch + S-curved neck (zero gap into head!)
 * - 12-part sculpted Lý-dynasty Dragon Head (ExtrudeGeometry cranium, S-snout, cloud-scroll lion nose,
 *   articulated lower jaw + chin beard, 3-tier 15-blade LED flame mane, curved antler horns, whiskers & pearl)
 * - Sculpted 9-blade lotus-flame tail & volumetric Fire/Smoke/Spark + Water Mist show engine
 */
import * as THREE from 'three';
import { TextureGenerator } from '../textures/TextureGenerator';

export type DragonShowMode = 'none' | 'fire' | 'water';

interface BreathPlume {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  phase: number;
  spreadY: number;
  spreadZ: number;
}

export class DragonBridge {
  public mesh: THREE.Group;
  public ledLights: THREE.Mesh[] = [];
  private lampBulbs: THREE.MeshStandardMaterial;
  private dragonMat: THREE.MeshPhysicalMaterial;
  private dragonHeadMat: THREE.MeshPhysicalMaterial;
  private lowerJaw!: THREE.Group;
  private showLight!: THREE.PointLight;
  private plumes: BreathPlume[] = [];
  private activeShow: DragonShowMode = 'none';
  private showTimer: number = 0;
  private autoShowCooldown: number = 8.0;
  private isNightActive: boolean = false;
  private animTimer: number = 0;

  private static readonly HALF_SPAN = 71.0;

  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.name = 'DragonBridge';

    // 1. CALIBRATED IMPERIAL GOLDEN-YELLOW PBR MATERIALS (Never turns muddy olive-green in daytime!)
    const dragonScales = TextureGenerator.clonePBRSet(TextureGenerator.getDragonScalePBRSet(), 28, 3);
    this.dragonMat = TextureGenerator.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: dragonScales.map,
        normalMap: dragonScales.normalMap,
        roughnessMap: dragonScales.roughnessMap,
        color: 0xffcc18,
        emissive: 0xd97706,
        emissiveIntensity: 0.14,
        roughness: 0.24,
        metalness: 0.36,
        clearcoat: 0.88,
        clearcoatRoughness: 0.14,
      }),
      1.35,
      1.2
    );

    const headScales = TextureGenerator.clonePBRSet(TextureGenerator.getDragonScalePBRSet(), 3.5, 3.5);
    this.dragonHeadMat = TextureGenerator.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: headScales.map,
        normalMap: headScales.normalMap,
        roughnessMap: headScales.roughnessMap,
        color: 0xffc814,
        emissive: 0xd97706,
        emissiveIntensity: 0.16,
        roughness: 0.22,
        metalness: 0.38,
        clearcoat: 0.92,
        clearcoatRoughness: 0.12,
      }),
      1.2,
      1.25
    );

    const goldAccentMat = new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.18,
      roughness: 0.22,
      metalness: 0.48,
      clearcoat: 0.85,
    });

    const crimsonManeMat = new THREE.MeshPhysicalMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.38,
      roughness: 0.24,
      metalness: 0.32,
      clearcoat: 0.8,
    });

    const asphaltSet = TextureGenerator.clonePBRSet(TextureGenerator.getAsphaltPBRSet(), 2, 24);
    const asphaltMat = TextureGenerator.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: asphaltSet.map,
        normalMap: asphaltSet.normalMap,
        roughnessMap: asphaltSet.roughnessMap,
        aoMap: asphaltSet.aoMap,
        roughness: 0.72,
        metalness: 0.06,
        clearcoat: 0.42,
        clearcoatRoughness: 0.2,
      }),
      1.1,
      1.05,
      true
    );

    const graniteSet = TextureGenerator.clonePBRSet(TextureGenerator.getGranitePBRSet(), 1.2, 28);
    const walkwayMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: graniteSet.map,
        normalMap: graniteSet.normalMap,
        roughnessMap: graniteSet.roughnessMap,
        aoMap: graniteSet.aoMap,
        roughness: 0.66,
        metalness: 0.08,
      }),
      1.15,
      0.9,
      true
    );

    const abutmentGraniteSet = TextureGenerator.clonePBRSet(TextureGenerator.getGranitePBRSet(), 6, 2.5);
    const abutmentGraniteMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: abutmentGraniteSet.map,
        normalMap: abutmentGraniteSet.normalMap,
        roughnessMap: abutmentGraniteSet.roughnessMap,
        aoMap: abutmentGraniteSet.aoMap,
        color: 0xd6dce5,
        roughness: 0.72,
        metalness: 0.08,
      }),
      1.2,
      0.85,
      true
    );

    const darkPlinthMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.62,
      metalness: 0.16,
    });

    const concreteSet = TextureGenerator.clonePBRSet(TextureGenerator.getConcreteWallPBRSet(), 2, 3);
    const concretePierMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: concreteSet.map,
        normalMap: concreteSet.normalMap,
        roughnessMap: concreteSet.roughnessMap,
        roughness: 0.8,
        metalness: 0.08,
      }),
      1.2,
      0.8
    );

    const pierVioletGlowMat = new THREE.MeshStandardMaterial({
      color: 0xd8b4fe,
      emissive: 0x9333ea,
      emissiveIntensity: 1.35,
      roughness: 0.25,
    });

    const steelGirderMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.68,
      roughness: 0.36,
    });

    const cableHangerMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.62,
      roughness: 0.28,
    });

    const goldRailingMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.12,
      metalness: 0.52,
      roughness: 0.26,
    });

    const ivoryFangMat = new THREE.MeshStandardMaterial({
      color: 0xfefce8,
      roughness: 0.22,
      metalness: 0.08,
    });

    this.lampBulbs = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.25,
      roughness: 0.15,
    });

    // 2. CONTINUOUS PARABOLIC BRIDGE DECK (Span: X = -71.0 to +71.0, Width = 16.0m)
    const halfSpan = DragonBridge.HALF_SPAN;
    const totalSpan = halfSpan * 2;
    const segments = 76;
    const bridgeWidth = 16.0;
    const halfW = bridgeWidth / 2;

    const deckYAt = (x: number) => {
      const normX = Math.max(-1, Math.min(1, x / halfSpan));
      return 3.0 + 5.8 * (1 - normX * normX);
    };

    const deckGeo = new THREE.BufferGeometry();
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const x = -halfSpan + u * totalSpan;
      const y = deckYAt(x);

      positions.push(x, y, -halfW);
      uvs.push(0, u * 24);

      positions.push(x, y, halfW);
      uvs.push(1, u * 24);
    }

    for (let i = 0; i < segments; i++) {
      const p1 = i * 2;
      indices.push(p1, p1 + 1, p1 + 2, p1 + 1, p1 + 3, p1 + 2);
    }

    deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    deckGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    deckGeo.setAttribute('uv2', new THREE.Float32BufferAttribute(uvs, 2));
    deckGeo.setIndex(indices);
    deckGeo.computeVertexNormals();

    const roadSurfaceMesh = new THREE.Mesh(deckGeo, asphaltMat);
    roadSurfaceMesh.receiveShadow = true;
    this.mesh.add(roadSurfaceMesh);

    // 2b. Raised Median Curb Strip & Crisp Parabolic Lane Markings
    const medianGeo = this.buildParabolicRibbon(segments, -1.32, 1.32, 0.12, 22);
    const medianMesh = new THREE.Mesh(medianGeo, walkwayMat);
    medianMesh.receiveShadow = true;
    this.mesh.add(medianMesh);

    const yellowLineMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.45,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const whiteLineMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.42,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    [-1.48, 1.48].forEach((zOff) => {
      const stripGeo = this.buildParabolicRibbon(segments, zOff - 0.08, zOff + 0.08, 0.018);
      this.mesh.add(new THREE.Mesh(stripGeo, yellowLineMat));
    });

    [-3.65, 3.65].forEach((zOff) => {
      for (let i = 2; i < segments - 2; i += 3) {
        const x1 = -halfSpan + (i / segments) * totalSpan;
        const x2 = -halfSpan + ((i + 1.5) / segments) * totalSpan;
        const dashGeo = new THREE.BufferGeometry();
        const y1 = deckYAt(x1) + 0.02;
        const y2 = deckYAt(x2) + 0.02;
        dashGeo.setAttribute(
          'position',
          new THREE.Float32BufferAttribute(
            [x1, y1, zOff - 0.07, x1, y1, zOff + 0.07, x2, y2, zOff - 0.07, x2, y2, zOff + 0.07],
            3
          )
        );
        dashGeo.setIndex([0, 1, 2, 1, 3, 2]);
        dashGeo.computeVertexNormals();
        this.mesh.add(new THREE.Mesh(dashGeo, whiteLineMat));
      }
    });

    // 2c. Continuous Steel Box Girder (Tapers cleanly at land approaches so it never pokes below ground!)
    const underGeo = new THREE.BufferGeometry();
    const underPos: number[] = [];
    const underIndices: number[] = [];

    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const x = -halfSpan + u * totalSpan;
      const yTop = deckYAt(x);
      const endFade = Math.min(1, (halfSpan - Math.abs(x)) / 10.0);
      const depth = 0.24 + 1.08 * endFade;
      const yBottom = yTop - depth;

      underPos.push(x, yTop, -halfW);
      underPos.push(x, yBottom, -halfW + 0.85);
      underPos.push(x, yBottom, halfW - 0.85);
      underPos.push(x, yTop, halfW);
    }

    for (let i = 0; i < segments; i++) {
      const r1 = i * 4;
      const r2 = (i + 1) * 4;
      underIndices.push(r1 + 1, r2 + 1, r1 + 2, r2 + 1, r2 + 2, r1 + 2);
      underIndices.push(r1, r2, r1 + 1, r2, r2 + 1, r1 + 1);
      underIndices.push(r1 + 2, r2 + 2, r1 + 3, r2 + 2, r2 + 3, r1 + 3);
    }

    underGeo.setAttribute('position', new THREE.Float32BufferAttribute(underPos, 3));
    underGeo.setIndex(underIndices);
    underGeo.computeVertexNormals();
    const girderMesh = new THREE.Mesh(underGeo, steelGirderMat);
    girderMesh.castShadow = true;
    girderMesh.receiveShadow = true;
    this.mesh.add(girderMesh);

    for (let x = -44; x <= 44; x += 11) {
      const y = deckYAt(x) - 0.68;
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.92, bridgeWidth - 1.3),
        steelGirderMat
      );
      rib.position.set(x, y, 0);
      rib.castShadow = true;
      this.mesh.add(rib);
    }

    // 2d. SOLID GRANITE RETAINING ABUTMENTS (-71..-47 & +47..+71) — Eliminates hollow floating ramps!
    this.buildSolidGraniteAbutment(-71.0, -47.0, halfW - 0.14, deckYAt, abutmentGraniteMat, walkwayMat, darkPlinthMat);
    this.buildSolidGraniteAbutment(47.0, 71.0, halfW - 0.14, deckYAt, abutmentGraniteMat, walkwayMat, darkPlinthMat);

    // 3. CONTINUOUS GRANITE SIDEWALKS, DOUBLE RAILINGS & STREETLAMPS (Strictly bounded inside ±70.8m!)
    [-halfW + 1.2, halfW - 1.2].forEach((walkZ) => {
      const walkGeo = this.buildParabolicRibbon(segments, walkZ - 1.2, walkZ + 1.2, 0.16, 22);
      const walkMesh = new THREE.Mesh(walkGeo, walkwayMat);
      walkMesh.receiveShadow = true;
      this.mesh.add(walkMesh);
    });

    [-halfW, halfW].forEach((railZ) => {
      const sign = Math.sign(railZ);
      [1.12, 0.62].forEach((hOff, idx) => {
        const railCurvePoints: THREE.Vector3[] = [];
        for (let i = 0; i <= 56; i++) {
          const x = -70.6 + (i / 56) * 141.2;
          railCurvePoints.push(new THREE.Vector3(x, deckYAt(x) + hOff, railZ));
        }
        const railCurve = new THREE.CatmullRomCurve3(railCurvePoints);
        const railTube = new THREE.TubeGeometry(railCurve, 60, idx === 0 ? 0.075 : 0.042, 8, false);
        const rail = new THREE.Mesh(railTube, goldRailingMat);
        rail.castShadow = true;
        this.mesh.add(rail);
      });

      for (let x = -70.4; x <= 70.41; x += 4.4) {
        const roadY = deckYAt(x);
        const stanchionGeo = new THREE.CylinderGeometry(0.048, 0.058, 1.15, 8);
        stanchionGeo.translate(0, 0.57, 0);
        const stanchion = new THREE.Mesh(stanchionGeo, goldRailingMat);
        stanchion.position.set(x, roadY, railZ);
        stanchion.castShadow = true;
        this.mesh.add(stanchion);
      }

      // Sculpted granite & gold end-bollards cleanly marking the bridge gateway at X = ±70.6
      [-70.6, 70.6].forEach((endX) => {
        const endPost = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 1.42, 0.55),
          abutmentGraniteMat
        );
        endPost.position.set(endX, deckYAt(endX) + 0.71, railZ);
        endPost.castShadow = true;
        this.mesh.add(endPost);

        const endFinial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), goldAccentMat);
        endFinial.position.set(endX, deckYAt(endX) + 1.54, railZ);
        this.mesh.add(endFinial);
      });

      for (let x = -56; x <= 56; x += 16) {
        const roadY = deckYAt(x);
        const poleGroup = new THREE.Group();
        poleGroup.position.set(x, roadY + 0.15, railZ - sign * 0.25);

        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.6, 8), steelGirderMat);
        pole.position.y = 2.3;
        pole.castShadow = true;
        poleGroup.add(pole);

        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.2), steelGirderMat);
        arm.position.set(0, 4.55, -sign * 0.5);
        arm.rotation.x = sign * 0.2;
        poleGroup.add(arm);

        const luminaire = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.46), this.lampBulbs);
        luminaire.position.set(0, 4.48, -sign * 0.95);
        poleGroup.add(luminaire);

        this.mesh.add(poleGroup);
      }
    });

    // 4. RIVER PIERS (±21.5m) & RIVERSIDE PROMENADE TWIN COLUMNS (±39.5m)
    [-21.5, 21.5].forEach((pierX) => {
      const deckY = deckYAt(pierX);
      const pierTopY = deckY - 1.55;
      const pierBottomY = -2.5;
      const pierHeight = pierTopY - pierBottomY;
      const pierCenterY = (pierTopY + pierBottomY) * 0.5;

      const pierMesh = new THREE.Mesh(
        new THREE.BoxGeometry(6.2, pierHeight, bridgeWidth + 1.4),
        concretePierMat
      );
      pierMesh.position.set(pierX, pierCenterY, 0);
      pierMesh.castShadow = true;
      pierMesh.receiveShadow = true;
      this.mesh.add(pierMesh);

      const capMesh = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 0.55, bridgeWidth + 2.0),
        walkwayMat
      );
      capMesh.position.set(pierX, deckY - 1.42, 0);
      capMesh.castShadow = true;
      this.mesh.add(capMesh);

      const floodBar = new THREE.Mesh(
        new THREE.BoxGeometry(6.6, 0.24, bridgeWidth + 1.8),
        pierVioletGlowMat
      );
      floodBar.position.set(pierX, deckY - 1.76, 0);
      this.ledLights.push(floodBar);
      this.mesh.add(floodBar);

      [-1, 1].forEach((dir) => {
        const noseGeo = new THREE.ConeGeometry(2.5, pierHeight, 4);
        noseGeo.rotateY(Math.PI / 4);
        const nose = new THREE.Mesh(noseGeo, concretePierMat);
        nose.position.set(pierX, pierCenterY, dir * (bridgeWidth / 2 + 1.45));
        nose.castShadow = true;
        this.mesh.add(nose);
      });
    });

    [-39.5, 39.5].forEach((pierX) => {
      const deckY = deckYAt(pierX);
      const pierTopY = deckY - 1.32;
      const pierBottomY = 2.75;
      const pierHeight = Math.max(1.2, pierTopY - pierBottomY);
      const pierCenterY = (pierTopY + pierBottomY) * 0.5;

      [-4.8, 4.8].forEach((cz) => {
        const col = new THREE.Mesh(
          new THREE.CylinderGeometry(1.05, 1.18, pierHeight, 16),
          concretePierMat
        );
        col.position.set(pierX, pierCenterY, cz);
        col.castShadow = true;
        this.mesh.add(col);

        const ring = new THREE.Mesh(
          new THREE.CylinderGeometry(1.2, 1.2, 0.22, 16),
          pierVioletGlowMat
        );
        ring.position.set(pierX, pierTopY - 0.14, cz);
        this.ledLights.push(ring);
        this.mesh.add(ring);
      });

      const crossCap = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.55, 12.6),
        concretePierMat
      );
      crossCap.position.set(pierX, pierTopY + 0.1, 0);
      crossCap.castShadow = true;
      this.mesh.add(crossCap);
    });

    // 5. CONTINUOUS VARIABLE-RADIUS GOLDEN DRAGON BODY + S-CURVED NECK (ZERO GAP!)
    // Crafted control points: 3 soaring golden arches across the river + powerful S-curved chest/neck rising into the head
    const controlPts: Array<[number, number, number]> = [
      [-64.8, deckYAt(-64.8) + 1.55, 0.78], // Tail base socket
      [-58.5, deckYAt(-58.5) + 0.85, 0.96], // West median touch
      [-46.0, deckYAt(-46.0) + 4.95, 1.18], // West Arch Crest #1
      [-32.5, deckYAt(-32.5) + 1.15, 1.22], // Valley #1 over West river pier
      [-16.0, deckYAt(-16.0) + 4.85, 1.28], // Rising toward Main Central Arch
      [0.0, deckYAt(0.0) + 6.65, 1.34],     // Soaring Central River Arch Crest #2 (~15.45m!)
      [16.0, deckYAt(16.0) + 4.55, 1.28],   // Descending from Central Arch
      [28.5, deckYAt(28.5) + 1.12, 1.24],   // Valley #2 over East river pier
      [41.5, deckYAt(41.5) + 5.65, 1.32],   // East Arch Crest #3 (hero arch in reference photos!)
      [51.8, deckYAt(51.8) + 1.22, 1.35],   // East Neck Base anchored into sculpted golden collar!
      [56.2, deckYAt(56.2) + 2.85, 1.42],   // S-Curved Muscular Chest sweeping upward
      [59.8, 10.65, 1.48],                  // Ascending Throat curve
      [62.4, 12.45, 1.52],                  // Upper Neck curving into cranium
      [64.35, 13.32, 1.46],                 // Deep inside the Head's LatheGeometry Golden Neck Ruff (ZERO GAP!)
    ];

    const dragonCurve = new THREE.CatmullRomCurve3(
      controlPts.map(([x, y]) => new THREE.Vector3(x, y, 0)),
      false,
      'centripetal',
      0.45
    );
    const radiusSpline = new THREE.SplineCurve(
      controlPts.map(([, , r], idx) => new THREE.Vector2(idx / (controlPts.length - 1), r))
    );

    const tubularSegs = 136;
    const radialSegs = 22;
    const dragonBodyGeo = this.buildVariableRadiusDragonTube(
      dragonCurve,
      radiusSpline,
      tubularSegs,
      radialSegs
    );
    const dragonBodyMesh = new THREE.Mesh(dragonBodyGeo, this.dragonMat);
    dragonBodyMesh.castShadow = true;
    dragonBodyMesh.receiveShadow = true;
    this.mesh.add(dragonBodyMesh);

    // Sculpted Golden Median Pedestal Collars where the undulating dragon arches kiss the bridge deck
    [-58.5, -32.5, 28.5, 51.8].forEach((ax) => {
      const roadY = deckYAt(ax);
      const collar = new THREE.Mesh(
        new THREE.BoxGeometry(4.8, 1.45, 2.55),
        goldAccentMat
      );
      collar.position.set(ax, roadY + 0.65, 0);
      collar.castShadow = true;
      this.mesh.add(collar);
    });

    // Sculpted Beveled Dorsal Flame-Crest Fins oriented cleanly along the dragon's spine tangent
    const finShape = new THREE.Shape();
    finShape.moveTo(-0.62, -0.1);
    finShape.quadraticCurveTo(-0.15, 1.05, 0.72, 0.82);
    finShape.quadraticCurveTo(0.38, 0.32, 0.48, -0.1);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.035,
      bevelThickness: 0.035,
    });
    finGeo.translate(0, 0, -0.07);

    const dorsalCount = 44;
    for (let i = 1; i < dorsalCount; i++) {
      const u = i / (dorsalCount + 1);
      const pt = dragonCurve.getPointAt(u);
      const tangent = dragonCurve.getTangentAt(u);
      const rAt = radiusSpline.getPointAt(u).y;
      const slopeAngle = Math.atan2(tangent.y, tangent.x);
      const normalX = -Math.sin(slopeAngle);
      const normalY = Math.cos(slopeAngle);

      const fin = new THREE.Mesh(finGeo, goldAccentMat);
      fin.position.set(pt.x + normalX * (rAt * 0.86), pt.y + normalY * (rAt * 0.86), 0);
      fin.rotation.z = slopeAngle;
      fin.scale.setScalar(0.82 + 0.25 * Math.sin(u * Math.PI));
      fin.castShadow = true;
      this.mesh.add(fin);
    }

    // Inclined Steel Arch Stay Hangers under elevated dragon arches (connected to golden median sockets)
    for (let i = 6; i < tubularSegs - 14; i += 5) {
      const u = i / tubularSegs;
      const pt = dragonCurve.getPointAt(u);
      if (pt.x < -56 || pt.x > 50.5) continue;
      const roadY = deckYAt(pt.x);
      const clearance = pt.y - roadY;
      if (clearance < 2.25) continue;

      [-1.18, 1.18].forEach((zOff) => {
        const topAnchor = new THREE.Vector3(pt.x, pt.y - 0.55, zOff * 0.42);
        const botAnchor = new THREE.Vector3(pt.x, roadY + 0.14, zOff);
        const hangerCurve = new THREE.LineCurve3(botAnchor, topAnchor);
        const hangerGeo = new THREE.TubeGeometry(hangerCurve, 1, 0.064, 8, false);
        const hanger = new THREE.Mesh(hangerGeo, cableHangerMat);
        hanger.castShadow = true;
        this.mesh.add(hanger);

        const socket = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.22, 0.36, 10),
          goldAccentMat
        );
        socket.position.set(pt.x, roadY + 0.18, zOff);
        this.mesh.add(socket);
      });
    }

    // 6. 12-PART SCULPTED LÝ-DYNASTY IMPERIAL DRAGON HEAD (Zero Cone/Box bricks, zero neck gap!)
    const headGroup = this.buildSculptedLyDragonHead(
      goldAccentMat,
      crimsonManeMat,
      ivoryFangMat
    );
    headGroup.position.set(63.85, 13.05, 0);
    headGroup.rotation.z = 0.16;
    this.mesh.add(headGroup);

    // 7. SCULPTED 9-BLADE LOTUS-FLAME TAIL (Đuôi Rồng Hoa Sen Thời Lý)
    const tailGroup = this.buildSculptedLotusTail(goldAccentMat, crimsonManeMat);
    tailGroup.position.set(-64.8, deckYAt(-64.8) + 1.55, 0);
    tailGroup.rotation.z = -0.18;
    this.mesh.add(tailGroup);

    // 8. ARCHITECTURAL WARM-AMBER NIGHT LED NODES ALONG ARCH SPINE (Hidden in bright daytime)
    const ledBaseMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (let i = 4; i < tubularSegs - 2; i += 4) {
      const u = i / tubularSegs;
      const p = dragonCurve.getPointAt(u);
      const rAt = radiusSpline.getPointAt(u).y;
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), ledBaseMat.clone());
      led.position.set(p.x, p.y + rAt + 0.32, 0);
      led.visible = false;
      this.ledLights.push(led);
      this.mesh.add(led);
    }

    // 9. VOLUMETRIC FIRE, RISING SMOKE, GLOWING EMBERS & WATER MIST SHOW ENGINE
    this.showLight = new THREE.PointLight(0xf97316, 0, 62, 1.5);
    this.showLight.position.set(70.5, 14.0, 0);
    this.mesh.add(this.showLight);

    // Welcome Fire Show on initial Golden Hour opening frame matching reference photos!
    this.activeShow = 'fire';
    this.showTimer = 7.5;
    this.autoShowCooldown = 18.0;

    const plumeGeo = new THREE.DodecahedronGeometry(0.55, 1);
    for (let p = 0; p < 52; p++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const puff = new THREE.Mesh(plumeGeo, mat);
      puff.visible = false;
      this.mesh.add(puff);

      const s1 = Math.sin(p * 19.31) * 43758.54;
      const s2 = Math.cos(p * 41.17) * 19283.71;
      this.plumes.push({
        mesh: puff,
        mat,
        phase: p / 52,
        spreadY: (s1 - Math.floor(s1) - 0.5) * 2.3,
        spreadZ: (s2 - Math.floor(s2) - 0.5) * 2.6,
      });
    }
  }

  private buildVariableRadiusDragonTube(
    curve: THREE.CatmullRomCurve3,
    radiusSpline: THREE.SplineCurve,
    tubularSegments: number,
    radialSegments: number
  ): THREE.BufferGeometry {
    const frames = curve.computeFrenetFrames(tubularSegments, false);
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    const normalVec = new THREE.Vector3();
    const vertex = new THREE.Vector3();

    for (let i = 0; i <= tubularSegments; i++) {
      const u = i / tubularSegments;
      const P = curve.getPointAt(u);
      const N = frames.normals[i];
      const B = frames.binormals[i];
      const baseR = radiusSpline.getPointAt(u).y;

      for (let j = 0; j <= radialSegments; j++) {
        const v = j / radialSegments;
        const theta = v * Math.PI * 2;
        const sin = Math.sin(theta);
        const cos = -Math.cos(theta);

        normalVec.x = cos * N.x + sin * B.x;
        normalVec.y = cos * N.y + sin * B.y;
        normalVec.z = cos * N.z + sin * B.z;
        normalVec.normalize();

        // Subtle muscular oval cross-section (slightly taller than wide like authentic Lý-dynasty dragon torso)
        const verticalStretch = 1.0 + 0.1 * Math.abs(normalVec.y);
        const r = baseR * verticalStretch;

        vertex.x = P.x + r * normalVec.x;
        vertex.y = P.y + r * normalVec.y;
        vertex.z = P.z + r * normalVec.z;

        positions.push(vertex.x, vertex.y, vertex.z);
        normals.push(normalVec.x, normalVec.y, normalVec.z);
        uvs.push(u, v);
      }
    }

    const stride = radialSegments + 1;
    for (let i = 0; i < tubularSegments; i++) {
      for (let j = 0; j < radialSegments; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  }

  private buildSculptedLyDragonHead(
    goldAccentMat: THREE.Material,
    crimsonManeMat: THREE.Material,
    ivoryFangMat: THREE.Material
  ): THREE.Group {
    const head = new THREE.Group();
    head.name = 'SculptedLyDragonHead';

    // Helper: extrude a 2D side-profile shape centered on Z = 0
    const makeCenteredExtrude = (
      pts: Array<[number, number]>,
      depth: number,
      bevelSize: number = 0.14,
      bevelThickness: number = 0.14
    ) => {
      const s = new THREE.Shape();
      s.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        s.lineTo(pts[i][0], pts[i][1]);
      }
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, {
        depth,
        bevelEnabled: true,
        bevelSegments: 3,
        steps: 1,
        bevelSize,
        bevelThickness,
      });
      geo.translate(0, 0, -depth * 0.5);
      geo.computeVertexNormals();
      return geo;
    };

    // PART 1: Flared LatheGeometry Golden Scale Neck Ruff (Seals neck-to-head joint 100% seamlessly!)
    const ruffProfile = [
      new THREE.Vector2(1.38, 0.0),
      new THREE.Vector2(1.56, 0.52),
      new THREE.Vector2(1.88, 1.18),
      new THREE.Vector2(2.12, 1.72),
      new THREE.Vector2(1.82, 2.28),
      new THREE.Vector2(1.42, 2.65),
    ];
    const neckRuffGeo = new THREE.LatheGeometry(ruffProfile, 24);
    neckRuffGeo.rotateZ(-Math.PI / 2); // Lathe +Y becomes +X forward!
    const neckRuff = new THREE.Mesh(neckRuffGeo, this.dragonHeadMat);
    neckRuff.position.set(-0.95, -0.05, 0);
    neckRuff.castShadow = true;
    head.add(neckRuff);

    // PART 2: Sculpted Lý-Dynasty Cranium & High Arched Imperial Forehead Dome
    const craniumShape = new THREE.Shape();
    craniumShape.moveTo(-0.35, -1.08);
    craniumShape.quadraticCurveTo(0.85, -1.18, 2.05, -0.45);
    craniumShape.quadraticCurveTo(2.45, 0.35, 2.15, 1.28);
    craniumShape.quadraticCurveTo(1.35, 2.12, 0.15, 1.92);
    craniumShape.quadraticCurveTo(-0.65, 1.55, -0.58, 0.35);
    craniumShape.closePath();
    const craniumGeo = new THREE.ExtrudeGeometry(craniumShape, {
      depth: 2.25,
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: 0.28,
      bevelThickness: 0.28,
    });
    craniumGeo.translate(0, 0, -1.125);
    const cranium = new THREE.Mesh(craniumGeo, this.dragonHeadMat);
    cranium.castShadow = true;
    head.add(cranium);

    // PART 3: Curved S-Profile Upper Snout & Sculpted Cheekbones (Maxilla)
    const snoutShape = new THREE.Shape();
    snoutShape.moveTo(1.55, -0.22);
    snoutShape.quadraticCurveTo(3.05, -0.25, 4.45, 0.08);
    snoutShape.quadraticCurveTo(4.92, 0.38, 4.68, 0.92);
    snoutShape.quadraticCurveTo(3.65, 0.78, 2.65, 1.05);
    snoutShape.quadraticCurveTo(1.95, 1.32, 1.55, 0.85);
    snoutShape.closePath();
    const snoutGeo = new THREE.ExtrudeGeometry(snoutShape, {
      depth: 1.66,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.2,
      bevelThickness: 0.2,
    });
    snoutGeo.translate(0, 0, -0.83);
    const upperSnout = new THREE.Mesh(snoutGeo, this.dragonHeadMat);
    upperSnout.castShadow = true;
    head.add(upperSnout);

    // PART 4: Upturned Lý-Dynasty Cloud-Scroll Lion Nose Crest (Mũi Rồng Vân Mây Uốn Ngược)
    const noseCrestShape = new THREE.Shape();
    noseCrestShape.moveTo(3.95, 0.58);
    noseCrestShape.quadraticCurveTo(4.85, 0.65, 5.28, 1.48);
    noseCrestShape.quadraticCurveTo(5.48, 2.22, 4.82, 2.48);
    noseCrestShape.quadraticCurveTo(4.28, 2.38, 4.38, 1.72);
    noseCrestShape.quadraticCurveTo(4.45, 1.18, 3.85, 0.92);
    noseCrestShape.closePath();
    const noseCrestGeo = new THREE.ExtrudeGeometry(noseCrestShape, {
      depth: 0.88,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.12,
      bevelThickness: 0.12,
    });
    noseCrestGeo.translate(0, 0, -0.44);
    const noseCrest = new THREE.Mesh(noseCrestGeo, goldAccentMat);
    noseCrest.castShadow = true;
    head.add(noseCrest);

    // PART 5: Articulated Curved Lower Jaw + Flowing Chin Beard (Pivoted cleanly at jaw hinge!)
    this.lowerJaw = new THREE.Group();
    this.lowerJaw.position.set(1.35, -0.52, 0);
    this.lowerJaw.rotation.z = -0.22;

    const jawShape = new THREE.Shape();
    jawShape.moveTo(-0.25, -0.52);
    jawShape.quadraticCurveTo(1.35, -0.78, 2.95, -0.35);
    jawShape.quadraticCurveTo(3.38, -0.05, 3.12, 0.28);
    jawShape.quadraticCurveTo(1.65, 0.02, 0.05, 0.22);
    jawShape.closePath();
    const jawGeo = new THREE.ExtrudeGeometry(jawShape, {
      depth: 1.42,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.16,
      bevelThickness: 0.16,
    });
    jawGeo.translate(0, 0, -0.71);
    const jawMesh = new THREE.Mesh(jawGeo, this.dragonHeadMat);
    jawMesh.castShadow = true;
    this.lowerJaw.add(jawMesh);

    // Flowing Imperial Chin Beard Tufts under lower jaw
    [-0.38, 0, 0.38].forEach((bz, idx) => {
      const beardPts = [
        new THREE.Vector3(2.45, -0.42, bz),
        new THREE.Vector3(2.15, -1.05, bz * 1.35),
        new THREE.Vector3(1.55, -1.58 - (idx === 1 ? 0.25 : 0), bz * 1.55),
      ];
      const beardTube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(beardPts), 12, 0.085, 8, false);
      const beard = new THREE.Mesh(beardTube, goldAccentMat);
      this.lowerJaw.add(beard);
    });

    // Lower Fangs mounted to articulated jaw so they move when roaring/breathing fire!
    [-0.58, 0.58].forEach((zSide) => {
      for (let t = 0; t < 4; t++) {
        const tx = 0.75 + t * 0.55;
        const fangLen = t === 3 ? 0.52 : 0.32;
        const lFang = new THREE.Mesh(new THREE.ConeGeometry(0.08, fangLen, 8), ivoryFangMat);
        lFang.position.set(tx, 0.22, zSide);
        lFang.rotation.z = -0.14;
        this.lowerJaw.add(lFang);
      }
    });
    head.add(this.lowerJaw);

    // PART 6: 3-TIER 15-BLADE SWEPT FLAME MANE CROWN + AMBER/CRIMSON LED NODES (Signature Cầu Rồng silhouette!)
    const maneBladeShape = new THREE.Shape();
    maneBladeShape.moveTo(0, -0.22);
    maneBladeShape.quadraticCurveTo(-0.85, 0.35, -2.35, 1.55);
    maneBladeShape.quadraticCurveTo(-1.45, 0.22, -0.55, -0.48);
    maneBladeShape.closePath();
    const maneBladeGeo = new THREE.ExtrudeGeometry(maneBladeShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.04,
      bevelThickness: 0.04,
    });
    maneBladeGeo.translate(0, 0, -0.09);

    const maneLedMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const maneFanCount = 13;
    for (let m = 0; m < maneFanCount; m++) {
      const norm = m / (maneFanCount - 1) - 0.5; // -0.5 to +0.5 around head crown & cheeks
      const angleAround = norm * Math.PI * 0.92;
      const radiusY = 1.48;
      const radiusZ = 1.42;

      const bladeGroup = new THREE.Group();
      bladeGroup.position.set(
        -0.18 - Math.abs(norm) * 0.45,
        0.35 + Math.cos(angleAround) * radiusY,
        Math.sin(angleAround) * radiusZ
      );
      bladeGroup.rotation.x = -angleAround * 0.82;
      bladeGroup.rotation.y = -Math.sin(angleAround) * 0.38;
      bladeGroup.rotation.z = -0.15 + Math.cos(angleAround) * 0.22;

      const blade = new THREE.Mesh(
        maneBladeGeo,
        m % 2 === 0 ? goldAccentMat : crimsonManeMat
      );
      blade.scale.setScalar(1.05 - Math.abs(norm) * 0.22);
      blade.castShadow = true;
      bladeGroup.add(blade);

      // Studded warm LED nodes along each flame mane blade (matches sunset/night reference shots!)
      [0.42, 0.78].forEach((tFrac) => {
        const node = new THREE.Mesh(new THREE.SphereGeometry(0.095, 6, 6), maneLedMat.clone());
        node.position.set(-2.15 * tFrac, 1.38 * tFrac, 0);
        node.visible = false;
        this.ledLights.push(node);
        bladeGroup.add(node);
      });

      head.add(bladeGroup);
    }

    // PART 7: Twin Swept Imperial Antler Horns (Sừng Rồng Vươn Cao)
    [-0.78, 0.78].forEach((zSide) => {
      const sign = Math.sign(zSide);
      const hornPts = [
        new THREE.Vector3(0.55, 1.55, zSide),
        new THREE.Vector3(-0.35, 2.65, zSide * 1.25),
        new THREE.Vector3(-1.45, 3.85, zSide * 1.48),
        new THREE.Vector3(-2.35, 4.95, zSide * 1.56),
      ];
      const hornCurve = new THREE.CatmullRomCurve3(hornPts);
      const hornFrames = hornCurve.computeFrenetFrames(20, false);
      const hornSpline = new THREE.SplineCurve([
        new THREE.Vector2(0, 0.34),
        new THREE.Vector2(0.45, 0.24),
        new THREE.Vector2(0.85, 0.13),
        new THREE.Vector2(1.0, 0.05),
      ]);
      const hornGeo = this.buildVariableRadiusDragonTube(hornCurve, hornSpline, 20, 12);
      const horn = new THREE.Mesh(hornGeo, goldAccentMat);
      horn.castShadow = true;
      head.add(horn);
      void hornFrames;

      // Secondary imperial antler tine branching upward
      const tinePts = [
        new THREE.Vector3(-0.48, 2.8, zSide * 1.28),
        new THREE.Vector3(-0.62, 3.62, zSide * 1.62),
        new THREE.Vector3(-0.92, 4.25, zSide * 1.75),
      ];
      const tineGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tinePts), 10, 0.1, 8, false);
      const tine = new THREE.Mesh(tineGeo, goldAccentMat);
      tine.castShadow = true;
      head.add(tine);

      // PART 8: Sculpted Flame Brow Ridges + Glowing Ruby-Gold Eyes
      const browGeo = makeCenteredExtrude(
        [
          [0.95, 1.05],
          [2.35, 0.92],
          [2.55, 1.38],
          [1.25, 1.62],
        ],
        0.26,
        0.05,
        0.05
      );
      const brow = new THREE.Mesh(browGeo, goldAccentMat);
      brow.position.set(0, 0.12, zSide * 1.32);
      brow.rotation.y = sign * 0.22;
      head.add(brow);

      const eyeMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf97316,
        emissiveIntensity: 2.1,
        roughness: 0.08,
      });
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 14), eyeMat);
      eye.position.set(1.75, 0.92, zSide * 1.18);
      head.add(eye);

      // PART 12: Sculpted Cheek Fin Scrolls (Vây Má Uốn Lượn)
      const cheekGeo = makeCenteredExtrude(
        [
          [0.55, -0.38],
          [1.95, -0.28],
          [1.35, 0.32],
          [0.15, 0.18],
        ],
        0.2,
        0.05,
        0.05
      );
      const cheekFin = new THREE.Mesh(cheekGeo, goldAccentMat);
      cheekFin.position.set(0, 0, zSide * 1.34);
      cheekFin.rotation.y = -sign * 0.34;
      head.add(cheekFin);

      // PART 9: Long Flowing S-Curved Dragon Whiskers (Râu Rồng Chữ S)
      const whiskerPts = [
        new THREE.Vector3(3.85, 0.48, zSide * 0.88),
        new THREE.Vector3(4.55, 0.95, zSide * 1.62),
        new THREE.Vector3(5.35, 0.32, zSide * 2.18),
        new THREE.Vector3(6.05, 1.08, zSide * 2.52),
      ];
      const whiskerGeo = new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(whiskerPts),
        20,
        0.068,
        8,
        false
      );
      head.add(new THREE.Mesh(whiskerGeo, goldAccentMat));

      // PART 10: Upper Curved Ivory Fangs & Canine Tusks
      for (let t = 0; t < 5; t++) {
        const tx = 2.05 + t * 0.54;
        const isCanine = t === 4;
        const fangLen = isCanine ? 0.68 : 0.36;
        const uFang = new THREE.Mesh(new THREE.ConeGeometry(0.095, fangLen, 8), ivoryFangMat);
        uFang.rotation.x = Math.PI;
        uFang.rotation.z = 0.12;
        uFang.position.set(tx, -0.05 + t * 0.04, zSide * 0.78);
        head.add(uFang);
      }
    });

    // PART 11: Sacred Glowing Fire Pearl (Châu Rồng) & Brass Fire/Water Nozzle Inside Open Maw
    const pearlMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf97316,
      emissiveIntensity: 2.2,
      roughness: 0.12,
    });
    const sacredPearl = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 16), pearlMat);
    sacredPearl.position.set(3.45, -0.12, 0);
    head.add(sacredPearl);

    const nozzlePipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.34, 1.6, 12),
      goldAccentMat
    );
    nozzlePipe.rotation.z = Math.PI / 2;
    nozzlePipe.position.set(2.55, -0.14, 0);
    head.add(nozzlePipe);

    return head;
  }

  private buildSculptedLotusTail(
    goldAccentMat: THREE.Material,
    crimsonManeMat: THREE.Material
  ): THREE.Group {
    const tail = new THREE.Group();
    tail.name = 'SculptedLotusTail';

    // Flared Golden Lotus Calyx Collar seamlessly joining the tail base at X = -64.8
    const calyxProfile = [
      new THREE.Vector2(0.76, 0.0),
      new THREE.Vector2(0.95, 0.45),
      new THREE.Vector2(1.28, 0.98),
      new THREE.Vector2(1.05, 1.35),
    ];
    const calyxGeo = new THREE.LatheGeometry(calyxProfile, 20);
    calyxGeo.rotateZ(Math.PI / 2); // Flares toward -X
    const calyx = new THREE.Mesh(calyxGeo, this.dragonHeadMat);
    calyx.castShadow = true;
    tail.add(calyx);

    // 9 Curved Beveled ExtrudeGeometry Lotus-Flame Blades fanning gracefully in 3D
    const petalShape = new THREE.Shape();
    petalShape.moveTo(0, -0.25);
    petalShape.quadraticCurveTo(-1.45, 0.45, -3.55, 1.28);
    petalShape.quadraticCurveTo(-2.65, -0.18, -0.95, -0.45);
    petalShape.closePath();

    const petalGeo = new THREE.ExtrudeGeometry(petalShape, {
      depth: 0.2,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.045,
      bevelThickness: 0.045,
    });
    petalGeo.translate(0, 0, -0.1);

    for (let i = 0; i < 9; i++) {
      const norm = i / 8 - 0.5;
      const fanAngle = norm * 1.32;
      const zSpread = Math.sin(norm * Math.PI) * 0.72;

      const petal = new THREE.Mesh(
        petalGeo,
        i % 2 === 0 ? this.dragonHeadMat : i % 4 === 1 ? goldAccentMat : crimsonManeMat
      );
      petal.position.set(-0.75, norm * 0.55, zSpread * 0.5);
      petal.rotation.z = -fanAngle * 0.75;
      petal.rotation.y = norm * 0.48;
      petal.scale.setScalar(1.08 - Math.abs(norm) * 0.28);
      petal.castShadow = true;
      tail.add(petal);
    }

    return tail;
  }

  private buildSolidGraniteAbutment(
    minX: number,
    maxX: number,
    halfWidth: number,
    deckYAt: (x: number) => number,
    wallMat: THREE.Material,
    copingMat: THREE.Material,
    plinthMat: THREE.Material
  ) {
    const steps = 16;
    const baseBottomY = 2.82;
    const pos: number[] = [];
    const uvs: number[] = [];
    const ind: number[] = [];

    // Left (-Z) and Right (+Z) retaining walls + End Wall
    [-halfWidth, halfWidth].forEach((zSide, sideIdx) => {
      const vOffset = pos.length / 3;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = minX + u * (maxX - minX);
        const topY = Math.max(baseBottomY + 0.14, deckYAt(x) - 0.14);

        pos.push(x, baseBottomY, zSide);
        uvs.push(u * 3, 0);

        pos.push(x, topY, zSide);
        uvs.push(u * 3, (topY - baseBottomY) * 0.45);
      }

      for (let i = 0; i < steps; i++) {
        const p = vOffset + i * 2;
        if (sideIdx === 0) {
          ind.push(p, p + 2, p + 1, p + 1, p + 2, p + 3);
        } else {
          ind.push(p, p + 1, p + 2, p + 1, p + 3, p + 2);
        }
      }
    });

    // River-facing vertical bulkhead face (at x = -47 or x = +47)
    const innerX = minX < 0 ? maxX : minX;
    const innerTopY = deckYAt(innerX) - 0.14;
    const faceOffset = pos.length / 3;
    pos.push(
      innerX, baseBottomY, -halfWidth,
      innerX, baseBottomY, halfWidth,
      innerX, innerTopY, -halfWidth,
      innerX, innerTopY, halfWidth
    );
    uvs.push(0, 0, 3, 0, 0, 1.5, 3, 1.5);
    if (innerX < 0) {
      ind.push(faceOffset, faceOffset + 1, faceOffset + 2, faceOffset + 1, faceOffset + 3, faceOffset + 2);
    } else {
      ind.push(faceOffset, faceOffset + 2, faceOffset + 1, faceOffset + 1, faceOffset + 2, faceOffset + 3);
    }

    const wallGeo = new THREE.BufferGeometry();
    wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    wallGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    wallGeo.setAttribute('uv2', new THREE.Float32BufferAttribute(uvs, 2));
    wallGeo.setIndex(ind);
    wallGeo.computeVertexNormals();

    const wallMesh = new THREE.Mesh(wallGeo, wallMat);
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    this.mesh.add(wallMesh);

    // Dark granite ground plinth molding anchoring the abutment cleanly to the plaza/road
    const plinthLen = maxX - minX;
    const plinthCenterX = (minX + maxX) * 0.5;
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(plinthLen + 0.25, 0.34, halfWidth * 2 + 0.42),
      plinthMat
    );
    plinth.position.set(plinthCenterX, 2.98, 0);
    plinth.receiveShadow = true;
    this.mesh.add(plinth);

    // Architectural pilasters along the granite retaining wall flanks for rich 3D shadow relief
    for (let px = minX + 4.0; px <= maxX - 3.5; px += 6.5) {
      const topY = Math.max(3.2, deckYAt(px) - 0.18);
      const pilH = topY - 2.95;
      if (pilH < 0.45) continue;
      [-halfWidth - 0.1, halfWidth + 0.1].forEach((pz) => {
        const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.75, pilH, 0.28), copingMat);
        pilaster.position.set(px, 2.95 + pilH * 0.5, pz);
        pilaster.castShadow = true;
        this.mesh.add(pilaster);
      });
    }
  }

  public triggerShow(mode: DragonShowMode, duration: number = 6.5) {
    this.activeShow = mode;
    this.showTimer = mode === 'none' ? 0 : duration;
    this.autoShowCooldown = 20.0;
  }

  public getActiveShow(): DragonShowMode {
    return this.activeShow;
  }

  public update(dt: number) {
    this.animTimer += dt;

    if (this.isNightActive) {
      for (let i = 0; i < this.ledLights.length; i++) {
        const led = this.ledLights[i];
        if (led.material instanceof THREE.MeshBasicMaterial) {
          const wave = 0.5 + 0.5 * Math.sin(this.animTimer * 3.5 - i * 0.32);
          led.material.color.setRGB(1.0, 0.74 + wave * 0.24, 0.18 + wave * 0.32);
        }
      }
    }

    if (this.activeShow === 'none' && this.isNightActive) {
      this.autoShowCooldown -= dt;
      if (this.autoShowCooldown <= 0) {
        this.activeShow = Math.sin(this.animTimer) >= -0.35 ? 'fire' : 'water';
        this.showTimer = 6.2;
        this.autoShowCooldown = 18.0;
      }
    }

    if (this.activeShow !== 'none') {
      this.showTimer -= dt;
      if (this.showTimer <= 0) {
        this.activeShow = 'none';
      }
    }

    const targetJawRot = this.activeShow !== 'none' ? -0.46 : -0.18;
    this.lowerJaw.rotation.z = THREE.MathUtils.damp(this.lowerJaw.rotation.z, targetJawRot, 8, dt);

    if (this.activeShow === 'none') {
      this.showLight.intensity = THREE.MathUtils.damp(this.showLight.intensity, 0, 8, dt);
      for (let i = 0; i < this.plumes.length; i++) {
        this.plumes[i].mesh.visible = false;
      }
      return;
    }

    const isFire = this.activeShow === 'fire';
    this.showLight.color.setHex(isFire ? 0xf97316 : 0x38bdf8);
    const flicker = isFire ? 6.5 + Math.sin(this.animTimer * 28) * 1.6 : 3.6;
    this.showLight.intensity = THREE.MathUtils.damp(this.showLight.intensity, flicker, 10, dt);

    // Aligned cleanly with the sculpted Lý-dynasty Dragon Head mouth opening!
    const nozzleX = 68.45;
    const nozzleY = 13.48;

    for (let i = 0; i < this.plumes.length; i++) {
      const p = this.plumes[i];
      p.mesh.visible = true;
      const t = (this.animTimer * (isFire ? 1.48 : 1.85) + p.phase) % 1.0;

      if (isFire) {
        if (i >= 38) {
          const smokeReach = 6.2 + t * 14.0;
          const smokeLift = 1.7 + t * 5.4 + p.spreadY * 0.8;
          p.mesh.position.set(
            nozzleX + smokeReach,
            nozzleY + smokeLift,
            p.spreadZ * (0.8 + t * 1.4)
          );
          if (i % 3 === 0) {
            p.mesh.scale.setScalar(0.18);
            p.mat.color.setHex(0xfde047);
            p.mat.opacity = (1.0 - t) * 0.95;
          } else {
            p.mesh.scale.setScalar(1.25 + t * 3.9);
            p.mat.color.setHex(t < 0.4 ? 0x7c2d12 : 0x334155);
            p.mat.opacity = Math.sin(t * Math.PI) * 0.34;
          }
        } else {
          const reach = t * 15.6;
          const lift = t * 2.35 + p.spreadY * t * 1.15;
          const lat = p.spreadZ * t * 1.35;
          p.mesh.position.set(nozzleX + reach, nozzleY + lift, lat);

          const scale = 0.45 + t * 3.2;
          p.mesh.scale.setScalar(scale);
          p.mesh.rotation.set(this.animTimer * 2.2 + i, this.animTimer * 1.5, i);

          if (t < 0.24) {
            p.mat.color.setHex(0xfef9c3);
          } else if (t < 0.62) {
            p.mat.color.setHex(0xf97316);
          } else {
            p.mat.color.setHex(0xea580c);
          }
          p.mat.opacity = Math.sin(t * Math.PI) * 0.88;
        }
      } else {
        const reach = t * 18.2;
        const arcY = t * 3.8 - t * t * 7.0 + p.spreadY * t * 0.7;
        const lat = p.spreadZ * t * 1.25;
        p.mesh.position.set(nozzleX + reach, nozzleY + arcY, lat);

        const scale = 0.35 + t * 2.35;
        p.mesh.scale.set(scale * 1.35, scale * 0.85, scale * 0.85);

        p.mat.color.setHex(t < 0.42 ? 0xf8fafc : 0x7dd3fc);
        p.mat.opacity = Math.sin(t * Math.PI) * 0.76;
      }
    }
  }

  private buildParabolicRibbon(
    segments: number,
    zMin: number,
    zMax: number,
    yOffset: number,
    uvRepeatY: number = 1
  ): THREE.BufferGeometry {
    const halfSpan = DragonBridge.HALF_SPAN;
    const totalSpan = halfSpan * 2;
    const geo = new THREE.BufferGeometry();
    const pos: number[] = [];
    const uvs: number[] = [];
    const ind: number[] = [];

    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const x = -halfSpan + u * totalSpan;
      const normX = x / halfSpan;
      const y = 3.0 + 5.8 * (1 - normX * normX) + yOffset;

      pos.push(x, y, zMin, x, y, zMax);
      uvs.push(0, u * uvRepeatY, 1, u * uvRepeatY);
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

  public setNightMode(isNight: boolean, intensity: number) {
    this.isNightActive = isNight;
    for (let i = 0; i < this.ledLights.length; i++) {
      this.ledLights[i].visible = isNight;
    }
    this.dragonMat.emissive.setHex(0xd97706);
    this.dragonHeadMat.emissive.setHex(0xd97706);
    this.dragonMat.emissiveIntensity = isNight ? 0.65 * intensity : 0.14;
    this.dragonHeadMat.emissiveIntensity = isNight ? 0.72 * intensity : 0.16;
    this.lampBulbs.emissiveIntensity = isNight ? 1.85 : 0.18;
  }
}
