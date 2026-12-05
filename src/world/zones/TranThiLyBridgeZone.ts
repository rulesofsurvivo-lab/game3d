/**
 * TranThiLyBridgeZone V3.0: Authentic Grade-Separated Cầu Trần Thị Lý (Z = -155, X = -124.0..+124.0)
 * - Soars over Đường Bạch Đằng & Đường Trần Hưng Đạo via high-clearance underpasses (`gầm chui`)
 *   with concrete portal piers, granite approach ramps, and planted green ramp medians.
 * - Includes 4 Walkable Helical Spiral Pedestrian Staircases (`thang xoắn đi bộ`) at X = ±58.0m.
 * - Features the iconic 12°-inclined sculpted sail pylon, central stay-cable median spine, and twin
 *   3D sail-shaped fan stay-cable planes.
 */
import * as THREE from 'three';
import { CityZone, ZoneBounds } from './CityZone';
import { BoxCollider } from '../CollisionSystem';
import { TextureGenerator } from '../textures/TextureGenerator';
import {
  ALL_SPIRAL_STAIRS,
  BRIDGE_SPAN_HALF_X,
  OVERPASS_PORTAL_X,
  SPIRAL_STAIR_X,
  TRAN_THI_LY_CENTER_Z,
  TRAN_THI_LY_CROWN_Y,
  TRAN_THI_LY_HALF_W,
  buildBridgeDeckRibbon,
  buildHelicalSpiralStaircaseMesh,
  buildOverpassPortalAndRampGroup,
  buildProfileExtrusionAlongBridge,
  computeBridgeDeckY,
} from '../landmarks/BridgeInfrastructure';

export class TranThiLyBridgeZone implements CityZone {
  public readonly id = 'zone_tran_thi_ly_bridge';
  public readonly name = 'Cầu Trần Thị Lý (Cánh Buồm Sông Hàn)';
  public readonly bounds: ZoneBounds = { minX: -126, maxX: 126, minZ: -172, maxZ: -138 };
  public readonly mesh: THREE.Group;

  private readonly centerZ = TRAN_THI_LY_CENTER_Z; // -155
  private readonly crownY = TRAN_THI_LY_CROWN_Y; // 9.0
  private readonly halfW = TRAN_THI_LY_HALF_W; // 7.6

