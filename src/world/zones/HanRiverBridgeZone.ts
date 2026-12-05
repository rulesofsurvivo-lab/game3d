/**
 * HanRiverBridgeZone V3.0: Authentic Cầu Quay Sông Hàn (90° Rotating Cable-Stayed Swing Bridge — Image 5)
 * - Grade-separated span (X = -124.0m..+124.0m at Z = +135, crownY = 9.2m) clearing Đường Bạch Đằng &
 *   Đường Trần Hưng Đạo via high-clearance underpasses (`gầm chui`) + granite approach ramps.
 * - 4 Walkable Helical Spiral Pedestrian Staircases (`thang xoắn đi bộ trụ tròn xanh dương`) at X = ±58.0m.
 * - Interactive 90-Degree Central Cable-Stayed Swing Span (`X = -38.4m..+38.4m`) pivoting on the stepped
 *   white/violet LED central turntable drum pier, framed by Twin Sculpted Hourglass Concrete River Fender
 *   Piers (`2 trụ định vị đồng hồ cát dưới sông` — exact match to Image 5!) and automated safety boom barriers.
 */
import * as THREE from 'three';
import { CityZone, ZoneBounds } from './CityZone';
import { BoxCollider, CollisionSystem } from '../CollisionSystem';
import { TextureGenerator } from '../textures/TextureGenerator';
import {
  ALL_SPIRAL_STAIRS,
  BRIDGE_SPAN_HALF_X,
  HAN_BRIDGE_CENTER_Z,
  HAN_BRIDGE_CROWN_Y,
  HAN_BRIDGE_HALF_W,
  HAN_BRIDGE_SWING_HALF_X,
  OVERPASS_PORTAL_X,
  SPIRAL_STAIR_X,
  buildBridgeDeckRibbon,
  buildHelicalSpiralStaircaseMesh,
  buildOverpassPortalAndRampGroup,
  buildProfileExtrusionAlongBridge,
  computeBridgeDeckY,
} from '../landmarks/BridgeInfrastructure';

export class HanRiverBridgeZone implements CityZone {
  public readonly id = 'zone_han_river_bridge';
  public readonly name = 'Cầu Sông Hàn (Cầu Quay Dây Văng 90°)';
  public readonly bounds: ZoneBounds = { minX: -126, maxX: 126, minZ: 92, maxZ: 178 };
  public readonly mesh: THREE.Group;

  private collisionSystem?: CollisionSystem;
  private colliders: BoxCollider[] = [];
  private swingSpanGroup!: THREE.Group;
  private barrierPivots: THREE.Group[] = [];

  private ledMatPrimary: THREE.MeshStandardMaterial;
  private ledMatSecondary: THREE.MeshStandardMaterial;
  private turntableGlowMat: THREE.MeshStandardMaterial;
  private crownStarMat: THREE.MeshStandardMaterial;
  private lampBulbMat: THREE.MeshStandardMaterial;
  private underpassBulbs!: THREE.MeshStandardMaterial;
  private warningBeaconMat: THREE.MeshStandardMaterial;

  private animTimer: number = 0;
  private isNight: boolean = false;
  private targetSwingOpen: boolean = false;
  private currentSwingAngle: number = 0; // 0 .. Math.PI / 2
  private currentBarrierPitch: number = 1.42; // 1.42 rad = upright open, 0 rad = horizontal closed

