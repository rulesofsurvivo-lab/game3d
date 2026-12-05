/**
 * TranThiLyBridgeZone V2.1: Iconic Cầu Trần Thị Lý (Z = -155, X: -71.0 to +71.0)
 * Terminates flush at ±71.0m riverside avenue edges with solid granite stone abutments,
 * soaring 12°-inclined single pylon, and thicker anti-aliased brushed-steel sail stay-cables
 * (eliminating distant purple sub-pixel dotted lines in daylight!).
 */
import * as THREE from 'three';
import { CityZone, ZoneBounds } from './CityZone';
import { BoxCollider } from '../CollisionSystem';
import { TextureGenerator } from '../textures/TextureGenerator';

export class TranThiLyBridgeZone implements CityZone {
  public readonly id = 'zone_tran_thi_ly_bridge';
  public readonly name = 'Cầu Trần Thị Lý (Cánh Buồm Sông Hàn)';
  public readonly bounds: ZoneBounds = { minX: -76, maxX: 76, minZ: -170, maxZ: -140 };
  public readonly mesh: THREE.Group;

  private readonly centerZ = -155;
  private readonly spanHalfX = 71.0;
  private pylonLedMat!: THREE.MeshStandardMaterial;
  private cableMat!: THREE.MeshStandardMaterial;
  private lampBulbMat!: THREE.MeshStandardMaterial;
  private isNightActive: boolean = false;
  private animTimer: number = 0;

  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.name = 'TranThiLyBridgeZone';
  }

  private deckYAt(x: number): number {
    const normX = x / this.spanHalfX;
    return 3.0 + 5.0 * Math.max(0, 1 - normX * normX);
  }

  public init() {
    const segments = 64;
    const bridgeWidth = 15.2;
    const halfW = bridgeWidth / 2;

    const asphaltSet = TextureGenerator.clonePBRSet(TextureGenerator.getAsphaltPBRSet(), 2, 22);
    const asphaltMat = TextureGenerator.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: asphaltSet.map,
        normalMap: asphaltSet.normalMap,
        roughnessMap: asphaltSet.roughnessMap,
        aoMap: asphaltSet.aoMap,
        roughness: 0.72,
        metalness: 0.06,
        clearcoat: 0.4,
        clearcoatRoughness: 0.22,
      }),
      1.1,
      1.0,
      true
    );

    const graniteSet = TextureGenerator.clonePBRSet(TextureGenerator.getGranitePBRSet(), 1.2, 26);
    const walkMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: graniteSet.map,
        normalMap: graniteSet.normalMap,
        roughnessMap: graniteSet.roughnessMap,
        roughness: 0.65,
      }),
      1.1,
      0.85,
      true
    );

    const abutmentGranite = TextureGenerator.clonePBRSet(TextureGenerator.getGranitePBRSet(), 3, 3);
    const abutmentStoneMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: abutmentGranite.map,
        normalMap: abutmentGranite.normalMap,
        roughnessMap: abutmentGranite.roughnessMap,
        color: 0x94a3b8,
        roughness: 0.68,
        metalness: 0.08,
      }),
      1.25,
      0.85
    );

    const concreteSet = TextureGenerator.clonePBRSet(TextureGenerator.getConcreteWallPBRSet(), 2, 4);
    const pylonMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: concreteSet.map,
        normalMap: concreteSet.normalMap,
        color: 0xf1f5f9,
        roughness: 0.48,
        metalness: 0.1,
      }),
      1.0,
      0.85
    );

    const girderMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.72,
      roughness: 0.34,
    });

    this.pylonLedMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0xa855f7,
      emissiveIntensity: 0.05,
      roughness: 0.25,
    });

    // Clean architectural silver-white stay cables with 0.088m radius (no purple sub-pixel aliasing!)
    this.cableMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0xfde68a,
      emissiveIntensity: 0.02,
      metalness: 0.42,
      roughness: 0.32,
    });

    this.lampBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.15,
      roughness: 0.15,
    });

    // 1. PARABOLIC ROADWAY DECK & TAPERED BOX GIRDER (X: -71.0 to +71.0 at Z = -155)
    const deckGeo = this.buildRibbon(segments, -halfW, halfW, 0.01, 22);
    const deckMesh = new THREE.Mesh(deckGeo, asphaltMat);
    deckMesh.position.z = this.centerZ;
    deckMesh.receiveShadow = true;
    this.mesh.add(deckMesh);

    const underGirderGeo = this.buildTaperedGirder(segments, halfW);
    const underGirder = new THREE.Mesh(underGirderGeo, girderMat);
    underGirder.position.z = this.centerZ;
    underGirder.castShadow = true;
    underGirder.receiveShadow = true;
    this.mesh.add(underGirder);

    // Sidewalks
    [-halfW + 1.15, halfW - 1.15].forEach((zLocal) => {
      const swGeo = this.buildRibbon(segments, zLocal - 1.15, zLocal + 1.15, 0.13, 20);
      const sw = new THREE.Mesh(swGeo, walkMat);
      sw.position.z = this.centerZ;
      sw.receiveShadow = true;
      this.mesh.add(sw);
    });

    // Median & Lane markings
    const yellowMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.42,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const centerLine = new THREE.Mesh(this.buildRibbon(segments, -0.18, 0.18, 0.024, 1), yellowMat);
    centerLine.position.z = this.centerZ;
    this.mesh.add(centerLine);

    // Guardrails & Streetlamps terminated cleanly at X = ±70.8 (never protruding into avenues!)
    [-halfW, halfW].forEach((railOff) => {
      const sign = Math.sign(railOff);
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 48; i++) {
        const x = -70.8 + (i / 48) * 141.6;
        pts.push(new THREE.Vector3(x, this.deckYAt(x) + 1.06, this.centerZ + railOff));
      }
      const railCurve = new THREE.CatmullRomCurve3(pts);
      const rail = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 48, 0.065, 8, false), girderMat);
      this.mesh.add(rail);

      for (let x = -68; x <= 68; x += 5) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.06, 6), girderMat);
        post.position.set(x, this.deckYAt(x) + 0.53, this.centerZ + railOff);
        this.mesh.add(post);
      }

      for (let x = -56; x <= 56; x += 18.6) {
        const py = this.deckYAt(x);
        const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 4.4, 8), girderMat);
        lampPole.position.set(x, py + 2.2, this.centerZ + railOff - sign * 0.25);
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.42), this.lampBulbMat);
        bulb.position.set(x, py + 4.38, this.centerZ + railOff - sign * 0.85);
        this.mesh.add(lampPole, bulb);
      }
    });

    // 1b. SOLID GRANITE BRIDGE ABUTMENTS & PROMENADE PIERS
    this.buildSolidBridgeAbutment(-71.0, -47.0, bridgeWidth, abutmentStoneMat, pylonMat);
    this.buildSolidBridgeAbutment(47.0, 71.0, bridgeWidth, abutmentStoneMat, pylonMat);

    [-39.0, 39.0].forEach((colX) => {
      const topY = this.deckYAt(colX) - 0.9;
      const h = Math.max(1.0, topY - 2.9);
      [-5.0, 5.0].forEach((cz) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.04, h, 14), pylonMat);
        col.position.set(colX, 2.9 + h * 0.5, this.centerZ + cz);
        col.castShadow = true;
        this.mesh.add(col);
      });
    });

    // 2. RIVER PIERS & CENTRAL ISLAND
    [-24, 24].forEach((px) => {
      const topY = this.deckYAt(px) - 1.2;
      const h = topY - -2.4;
      const pier = new THREE.Mesh(new THREE.BoxGeometry(4.6, h, bridgeWidth + 0.6), pylonMat);
      pier.position.set(px, (-2.4 + topY) * 0.5, this.centerZ);
      pier.castShadow = true;
      this.mesh.add(pier);
    });

    const island = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 8.2, 3.6, 16), pylonMat);
    island.position.set(-4, 0.4, this.centerZ);
    this.mesh.add(island);

    // 3. ICONIC 12°-INCLINED SINGLE PYLON
    const pylonBaseX = -4.0;
    const pylonTopX = -12.2;
    const pylonTopY = 44.5;

    const pylonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(pylonBaseX + 1.4, 1.5, this.centerZ),
      new THREE.Vector3(pylonBaseX, 8.2, this.centerZ),
      new THREE.Vector3((pylonBaseX + pylonTopX) * 0.5, 26.0, this.centerZ),
      new THREE.Vector3(pylonTopX, pylonTopY, this.centerZ),
    ]);
    const pylonShaft = new THREE.Mesh(
      new THREE.TubeGeometry(pylonCurve, 24, 0.92, 8, false),
      pylonMat
    );
    pylonShaft.scale.set(1.35, 1.0, 0.52);
    pylonShaft.castShadow = true;
    this.mesh.add(pylonShaft);

    const ledSpine = new THREE.Mesh(
      new THREE.TubeGeometry(pylonCurve, 24, 0.2, 6, false),
      this.pylonLedMat
    );
    ledSpine.position.y = 0.25;
    this.mesh.add(ledSpine);

    // 4. TWIN 3D SAIL-SHAPED FAN STAY-CABLE PLANES (Crisp 0.088m anti-aliased steel stays!)
    for (let i = 0; i < 12; i++) {
      const t = i / 11;
      const anchorY = 20.5 + t * (pylonTopY - 21.5);
      const anchorX = THREE.MathUtils.lerp(pylonBaseX - 2.4, pylonTopX + 0.3, t);
      const deckX = 8.0 + t * 49.0;
      const deckY = this.deckYAt(deckX) + 0.16;

      const cableCurve = new THREE.LineCurve3(
        new THREE.Vector3(anchorX, anchorY, this.centerZ),
        new THREE.Vector3(deckX, deckY, this.centerZ)
      );
      const cable = new THREE.Mesh(
        new THREE.TubeGeometry(cableCurve, 2, 0.088, 6, false),
        this.cableMat
      );
      this.mesh.add(cable);
    }

    [-halfW + 0.2, halfW - 0.2].forEach((sideZ) => {
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        const anchorY = 23.5 + t * (pylonTopY - 24.5);
        const anchorX = THREE.MathUtils.lerp(pylonBaseX - 3.0, pylonTopX + 0.2, t);
        const deckX = -18.0 - t * 36.0;
        const deckY = this.deckYAt(deckX) + 0.25;

        const cableCurve = new THREE.LineCurve3(
          new THREE.Vector3(anchorX, anchorY, this.centerZ),
          new THREE.Vector3(deckX, deckY, this.centerZ + sideZ)
        );
        const cable = new THREE.Mesh(
          new THREE.TubeGeometry(cableCurve, 2, 0.082, 6, false),
          this.cableMat
        );
        this.mesh.add(cable);
      }
    });
  }

  private buildTaperedGirder(segments: number, halfW: number): THREE.BufferGeometry {
    const geo = new THREE.BufferGeometry();
    const pos: number[] = [];
    const ind: number[] = [];

    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const x = -this.spanHalfX + u * (this.spanHalfX * 2);
      const yTop = this.deckYAt(x);
      const edgeFade = THREE.MathUtils.smoothstep(this.spanHalfX - Math.abs(x), 0, 12);
      const depth = 0.16 + edgeFade * 0.98;
      const yBot = yTop - depth;

      pos.push(
        x, yTop, -halfW,
        x, yBot, -halfW + 0.85,
        x, yBot, halfW - 0.85,
        x, yTop, halfW
      );
    }
    for (let i = 0; i < segments; i++) {
      const a = i * 4;
      const b = (i + 1) * 4;
      ind.push(a + 1, b + 1, a + 2, b + 1, b + 2, a + 2);
      ind.push(a, b, a + 1, b, b + 1, a + 1);
      ind.push(a + 2, b + 2, a + 3, b + 2, b + 3, a + 3);
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(ind);
    geo.computeVertexNormals();
    return geo;
  }

  private buildSolidBridgeAbutment(
    xStart: number,
    xEnd: number,
    widthZ: number,
    stoneMat: THREE.Material,
    trimMat: THREE.Material
  ) {
    const steps = 12;
    const halfW = widthZ * 0.5;
    const baseY = 2.88;

    const geo = new THREE.BufferGeometry();
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = xStart + u * (xEnd - xStart);
      const topY = Math.max(baseY + 0.06, this.deckYAt(x) - 0.14);

      positions.push(
        x, baseY, this.centerZ - halfW,
        x, topY, this.centerZ - halfW,
        x, topY, this.centerZ + halfW,
        x, baseY, this.centerZ + halfW
      );
      uvs.push(u * 4, 0, u * 4, (topY - baseY) * 0.4, u * 4, (topY - baseY) * 0.4, u * 4, 0);
    }

    for (let i = 0; i < steps; i++) {
      const a = i * 4;
      const b = (i + 1) * 4;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
      indices.push(a + 2, b + 2, a + 3, b + 2, b + 3, a + 3);
    }
    const riverIdx = xStart < 0 ? steps * 4 : 0;
    if (xStart < 0) {
      indices.push(riverIdx, riverIdx + 3, riverIdx + 1, riverIdx + 3, riverIdx + 2, riverIdx + 1);
    } else {
      indices.push(0, 1, 3, 3, 1, 2);
    }

    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const wallMesh = new THREE.Mesh(geo, stoneMat);
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    this.mesh.add(wallMesh);

    const faceX = xStart < 0 ? xEnd : xStart;
    const faceTop = this.deckYAt(faceX) - 0.1;
    const faceH = Math.max(0.5, faceTop - baseY);
    const endCapBeam = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, faceH, widthZ + 0.5),
      trimMat
    );
    endCapBeam.position.set(faceX, baseY + faceH * 0.5, this.centerZ);
    endCapBeam.castShadow = true;
    this.mesh.add(endCapBeam);
  }

  private buildRibbon(
    segments: number,
    zMin: number,
    zMax: number,
    yOffset: number,
    uvRepeatY: number
  ): THREE.BufferGeometry {
    const geo = new THREE.BufferGeometry();
    const pos: number[] = [];
    const uvs: number[] = [];
    const ind: number[] = [];

    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const x = -this.spanHalfX + u * (this.spanHalfX * 2);
      const y = this.deckYAt(x) + yOffset;
      pos.push(x, y, zMin, x, y, zMax);
      uvs.push(0, u * uvRepeatY, 1, u * uvRepeatY);
    }
    for (let i = 0; i < segments; i++) {
      const p = i * 2;
      ind.push(p, p + 1, p + 2, p + 1, p + 3, p + 2);
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(ind);
    geo.computeVertexNormals();
    return geo;
  }

  public update(dt: number) {
    this.animTimer += dt;
    if (this.isNightActive) {
      const hue = 0.76 + Math.sin(this.animTimer * 0.45) * 0.14;
      this.pylonLedMat.emissive.setHSL(hue, 0.85, 0.55);
      this.pylonLedMat.color.setHSL(hue, 0.7, 0.7);
    }
  }

  public getColliders(): BoxCollider[] {
    return [];
  }

  public setNightMode(isNight: boolean, intensity: number) {
    this.isNightActive = isNight;
    if (!isNight) {
      this.pylonLedMat.color.setHex(0xe2e8f0);
    }
    this.pylonLedMat.emissiveIntensity = isNight ? 1.45 * Math.max(0.7, intensity) : 0.04;
    this.cableMat.emissiveIntensity = isNight ? 0.42 * Math.max(0.7, intensity) : 0.0;
    this.lampBulbMat.emissiveIntensity = isNight ? 1.65 : 0.12;
  }

  public dispose() {}
}