  private pylonLedMat!: THREE.MeshStandardMaterial;
  private cableMat!: THREE.MeshStandardMaterial;
  private lampBulbMat!: THREE.MeshStandardMaterial;
  private underpassBulbs!: THREE.MeshStandardMaterial;
  private isNightActive: boolean = false;
  private animTimer: number = 0;

  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.name = 'TranThiLyBridgeZone';
  }

  public init() {
    const segments = 92;
    const span = BRIDGE_SPAN_HALF_X;
    const hw = this.halfW;
    const cz = this.centerZ;
    const crownY = this.crownY;

    const asphaltSet = TextureGenerator.clonePBRSet(TextureGenerator.getAsphaltPBRSet(), 2, 34);
    const asphaltMat = TextureGenerator.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: asphaltSet.map,
        normalMap: asphaltSet.normalMap,
        roughnessMap: asphaltSet.roughnessMap,
        aoMap: asphaltSet.aoMap,
        roughness: 0.7,
        metalness: 0.06,
        clearcoat: 0.38,
        clearcoatRoughness: 0.22,
      }),
      1.05,
      1.0,
      true
    );

    const graniteSet = TextureGenerator.clonePBRSet(TextureGenerator.getGranitePBRSet(), 1.4, 38);
    const walkMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: graniteSet.map,
        normalMap: graniteSet.normalMap,
        roughnessMap: graniteSet.roughnessMap,
        roughness: 0.65,
      }),
      1.05,
      0.85,
      true
    );

    const terracottaMedianPBR = TextureGenerator.getTerracottaBrickPBRSet(1.5, 36);
    const medianBrickMat = new THREE.MeshStandardMaterial({
      map: terracottaMedianPBR.map,
      normalMap: terracottaMedianPBR.normalMap,
      roughness: 0.72,
      metalness: 0.05,
    });

    const concreteSet = TextureGenerator.clonePBRSet(TextureGenerator.getConcreteWallPBRSet(), 3, 4);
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

    const railSteelMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.84,
      roughness: 0.24,
    });

    this.pylonLedMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0xa855f7,
      emissiveIntensity: 0.06,
      roughness: 0.25,
    });

    this.cableMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      emissive: 0xfde68a,
      emissiveIntensity: 0.03,
      metalness: 0.46,
      roughness: 0.3,
    });

    this.lampBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.15,
      roughness: 0.15,
    });

    const whiteStripeMat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    // 1. CONTINUOUS AERODYNAMIC STEEL-CONCRETE BOX GIRDER (-86.4m .. +86.4m)
    const girderProfile: Array<[number, number]> = [
      [-0.02, cz - hw],
      [-0.3, cz - hw + 0.3],
      [-1.02, cz - hw + 1.8],
      [-1.02, cz + hw - 1.8],
      [-0.3, cz + hw - 0.3],
      [-0.02, cz + hw],
    ];
    const girderMesh = new THREE.Mesh(
      buildProfileExtrusionAlongBridge(
        -OVERPASS_PORTAL_X - 0.4,
        OVERPASS_PORTAL_X + 0.4,
        64,
        crownY,
        girderProfile
      ),
      girderMat
    );
    girderMesh.castShadow = true;
    girderMesh.receiveShadow = true;
    this.mesh.add(girderMesh);

    // 2. 4-LANE ASPHALT ROADWAY + CENTRAL STAY-CABLE ANCHOR MEDIAN + SIDEWALKS (-124..+124)
    const roadW = hw - 1.9;
    const deckMesh = new THREE.Mesh(
      buildBridgeDeckRibbon(-span, span, segments, cz - roadW, cz + roadW, crownY, 0.02, 32, 2),
      asphaltMat
    );
    deckMesh.receiveShadow = true;
    this.mesh.add(deckMesh);

    // Central raised stay-cable anchor median (-88.4..+88.4)
    const centerMedian = new THREE.Mesh(
      buildBridgeDeckRibbon(-88.4, 88.4, 64, cz - 0.92, cz + 0.92, crownY, 0.16, 36, 1),
      medianBrickMat
    );
    centerMedian.receiveShadow = true;
    this.mesh.add(centerMedian);

    // Dashed white lane dividers
    for (const lz of [-3.25, 3.25]) {
      for (let dx = -span + 4; dx <= span - 6; dx += 5.4) {
        this.mesh.add(
          new THREE.Mesh(
            buildBridgeDeckRibbon(dx, dx + 2.4, 2, cz + lz - 0.055, cz + lz + 0.055, crownY, 0.036),
            whiteStripeMat
          )
        );
      }
    }

    // Outer Sidewalks + Guardrails (leaving clean gateways at X = ±58.0m for the 4 Spiral Staircases!)
    const railSegments: Array<[number, number]> = [
      [-span + 1.5, -SPIRAL_STAIR_X - 1.68],
      [-SPIRAL_STAIR_X + 1.68, SPIRAL_STAIR_X - 1.68],
      [SPIRAL_STAIR_X + 1.68, span - 1.5],
    ];

    for (const flank of [-1, 1] as const) {
      const swMin = flank > 0 ? cz + roadW : cz - hw;
      const swMax = flank > 0 ? cz + hw : cz - roadW;
      const sw = new THREE.Mesh(
        buildBridgeDeckRibbon(-span + 1.5, span - 1.5, segments, swMin, swMax, crownY, 0.15, 44, 1.2),
        walkMat
      );
      sw.receiveShadow = true;
      this.mesh.add(sw);

      const rz = cz + flank * (hw - 0.1);
      for (const [rx0, rx1] of railSegments) {
        const rSteps = Math.max(12, Math.round((rx1 - rx0) / 2.2));
        const topPts: THREE.Vector3[] = [];
        const midPts: THREE.Vector3[] = [];
        for (let i = 0; i <= rSteps; i++) {
          const rx = rx0 + (i / rSteps) * (rx1 - rx0);
          const ry = computeBridgeDeckY(rx, crownY) + 0.15;
          topPts.push(new THREE.Vector3(rx, ry + 1.05, rz));
          midPts.push(new THREE.Vector3(rx, ry + 0.58, rz));

          const post = new THREE.Mesh(
            new THREE.CylinderGeometry(0.038, 0.044, 1.06, 8),
            railSteelMat
          );
          post.position.set(rx, ry + 0.53, rz);
          this.mesh.add(post);
        }
        this.mesh.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topPts), rSteps * 2, 0.045, 8, false),
            railSteelMat
          )
        );
        this.mesh.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(midPts), rSteps * 2, 0.028, 6, false),
            railSteelMat
          )
        );
      }

      for (let lx = -108; lx <= 108; lx += 19.5) {
        if (Math.abs(Math.abs(lx) - SPIRAL_STAIR_X) < 4.5) continue;
        const py = computeBridgeDeckY(lx, crownY) + 0.15;
        const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 4.8, 8), girderMat);
        lampPole.position.set(lx, py + 2.4, cz + flank * (hw - 0.3));
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.44), this.lampBulbMat);
        bulb.position.set(lx, py + 4.78, cz + flank * (hw - 0.92));
        this.mesh.add(lampPole, bulb);
      }
    }

    // 3. OVERPASS PORTALS + SOLID GRANITE APPROACH RAMPS + 4 WALKABLE SPIRAL STAIRCASES
    const { group: portalRampGroup, underpassBulbs } = buildOverpassPortalAndRampGroup({
      centerZ: cz,
      halfWidth: hw,
      crownY,
      includePlantedRampMedian: true,
      medianHalfWidth: 0.92,
    });
    this.underpassBulbs = underpassBulbs;
    this.mesh.add(portalRampGroup);

    for (const spec of ALL_SPIRAL_STAIRS) {
      if (Math.abs(spec.bridgeCenterZ - cz) < 1.0) {
        this.mesh.add(buildHelicalSpiralStaircaseMesh(spec));
      }
    }

    // 4. RIVER PIERS & CENTRAL V-SHAPED PYLON CAISSON ISLAND
    for (const px of [-25.0, 25.0]) {
      const topY = computeBridgeDeckY(px, crownY) - 0.98;
      const h = topY - 0.2;
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.5, h, 20), pylonMat);
      pier.scale.set(1.0, 1.0, 2.4);
      pier.position.set(px, 0.2 + h * 0.5, cz);
      pier.castShadow = true;
      this.mesh.add(pier);
    }

    const island = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 8.4, 3.8, 20), pylonMat);
    island.position.set(-4, 1.4, cz);
    this.mesh.add(island);

    // 5. ICONIC 12°-INCLINED SCULPTED SINGLE PYLON & TWIN 3D SAIL STAY-CABLE PLANES
    const pylonBaseX = -4.0;
    const pylonTopX = -12.6;
    const pylonTopY = 46.5;

    const pylonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(pylonBaseX + 1.4, 2.2, cz),
      new THREE.Vector3(pylonBaseX, 9.2, cz),
      new THREE.Vector3((pylonBaseX + pylonTopX) * 0.5, 27.5, cz),
      new THREE.Vector3(pylonTopX, pylonTopY, cz),
    ]);
    const pylonShaft = new THREE.Mesh(
      new THREE.TubeGeometry(pylonCurve, 28, 1.02, 10, false),
      pylonMat
    );
    pylonShaft.scale.set(1.38, 1.0, 0.56);
    pylonShaft.castShadow = true;
    this.mesh.add(pylonShaft);

    const ledSpine = new THREE.Mesh(
      new THREE.TubeGeometry(pylonCurve, 28, 0.22, 8, false),
      this.pylonLedMat
    );
    ledSpine.position.y = 0.28;
    this.mesh.add(ledSpine);

    // East Sail Plane (14 stay cables anchored along the central brick median spine)
    for (let i = 0; i < 14; i++) {
      const t = i / 13;
      const anchorY = 21.0 + t * (pylonTopY - 22.0);
      const anchorX = THREE.MathUtils.lerp(pylonBaseX - 2.2, pylonTopX + 0.3, t);
      const deckX = 6.0 + t * 56.0;
      const deckY = computeBridgeDeckY(deckX, crownY) + 0.28;

      const cableCurve = new THREE.LineCurve3(
        new THREE.Vector3(anchorX, anchorY, cz),
        new THREE.Vector3(deckX, deckY, cz)
      );
      this.mesh.add(
        new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 2, 0.082, 6, false), this.cableMat)
      );
    }

    // West Twin Sail Planes (10 stay cables on each outer edge counter-balancing the inclined pylon)
    for (const sideZ of [-hw + 0.28, hw - 0.28]) {
      for (let i = 0; i < 10; i++) {
        const t = i / 9;
        const anchorY = 24.0 + t * (pylonTopY - 25.0);
        const anchorX = THREE.MathUtils.lerp(pylonBaseX - 2.8, pylonTopX + 0.2, t);
        const deckX = -16.0 - t * 44.0;
        const deckY = computeBridgeDeckY(deckX, crownY) + 0.32;

        const cableCurve = new THREE.LineCurve3(
          new THREE.Vector3(anchorX, anchorY, cz),
          new THREE.Vector3(deckX, deckY, cz + sideZ)
        );
        this.mesh.add(
          new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 2, 0.078, 6, false), this.cableMat)
        );
      }
    }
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
    this.pylonLedMat.emissiveIntensity = isNight ? 1.55 * Math.max(0.7, intensity) : 0.05;
    this.cableMat.emissiveIntensity = isNight ? 0.45 * Math.max(0.7, intensity) : 0.0;
    this.lampBulbMat.emissiveIntensity = isNight ? 1.75 : 0.12;
    if (this.underpassBulbs) {
      this.underpassBulbs.emissiveIntensity = isNight ? 1.85 : 0.65;
    }
  }

  public dispose() {}
}