  constructor(collisionSystem?: CollisionSystem) {
    this.collisionSystem = collisionSystem;
    this.mesh = new THREE.Group();
    this.mesh.name = 'HanRiverBridgeZone';

    this.ledMatPrimary = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.16,
      roughness: 0.25,
    });
    this.ledMatSecondary = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0x7e22ce,
      emissiveIntensity: 0.16,
      roughness: 0.25,
    });
    this.turntableGlowMat = new THREE.MeshStandardMaterial({
      color: 0xf5f3ff,
      emissive: 0xc084fc,
      emissiveIntensity: 0.22,
      roughness: 0.2,
    });
    this.crownStarMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe0f2fe,
      emissiveIntensity: 0.45,
      roughness: 0.15,
    });
    this.lampBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.18,
      roughness: 0.15,
    });
    this.warningBeaconMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xef4444,
      emissiveIntensity: 0.2,
      roughness: 0.2,
    });
  }

  public toggleSwing(): boolean {
    this.targetSwingOpen = !this.targetSwingOpen;
    return this.targetSwingOpen;
  }

  public setSwingOpen(open: boolean) {
    this.targetSwingOpen = open;
  }

  public isSwungOpen(): boolean {
    return this.targetSwingOpen || this.currentSwingAngle > 0.05;
  }

  public getSwingAngleDeg(): number {
    return Math.round(THREE.MathUtils.radToDeg(this.currentSwingAngle));
  }

  public init() {
    const centerZ = HAN_BRIDGE_CENTER_Z; // 135
    const hw = HAN_BRIDGE_HALF_W; // 7.6
    const crownY = HAN_BRIDGE_CROWN_Y; // 9.2
    const swingHalf = HAN_BRIDGE_SWING_HALF_X; // 38.4

    const asphaltSet = TextureGenerator.clonePBRSet(TextureGenerator.getAsphaltPBRSet(), 2, 18);
    const roadMat = TextureGenerator.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: asphaltSet.map,
        normalMap: asphaltSet.normalMap,
        roughnessMap: asphaltSet.roughnessMap,
        roughness: 0.7,
        metalness: 0.06,
        clearcoat: 0.38,
        clearcoatRoughness: 0.22,
      }),
      1.05,
      1.0,
      true
    );

    const concreteSet = TextureGenerator.clonePBRSet(TextureGenerator.getConcreteWallPBRSet(), 4, 2);
    const concreteMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: concreteSet.map,
        normalMap: concreteSet.normalMap,
        roughness: 0.72,
        color: 0xe2e8f0,
      }),
      1.05,
      0.8
    );

    const graniteSet = TextureGenerator.clonePBRSet(TextureGenerator.getGranitePBRSet(), 1.5, 22);
    const walkMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: graniteSet.map,
        normalMap: graniteSet.normalMap,
        roughnessMap: graniteSet.roughnessMap,
        roughness: 0.64,
      }),
      1.05,
      0.85,
      true
    );

    const railSteelMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.24,
      metalness: 0.84,
    });

    const yellowLineMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const whiteLineMat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    // Helper to build a deck section (either fixed world viaduct or local swing span centered at Z=0)
    const populateDeckSection = (
      targetGroup: THREE.Group,
      xStart: number,
      xEnd: number,
      zOffset: number,
      segs: number,
      skipSpiralGateway: boolean
    ) => {
      // Box girder (only where elevated above solid ramp |x| < 86.4)
      const gStart = Math.max(xStart, -OVERPASS_PORTAL_X - 0.3);
      const gEnd = Math.min(xEnd, OVERPASS_PORTAL_X + 0.3);
      if (gEnd - gStart > 1.0) {
        const girderProfile: Array<[number, number]> = [
          [-0.02, zOffset - hw],
          [-0.32, zOffset - hw + 0.25],
          [-1.0, zOffset - hw + 1.65],
          [-1.0, zOffset + hw - 1.65],
          [-0.32, zOffset + hw - 0.25],
          [-0.02, zOffset + hw],
        ];
        const girderMesh = new THREE.Mesh(
          buildProfileExtrusionAlongBridge(gStart, gEnd, Math.max(12, Math.round(segs * 0.75)), crownY, girderProfile),
          concreteMat
        );
        girderMesh.castShadow = true;
        girderMesh.receiveShadow = true;
        targetGroup.add(girderMesh);

        // Side fascia LED strips
        for (const flank of [-1, 1]) {
          const ledProfile: Array<[number, number]> = [
            [-0.14, zOffset + flank * (hw + 0.02)],
            [-0.28, zOffset + flank * (hw + 0.02)],
            [-0.28, zOffset + flank * (hw - 0.06)],
            [-0.14, zOffset + flank * (hw - 0.06)],
          ];
          targetGroup.add(
            new THREE.Mesh(
              buildProfileExtrusionAlongBridge(gStart, gEnd, 20, crownY, ledProfile),
              this.ledMatPrimary
            )
          );
        }
      }

      // 4-Lane Asphalt Carriageway
      const roadW = hw - 1.85;
      const roadMesh = new THREE.Mesh(
        buildBridgeDeckRibbon(xStart, xEnd, segs, zOffset - roadW, zOffset + roadW, crownY, 0.02, (xEnd - xStart) / 7, 1.8),
        roadMat
      );
      roadMesh.receiveShadow = true;
      targetGroup.add(roadMesh);

      // Double yellow center line + dashed lane dividers
      for (const yz of [-0.14, 0.14]) {
        targetGroup.add(
          new THREE.Mesh(
            buildBridgeDeckRibbon(xStart + 0.4, xEnd - 0.4, segs, zOffset + yz - 0.05, zOffset + yz + 0.05, crownY, 0.036),
            yellowLineMat
          )
        );
      }
      for (const lz of [-2.85, 2.85]) {
        for (let dx = xStart + 2.0; dx <= xEnd - 3.2; dx += 5.2) {
          targetGroup.add(
            new THREE.Mesh(
              buildBridgeDeckRibbon(dx, dx + 2.3, 2, zOffset + lz - 0.055, zOffset + lz + 0.055, crownY, 0.036),
              whiteLineMat
            )
          );
        }
      }

      // Raised Outer Granite Sidewalks + Guardrails + Lamps
      for (const flank of [-1, 1] as const) {
        const swMin = flank > 0 ? zOffset + roadW : zOffset - hw;
        const swMax = flank > 0 ? zOffset + hw : zOffset - roadW;
        const swMesh = new THREE.Mesh(
          buildBridgeDeckRibbon(xStart, xEnd, segs, swMin, swMax, crownY, 0.15, (xEnd - xStart) / 4, 1),
          walkMat
        );
        swMesh.receiveShadow = true;
        targetGroup.add(swMesh);

        // Build railing segments, skipping X = ±58.0m spiral staircase gateways when on fixed viaducts!
        const railRanges: Array<[number, number]> = [];
        if (skipSpiralGateway && xStart < -SPIRAL_STAIR_X && xEnd > -SPIRAL_STAIR_X) {
          railRanges.push([xStart + 0.5, -SPIRAL_STAIR_X - 1.68]);
          railRanges.push([-SPIRAL_STAIR_X + 1.68, xEnd - 0.2]);
        } else if (skipSpiralGateway && xStart < SPIRAL_STAIR_X && xEnd > SPIRAL_STAIR_X) {
          railRanges.push([xStart + 0.2, SPIRAL_STAIR_X - 1.68]);
          railRanges.push([SPIRAL_STAIR_X + 1.68, xEnd - 0.5]);
        } else {
          railRanges.push([xStart + 0.25, xEnd - 0.25]);
        }

        const rz = zOffset + flank * (hw - 0.1);
        for (const [rx0, rx1] of railRanges) {
          if (rx1 - rx0 < 1.0) continue;
          const rSteps = Math.max(8, Math.round((rx1 - rx0) / 2.2));
          const topPts: THREE.Vector3[] = [];
          const midPts: THREE.Vector3[] = [];
          for (let k = 0; k <= rSteps; k++) {
            const rx = rx0 + (k / rSteps) * (rx1 - rx0);
            const ry = computeBridgeDeckY(rx, crownY) + 0.15;
            topPts.push(new THREE.Vector3(rx, ry + 1.04, rz));
            midPts.push(new THREE.Vector3(rx, ry + 0.58, rz));

            const post = new THREE.Mesh(
              new THREE.CylinderGeometry(0.036, 0.042, 1.06, 8),
              railSteelMat
            );
            post.position.set(rx, ry + 0.53, rz);
            targetGroup.add(post);
          }
          targetGroup.add(
            new THREE.Mesh(
              new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topPts), rSteps * 2, 0.042, 8, false),
              railSteelMat
            )
          );
          targetGroup.add(
            new THREE.Mesh(
              new THREE.TubeGeometry(new THREE.CatmullRomCurve3(midPts), rSteps * 2, 0.026, 6, false),
              railSteelMat
            )
          );
        }

        // Streetlamps along sidewalk
        for (let lx = Math.ceil((xStart + 5) / 18) * 18; lx <= xEnd - 5; lx += 18) {
          if (Math.abs(Math.abs(lx) - SPIRAL_STAIR_X) < 4.5 || Math.abs(lx) < 6) continue;
          const ly = computeBridgeDeckY(lx, crownY) + 0.15;
          const lz = zOffset + flank * (hw - 0.32);
          const inDir = -flank;

          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 5.2, 8), railSteelMat);
          pole.position.set(lx, ly + 2.6, lz);
          pole.castShadow = true;
          targetGroup.add(pole);

          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 1.45), railSteelMat);
          arm.position.set(lx, ly + 5.18, lz + inDir * 0.65);
          targetGroup.add(arm);

          const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.46), this.lampBulbMat);
          bulb.position.set(lx, ly + 5.11, lz + inDir * 1.22);
          targetGroup.add(bulb);
        }
      }
    };

    // 1. FIXED WEST & EAST APPROACH VIADUCT SPANS (-124..-38.6 & +38.6..+124)
    populateDeckSection(this.mesh, -BRIDGE_SPAN_HALF_X, -swingHalf - 0.25, centerZ, 36, true);
    populateDeckSection(this.mesh, swingHalf + 0.25, BRIDGE_SPAN_HALF_X, centerZ, 36, true);

    // Hammerhead Concrete Swing-Joint River Piers at X = ±39.5m (Exact match to Image 5 left & right!)
    for (const pierX of [-39.5, 39.5]) {
      const topY = computeBridgeDeckY(pierX, crownY) - 0.96;
      const capBeam = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 1.35, hw * 2 - 0.4),
        concreteMat
      );
      capBeam.position.set(pierX, topY - 0.65, centerZ);
      capBeam.castShadow = true;
      this.mesh.add(capBeam);

      const riverCol = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, topY - 1.2, 6.8),
        concreteMat
      );
      riverCol.position.set(pierX, (topY - 1.2) * 0.5, centerZ);
      riverCol.castShadow = true;
      this.mesh.add(riverCol);

      // Automated Red/White Safety Boom Barrier Arms at X = ±39.2m before the swing joint!
      const sideSign = Math.sign(pierX);
      const deckY = computeBridgeDeckY(pierX, crownY);
      for (const zGate of [-hw + 2.1, hw - 2.1]) {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 1.25, 0.28),
          new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 })
        );
        post.position.set(pierX + sideSign * 0.6, deckY + 0.62, centerZ + zGate);
        this.mesh.add(post);

        const beacon = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 10, 10),
          this.warningBeaconMat
        );
        beacon.position.set(pierX + sideSign * 0.6, deckY + 1.32, centerZ + zGate);
        this.mesh.add(beacon);

        const pivot = new THREE.Group();
        pivot.position.set(pierX + sideSign * 0.6, deckY + 1.02, centerZ + zGate);
        const armLen = 5.4;
        const armDir = zGate > 0 ? -1 : 1;
        const boomBar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.055, armLen, 8),
          new THREE.MeshStandardMaterial({ color: 0xfef2f2, roughness: 0.35 })
        );
        boomBar.rotation.x = Math.PI * 0.5;
        boomBar.position.z = armDir * (armLen * 0.5);
        pivot.add(boomBar);

        // Red warning stripes along boom arm
        for (let s = 0.8; s < armLen; s += 1.4) {
          const band = new THREE.Mesh(
            new THREE.CylinderGeometry(0.062, 0.062, 0.55, 8),
            new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
          );
          band.rotation.x = Math.PI * 0.5;
          band.position.z = armDir * s;
          pivot.add(band);
        }

        pivot.rotation.x = armDir * this.currentBarrierPitch;
        pivot.userData.armDir = armDir;
        this.barrierPivots.push(pivot);
        this.mesh.add(pivot);
      }
    }

    // Overpass Concrete Portal Piers + Inclined Granite Approach Ramps (|X| = 86..124)
    const { group: portalRampGroup, underpassBulbs } = buildOverpassPortalAndRampGroup({
      centerZ,
      halfWidth: hw,
      crownY,
      includePlantedRampMedian: true,
      medianHalfWidth: 1.05,
    });
    this.underpassBulbs = underpassBulbs;
    this.mesh.add(portalRampGroup);

    // 4 Walkable Helical Spiral Pedestrian Staircases at X = ±58.0m
    for (const spec of ALL_SPIRAL_STAIRS) {
      if (Math.abs(spec.bridgeCenterZ - centerZ) < 1.0) {
        this.mesh.add(buildHelicalSpiralStaircaseMesh(spec));
      }
    }

    // 2. STEPPED CENTRAL RIVER TURNTABLE PIER + TWIN SCULPTED HOURGLASS GUIDE PIERS (IMAGE 5!)
    const turntableBase = new THREE.Group();
    turntableBase.position.set(0, 0, centerZ);

    // Lower octagonal/circular river caisson skirt with glowing violet/white LED collar (Image 5!)
    const lowerCaisson = new THREE.Mesh(
      new THREE.CylinderGeometry(8.2, 9.2, 2.2, 28),
      concreteMat
    );
    lowerCaisson.position.y = 1.65;
    lowerCaisson.receiveShadow = true;
    turntableBase.add(lowerCaisson);

    const lowerGlowRing = new THREE.Mesh(
      new THREE.CylinderGeometry(8.35, 8.55, 0.35, 28),
      this.turntableGlowMat
    );
    lowerGlowRing.position.y = 2.65;
    turntableBase.add(lowerGlowRing);

    const mainDrumPier = new THREE.Mesh(
      new THREE.CylinderGeometry(6.4, 7.1, 4.8, 28),
      concreteMat
    );
    mainDrumPier.position.y = 5.1;
    mainDrumPier.castShadow = true;
    mainDrumPier.receiveShadow = true;
    turntableBase.add(mainDrumPier);

    const upperGlowCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(6.65, 6.65, 0.55, 28),
      this.turntableGlowMat
    );
    upperGlowCollar.position.y = 7.35;
    turntableBase.add(upperGlowCollar);

    const slewingGear = new THREE.Mesh(
      new THREE.CylinderGeometry(6.85, 6.85, 0.42, 28),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.32 })
    );
    slewingGear.position.y = 7.82;
    turntableBase.add(slewingGear);

    this.mesh.add(turntableBase);

    // Twin Sculpted Hourglass Concrete Guide/Rest Piers in the River at Z = 135 ± 37.6m (Exact match to Image 5!)
    const hourglassPoints = [
      new THREE.Vector2(0.0, 0.8),
      new THREE.Vector2(1.45, 0.8),
      new THREE.Vector2(1.25, 2.2),
      new THREE.Vector2(0.78, 4.6),
      new THREE.Vector2(0.72, 6.1),
      new THREE.Vector2(1.42, 7.55),
      new THREE.Vector2(1.52, 7.95),
      new THREE.Vector2(0.0, 7.95),
    ];
    const hourglassGeo = new THREE.LatheGeometry(hourglassPoints, 24);
    const whitePierMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.42,
      metalness: 0.08,
    });

    for (const zDir of [-1, 1]) {
      const hgPier = new THREE.Mesh(hourglassGeo, whitePierMat);
      // Offset slightly in X so when the 15.2m-wide span rotates 90°, the hourglass pier stands right beside the swung tip (Image 5!)
      hgPier.position.set(zDir * 9.2, 0, centerZ + zDir * 35.8);
      hgPier.castShadow = true;
      hgPier.receiveShadow = true;
      this.mesh.add(hgPier);

      // Navigation fender beacon post near the hourglass pier (Image 5!)
      const navPost = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.18, 3.6, 10),
        new THREE.MeshStandardMaterial({ color: zDir < 0 ? 0xdc2626 : 0x16a34a, roughness: 0.4 })
      );
      navPost.position.set(zDir * 13.5, 2.8, centerZ + zDir * 41.5);
      this.mesh.add(navPost);
    }

    // 3. CENTRAL 90°-ROTATING CABLE-STAYED SWING SPAN GROUP (`swingSpanGroup` pivoted at (0, 0, 135))
    this.swingSpanGroup = new THREE.Group();
    this.swingSpanGroup.name = 'HanBridgeRotatingSpan';
    this.swingSpanGroup.position.set(0, 0, centerZ);

    // Populate central deck in local coordinates (zOffset = 0 inside swingSpanGroup!)
    populateDeckSection(this.swingSpanGroup, -swingHalf, swingHalf, 0, 28, false);

    // 29-Meter Central A-Frame Cable-Stayed Pylon mounted ON `swingSpanGroup` so it rotates 90° with the deck!
    const pylonWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.34,
      metalness: 0.16,
    });
    const pylonBlueTrimMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.3,
      metalness: 0.45,
    });

    const legHeight = 27.6;
    const legTiltAngle = Math.atan2(7.6, 26.5);

    for (const sideSign of [-1, 1]) {
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(1.95, legHeight, 1.65),
        pylonWhiteMat
      );
      leg.position.set(0, 21.0, sideSign * 4.65);
      leg.rotation.x = -sideSign * legTiltAngle;
      leg.castShadow = true;
      this.swingSpanGroup.add(leg);

      const blueFlange = new THREE.Mesh(
        new THREE.BoxGeometry(2.05, legHeight - 1.5, 0.32),
        pylonBlueTrimMat
      );
      blueFlange.position.set(0, 21.0, sideSign * 4.65);
      blueFlange.rotation.x = -sideSign * legTiltAngle;
      this.swingSpanGroup.add(blueFlange);

      const legLed = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, legHeight - 2.2, 0.16),
        this.ledMatPrimary
      );
      legLed.position.set(0, 21.0, sideSign * 4.65);
      legLed.rotation.x = -sideSign * legTiltAngle;
      this.swingSpanGroup.add(legLed);
    }

    const lowerStrut = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.25, 9.4), pylonWhiteMat);
    lowerStrut.position.set(0, 19.4, 0);
    this.swingSpanGroup.add(lowerStrut);

    const upperStrut = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.15, 4.4), pylonWhiteMat);
    upperStrut.position.set(0, 28.2, 0);
    this.swingSpanGroup.add(upperStrut);

    // Sculpted Luminous Crown Lantern at Pylon Apex (Glowing bright white-cyan in Image 5!)
    const apexCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.45, 3.8, 12), this.crownStarMat);
    apexCrown.position.set(0, 35.2, 0);
    this.swingSpanGroup.add(apexCrown);

    for (const wingZ of [-1, 1]) {
      const crownWing = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.25, 3.6), this.crownStarMat);
      crownWing.position.set(0, 35.8, wingZ * 1.4);
      crownWing.rotation.x = wingZ * 0.35;
      this.swingSpanGroup.add(crownWing);
    }

    // Symmetric Fan-Arranged Steel Stay Cables anchored strictly within the rotating [-36.5..+36.5] span!
    const cableMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.08,
      roughness: 0.26,
      metalness: 0.52,
    });

    const stayAnchorXs = [8.5, 13.5, 18.5, 23.5, 28.5, 33.0, 36.8];
    stayAnchorXs.forEach((dist, idx) => {
      const topY = 26.8 + idx * 1.12;
      const topZAbs = THREE.MathUtils.lerp(2.2, 0.72, idx / (stayAnchorXs.length - 1));
      for (const xSign of [-1, 1]) {
        const deckX = xSign * dist;
        const deckY = computeBridgeDeckY(deckX, crownY) + 0.42;
        for (const zSign of [-1, 1]) {
          const start = new THREE.Vector3(0, topY, zSign * topZAbs);
          const end = new THREE.Vector3(deckX, deckY, zSign * (hw - 0.28));
          const vec = new THREE.Vector3().subVectors(end, start);
          const length = vec.length();

          const cable = new THREE.Mesh(
            new THREE.CylinderGeometry(0.068, 0.068, length, 6),
            cableMat
          );
          cable.position.copy(start).add(end).multiplyScalar(0.5);
          cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vec.normalize());
          this.swingSpanGroup.add(cable);
        }
      }
    });

    this.mesh.add(this.swingSpanGroup);

    // Approach Name Monuments placed cleanly at inland ramp entries (X = ±123m)
    this.createBridgeSignMonument(-122.5, 3.05, centerZ - 9.2, 'CẦU SÔNG HÀN', Math.PI / 2);
    this.createBridgeSignMonument(122.5, 3.05, centerZ + 9.2, 'CẦU SÔNG HÀN', -Math.PI / 2);
  }

  private createBridgeSignMonument(x: number, y: number, z: number, label: string, rotY: number) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.y = rotY;

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.3 });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.25, 0.5), stoneMat);
    plinth.position.y = 0.62;
    plinth.castShadow = true;
    group.add(plinth);

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 140);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 52px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 256, 66);
    ctx.fillStyle = '#bae6fd';
    ctx.font = '600 24px sans-serif';
    ctx.fillText('BIỂU TƯỢNG CẦU QUAY 90° ĐÀ NẴNG', 256, 118);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const plateMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });
    for (const pz of [-0.26, 0.26]) {
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.95, 0.98), plateMat);
      if (pz < 0) plate.rotation.y = Math.PI;
      plate.position.set(0, 0.65, pz);
      group.add(plate);
    }

    this.mesh.add(group);
  }

  public update(dt: number) {
    this.animTimer += dt;

    // 1. Sequence safety barrier arms + smooth 90° hydraulic turntable rotation!
    const targetBarrier = this.targetSwingOpen || this.currentSwingAngle > 0.03 ? 0.0 : 1.42;
    this.currentBarrierPitch = THREE.MathUtils.damp(
      this.currentBarrierPitch,
      targetBarrier,
      6.5,
      dt
    );
    for (let i = 0; i < this.barrierPivots.length; i++) {
      const p = this.barrierPivots[i];
      p.rotation.x = (p.userData.armDir as number) * this.currentBarrierPitch;
    }

    // Only begin swinging open once safety barriers have lowered (< 0.35 rad), or close anytime
    const targetAngle =
      this.targetSwingOpen && this.currentBarrierPitch < 0.38
        ? Math.PI * 0.5
        : this.targetSwingOpen
        ? this.currentSwingAngle
        : 0.0;

    this.currentSwingAngle = THREE.MathUtils.damp(this.currentSwingAngle, targetAngle, 1.35, dt);
    if (Math.abs(this.currentSwingAngle - targetAngle) < 0.002) {
      this.currentSwingAngle = targetAngle;
    }

    if (this.swingSpanGroup) {
      this.swingSpanGroup.rotation.y = this.currentSwingAngle;
    }
    this.collisionSystem?.setHanBridgeSwingAngle(this.currentSwingAngle);

    // Warning beacon flash when barriers are active
    if (this.isSwungOpen()) {
      const flash = Math.sin(this.animTimer * 10) > 0 ? 2.4 : 0.25;
      this.warningBeaconMat.emissiveIntensity = flash;
    } else {
      this.warningBeaconMat.emissiveIntensity = 0.12;
    }

    // 2. Night multi-color LED cycle matching Image 5 (Cyan-White & Royal Violet)
    if (this.isNight) {
      const hue1 = 0.55 + Math.sin(this.animTimer * 0.35) * 0.08;
      const hue2 = 0.77 + Math.cos(this.animTimer * 0.35) * 0.06;
      this.ledMatPrimary.color.setHSL(hue1, 0.85, 0.62);
      this.ledMatPrimary.emissive.setHSL(hue1, 0.9, 0.52);
      this.ledMatSecondary.color.setHSL(hue2, 0.85, 0.62);
      this.ledMatSecondary.emissive.setHSL(hue2, 0.9, 0.52);
    }
  }

  public getColliders(): BoxCollider[] {
    return this.colliders;
  }

  public setNightMode(isNight: boolean, intensity: number) {
    this.isNight = isNight;
    const glow = isNight ? 1.75 * Math.max(0.65, intensity) : 0.08;
    this.ledMatPrimary.emissiveIntensity = glow;
    this.ledMatSecondary.emissiveIntensity = glow;
    this.turntableGlowMat.emissiveIntensity = isNight ? 2.1 * Math.max(0.7, intensity) : 0.12;
    this.crownStarMat.emissiveIntensity = isNight ? 2.8 : 0.35;
    this.lampBulbMat.emissiveIntensity = isNight ? 1.85 : 0.12;
    if (this.underpassBulbs) {
      this.underpassBulbs.emissiveIntensity = isNight ? 1.85 : 0.65;
    }
  }

  public dispose() {}
}
