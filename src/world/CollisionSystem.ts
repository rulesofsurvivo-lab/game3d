/**
 * CollisionSystem V3.0: Multi-Level Grade-Separated Đà Nẵng Bridge & Spiral Stair Physics
 * - All 3 Han River bridges (Cầu Rồng Z=0, Cầu Sông Hàn Z=+135, Cầu Trần Thị Lý Z=-155) soar OVER
 *   the riverside promenades and Đường Bạch Đằng (X=-78) / Đường Trần Hưng Đạo (X=+78) with >= 3.65m
 *   vertical headroom (`gầm chui`), touching down smoothly onto inland boulevards at X = ±124.0m.
 * - Supports 12 Walkable Helical Spiral Pedestrian Staircases (`thang xoắn đi bộ` at X = ±58.0m)
 *   connecting ground-level riverside plazas (Y = 3.0m) directly to elevated bridge sidewalks.
 * - Supports live 90-degree rotation gating on Cầu Sông Hàn (`setHanBridgeSwingAngle`), stopping
 *   players and vehicles safely at the X = ±39.0m safety barriers while the central span is open.
 */
import * as THREE from 'three';
import {
  ALL_SPIRAL_STAIRS,
  BRIDGE_SPAN_HALF_X,
  CITY_GROUND_Y,
  DRAGON_BRIDGE_CROWN_Y,
  DRAGON_BRIDGE_HALF_W,
  HAN_BRIDGE_CENTER_Z,
  HAN_BRIDGE_CROWN_Y,
  HAN_BRIDGE_HALF_W,
  HAN_BRIDGE_SWING_HALF_X,
  OVERPASS_PORTAL_X,
  SPIRAL_STAIR_X,
  TRAN_THI_LY_CENTER_Z,
  TRAN_THI_LY_CROWN_Y,
  TRAN_THI_LY_HALF_W,
  computeBridgeDeckY,
  sampleSpiralStairElevation,
} from './landmarks/BridgeInfrastructure';

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
  name?: string;
}

interface BridgeSpanDef {
  id: 'dragon' | 'han' | 'tran_thi_ly';
  centerZ: number;
  halfW: number;
  crownY: number;
}

export class CollisionSystem {
  private obstacles: BoxCollider[] = [];
  private dynamicObstacles: BoxCollider[] = [];

  // Grade-separated full bridge + approach ramp span: X = -124.0m to +124.0m
  public readonly bridgeMinX = -BRIDGE_SPAN_HALF_X;
  public readonly bridgeMaxX = BRIDGE_SPAN_HALF_X;
  public readonly bridgeHalfWidth = DRAGON_BRIDGE_HALF_W;

  public readonly hanBridgeCenterZ = HAN_BRIDGE_CENTER_Z;
  public readonly hanBridgeHalfWidth = HAN_BRIDGE_HALF_W;

  public readonly tranThiLyCenterZ = TRAN_THI_LY_CENTER_Z;
  public readonly tranThiLyHalfWidth = TRAN_THI_LY_HALF_W;

  // River water channel boundaries (Han River width: X = -35.2 to +35.2)
  public readonly riverMinX = -35.2;
  public readonly riverMaxX = 35.2;

  // My Khe Beach sand slope & East Sea surf boundary
  public readonly beachSlopeStartX = 274;
  public readonly beachWaterlineX = 325;

  // Expanded City-to-Sea Playable World Bounds
  public readonly minWorldX = -212;
  public readonly maxWorldX = 325;
  public readonly minWorldZ = -192;
  public readonly maxWorldZ = 205;

  // Live swing angle (radians) of Cầu Sông Hàn's rotating central span (0 = closed for road traffic, PI/2 = 90° open)
  private hanBridgeSwingAngle: number = 0;

  private readonly bridgeDefs: BridgeSpanDef[] = [
    { id: 'dragon', centerZ: 0, halfW: DRAGON_BRIDGE_HALF_W, crownY: DRAGON_BRIDGE_CROWN_Y },
    { id: 'han', centerZ: HAN_BRIDGE_CENTER_Z, halfW: HAN_BRIDGE_HALF_W, crownY: HAN_BRIDGE_CROWN_Y },
    {
      id: 'tran_thi_ly',
      centerZ: TRAN_THI_LY_CENTER_Z,
      halfW: TRAN_THI_LY_HALF_W,
      crownY: TRAN_THI_LY_CROWN_Y,
    },
  ];

  constructor() {
    this.initWorldObstacles();
  }

  public setHanBridgeSwingAngle(angleRad: number) {
    this.hanBridgeSwingAngle = Math.abs(angleRad);
  }

  public getHanBridgeSwingAngle(): number {
    return this.hanBridgeSwingAngle;
  }

  public isHanBridgePassable(): boolean {
    return this.hanBridgeSwingAngle < 0.06;
  }

  private initWorldObstacles() {
    // Riverside park sculpture pedestals
    this.addObstacle({
      minX: -50,
      maxX: -46,
      minZ: 28,
      maxZ: 32,
      minY: 3.0,
      maxY: 7.0,
      name: 'SculpturePedestal_North',
    });
    this.addObstacle({
      minX: -50,
      maxX: -46,
      minZ: -32,
      maxZ: -28,
      minY: 3.0,
      maxY: 7.0,
      name: 'SculpturePedestal_South',
    });

    // Register solid cylindrical core colliders for all 12 spiral staircases
    for (let i = 0; i < ALL_SPIRAL_STAIRS.length; i++) {
      const s = ALL_SPIRAL_STAIRS[i];
      const r = s.innerRadius - 0.06;
      this.addObstacle({
        minX: s.cx - r,
        maxX: s.cx + r,
        minZ: s.cz - r,
        maxZ: s.cz + r,
        minY: 2.9,
        maxY: s.topY + 1.3,
        name: `SpiralCore_${s.id}`,
      });
    }

    // Register overpass portal support columns (strictly OUTSIDE Bạch Đằng [-85..-71] & Trần Hưng Đạo [+71..+85])
    const portalXs = [-86.4, -69.4, -50.5, 50.5, 69.4, 86.4];
    for (const bd of this.bridgeDefs) {
      const colZOff = bd.halfW - 1.35;
      for (const px of portalXs) {
        const beamBottomY = computeBridgeDeckY(px, bd.crownY) - 1.64;
        for (const zOff of [-colZOff, 0, colZOff]) {
          this.addObstacle({
            minX: px - 0.75,
            maxX: px + 0.75,
            minZ: bd.centerZ + zOff - 0.75,
            maxZ: bd.centerZ + zOff + 0.75,
            minY: 2.9,
            maxY: beamBottomY,
            name: `BridgePortalCol_${bd.id}_${px}_${zOff}`,
          });
        }
      }
    }
  }

  public addObstacle(box: BoxCollider) {
    this.obstacles.push(box);
  }

  public setDynamicObstacles(boxes: BoxCollider[]) {
    this.dynamicObstacles = boxes;
  }

  public isOnDragonBridge(x: number, z: number): boolean {
    return x >= this.bridgeMinX && x <= this.bridgeMaxX && Math.abs(z) <= this.bridgeHalfWidth;
  }

  public isOnHanRiverBridge(x: number, z: number): boolean {
    return (
      x >= this.bridgeMinX &&
      x <= this.bridgeMaxX &&
      Math.abs(z - this.hanBridgeCenterZ) <= this.hanBridgeHalfWidth
    );
  }

  public isOnTranThiLyBridge(x: number, z: number): boolean {
    return (
      x >= this.bridgeMinX &&
      x <= this.bridgeMaxX &&
      Math.abs(z - this.tranThiLyCenterZ) <= this.tranThiLyHalfWidth
    );
  }

  private getMatchingBridgeDef(x: number, z: number): BridgeSpanDef | null {
    if (x < this.bridgeMinX || x > this.bridgeMaxX) return null;
    for (let i = 0; i < this.bridgeDefs.length; i++) {
      const b = this.bridgeDefs[i];
      if (Math.abs(z - b.centerZ) <= b.halfW) return b;
    }
    return null;
  }

  /**
   * Layer-aware elevation query supporting:
   * 1. Walkable 3D Helical Spiral Staircases & Cantilevered Balconies (`referenceY` aware)
   * 2. Grade-separated Bridge Decks vs. Ground-Level Riverside Underpasses (`gầm chui`)
   * 3. Love Lock Pier & Sloping Mỹ Khê Beach
   */
  public getGroundHeight(x: number, z: number, referenceY?: number): number {
    // 1. Check Walkable Helical Spiral Staircases first when referenceY is supplied
    if (referenceY !== undefined) {
      const stairHit = sampleSpiralStairElevation(x, z, referenceY);
      if (stairHit) {
        return stairHit.y;
      }
    }

    // 2. Check all 3 Grade-Separated Bridges (Cầu Rồng, Cầu Sông Hàn, Cầu Trần Thị Lý)
    const bridge = this.getMatchingBridgeDef(x, z);
    if (bridge) {
      // If Cầu Sông Hàn is swung open, the river gap |x| < 38.4 has no road deck unless near center pier
      if (
        bridge.id === 'han' &&
        !this.isHanBridgePassable() &&
        Math.abs(x) < HAN_BRIDGE_SWING_HALF_X
      ) {
        return CITY_GROUND_Y;
      }

      const deckY = computeBridgeDeckY(x, bridge.crownY);
      // Raised pedestrian sidewalk curb (+0.14m) on outer flanks of bridge deck
      const isOuterSidewalk = Math.abs(z - bridge.centerZ) > bridge.halfW - 2.25;
      const surfaceY = deckY + (isOuterSidewalk && Math.abs(x) < 118 ? 0.14 : 0);

      // Near ramp touchdown (|x| >= 111m, deckY <= 4.15m), ground & ramp merge smoothly
      if (Math.abs(x) >= 111.0 || deckY <= 4.15) {
        return surfaceY;
      }

      if (referenceY === undefined) {
        // Default for map teleports / spawns without referenceY:
        // Over river channel or high bridge center -> place on bridge deck; on avenues -> ground unless over water
        if (Math.abs(x) <= 64.0) {
          return surfaceY;
        }
        return surfaceY;
      }

      // Multi-layer check: if actor is already up on the bridge deck (or stepping off spiral balcony), keep on deck!
      // Otherwise (referenceY ~ 3.0m on Bạch Đằng / Trần Hưng Đạo / riverside plaza), pass cleanly UNDER the bridge!
      if (referenceY >= deckY - 1.95) {
        return surfaceY;
      }
      return CITY_GROUND_Y;
    }

    // 3. Walkable Cầu Tình Yêu (Love Lock Pier) over Han River on East Bank
    if (x >= 13.0 && x <= 36.2 && z >= 34.4 && z <= 41.6) {
      return 3.16;
    }

    // 4. Bãi Biển Mỹ Khê sloping golden sand
    if (x > this.beachSlopeStartX) {
      const t = THREE.MathUtils.clamp(
        (x - this.beachSlopeStartX) / (328 - this.beachSlopeStartX),
        0,
        1
      );
      const smoothT = t * t * (3 - 2 * t) * 0.35 + t * 0.65;
      return 3.0 - smoothT * 1.92;
    }

    // 5. Standard city street, market plaza, and riverside underpass elevation
    return CITY_GROUND_Y;
  }

  public getTerrainPitch(
    x: number,
    z: number,
    dirX: number,
    dirZ: number,
    referenceY?: number
  ): number {
    const sampleDist = 0.8;
    const hFront = this.getGroundHeight(
      x + dirX * sampleDist,
      z + dirZ * sampleDist,
      referenceY
    );
    const hBack = this.getGroundHeight(
      x - dirX * sampleDist,
      z - dirZ * sampleDist,
      referenceY
    );
    return Math.atan2(hFront - hBack, sampleDist * 2);
  }

  private testBoxList(
    list: BoxCollider[],
    x: number,
    y: number,
    z: number,
    radius: number
  ): boolean {
    for (let i = 0; i < list.length; i++) {
      const box = list[i];
      const overlapX = x + radius > box.minX && x - radius < box.maxX;
      if (!overlapX) continue;
      const overlapZ = z + radius > box.minZ && z - radius < box.maxZ;
      if (!overlapZ) continue;
      const overlapY = y + 1.8 > box.minY && y + 0.35 < box.maxY;
      if (overlapY) {
        return true;
      }
    }
    return false;
  }

  public checkOverlap(x: number, y: number, z: number, radius: number): boolean {
    if (this.testBoxList(this.obstacles, x, y, z, radius)) return true;
    if (this.testBoxList(this.dynamicObstacles, x, y, z, radius)) return true;
    return false;
  }

  /**
   * Zero-GC Ray-AABB Camera Collision Clipper
   */
  public computeCameraSafeFraction(
    pivot: THREE.Vector3,
    desiredCamPos: THREE.Vector3,
    padding: number = 0.38
  ): number {
    const dx = desiredCamPos.x - pivot.x;
    const dy = desiredCamPos.y - pivot.y;
    const dz = desiredCamPos.z - pivot.z;

    let minT = 1.0;

    for (let i = 0; i < this.obstacles.length; i++) {
      const b = this.obstacles[i];
      const minX = b.minX - padding;
      const maxX = b.maxX + padding;
      const minY = b.minY;
      const maxY = b.maxY + padding;
      const minZ = b.minZ - padding;
      const maxZ = b.maxZ + padding;

      let tmin = 0.0;
      let tmax = minT;

      if (Math.abs(dx) < 1e-6) {
        if (pivot.x < minX || pivot.x > maxX) continue;
      } else {
        const inv = 1.0 / dx;
        let t1 = (minX - pivot.x) * inv;
        let t2 = (maxX - pivot.x) * inv;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
        }
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) continue;
      }

      if (Math.abs(dy) < 1e-6) {
        if (pivot.y < minY || pivot.y > maxY) continue;
      } else {
        const inv = 1.0 / dy;
        let t1 = (minY - pivot.y) * inv;
        let t2 = (maxY - pivot.y) * inv;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
        }
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) continue;
      }

      if (Math.abs(dz) < 1e-6) {
        if (pivot.z < minZ || pivot.z > maxZ) continue;
      } else {
        const inv = 1.0 / dz;
        let t1 = (minZ - pivot.z) * inv;
        let t2 = (maxZ - pivot.z) * inv;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
        }
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) continue;
      }

      if (tmin > 0.02 && tmin < minT) {
        minT = tmin;
      }
    }

    return Math.max(0.22, minT);
  }

  public resolveCollision(
    currentPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    actorRadius: number = 0.38
  ): THREE.Vector3 {
    let newX = targetPos.x;
    let newZ = targetPos.z;
    const y = currentPos.y;

    newX = Math.max(this.minWorldX, Math.min(this.maxWorldX, newX));
    newZ = Math.max(this.minWorldZ, Math.min(this.maxWorldZ, newZ));

    // 1. Check if actor is currently climbing/walking on one of the 12 Helical Spiral Staircases
    const stairState = sampleSpiralStairElevation(newX, newZ, y);
    const prevStairState = sampleSpiralStairElevation(currentPos.x, currentPos.z, y);

    if (prevStairState && prevStairState.zone === 'helix' && y > 3.35) {
      const s = prevStairState.spec;
      const dx = newX - s.cx;
      const dz = newZ - s.cz;
      const r = Math.hypot(dx, dz);
      const maxR = s.outerRadius - 0.24;
      const minR = s.innerRadius + actorRadius * 0.9;
      // Keep pedestrian safely inside outer & inner spiral handrails while on the elevated helix!
      if (r > maxR && r > 1e-4) {
        newX = s.cx + (dx / r) * maxR;
        newZ = s.cz + (dz / r) * maxR;
      } else if (r < minR && r > 1e-4) {
        newX = s.cx + (dx / r) * minR;
        newZ = s.cz + (dz / r) * minR;
      }
    }

    // 2. Ground-level Retaining Ramp Wall Blocking (|X| = 86.2..118.0) vs. Open Underpass (|X| < 86.2)
    // Walkers & vehicles on Bạch Đằng / Trần Hưng Đạo / riverside plazas (y < 5.2m) pass freely UNDER |X| < 86.2,
    // while solid granite approach ramps at 86.2 <= |X| <= 116.5 block sideways/portal wall clipping!
    for (let b = 0; b < this.bridgeDefs.length; b++) {
      const bd = this.bridgeDefs[b];
      const deckAtNewX = computeBridgeDeckY(newX, bd.crownY);
      const isUndergroundLevel = y < deckAtNewX - 1.95;

      if (isUndergroundLevel && Math.abs(newX) >= OVERPASS_PORTAL_X + 0.15 && Math.abs(newX) <= 116.5) {
        const insideRampZ = Math.abs(newZ - bd.centerZ) < bd.halfW + actorRadius;
        if (insideRampZ) {
          const wasOutsideFlank = Math.abs(currentPos.z - bd.centerZ) >= bd.halfW;
          if (wasOutsideFlank) {
            newZ =
              currentPos.z >= bd.centerZ
                ? bd.centerZ + bd.halfW + actorRadius
                : bd.centerZ - bd.halfW - actorRadius;
          } else if (Math.abs(currentPos.x) < OVERPASS_PORTAL_X + 0.2) {
            // Approaching solid ramp end-wall from underpass -> stop cleanly at |X| = 86.15 - actorRadius
            newX =
              currentPos.x >= 0
                ? OVERPASS_PORTAL_X + 0.15 - actorRadius
                : -(OVERPASS_PORTAL_X + 0.15 - actorRadius);
          }
        }
      }
    }

    // 3. Elevated Bridge Deck Parapet Railing & Swing-Bridge Barrier Confinement
    let onElevatedBridge = false;
    for (let b = 0; b < this.bridgeDefs.length; b++) {
      const bd = this.bridgeDefs[b];
      const deckY = computeBridgeDeckY(newX, bd.crownY);
      const nearDeckY = y >= deckY - 1.95 && Math.abs(newX) <= 118.0;
      const withinDeckZ =
        Math.abs(currentPos.z - bd.centerZ) <= bd.halfW + 0.55 ||
        Math.abs(newZ - bd.centerZ) <= bd.halfW + 0.25;

      if (nearDeckY && withinDeckZ) {
        onElevatedBridge = true;

        // Allow pedestrian exit/entry through the 1.65m-wide spiral staircase balcony gateways at X = ±58.0m!
        const atSpiralGateway =
          actorRadius <= 0.42 && Math.abs(Math.abs(newX) - SPIRAL_STAIR_X) <= 1.55;

        if (!atSpiralGateway && !(stairState && stairState.zone === 'balcony')) {
          newZ = Math.max(
            bd.centerZ - bd.halfW + actorRadius,
            Math.min(bd.centerZ + bd.halfW - actorRadius, newZ)
          );
        }

        // If Cầu Sông Hàn is swung open, block crossing past the safety barrier arms at |X| = 39.0m!
        if (bd.id === 'han' && !this.isHanBridgePassable()) {
          const barrierX = HAN_BRIDGE_SWING_HALF_X + 0.8;
          if (Math.abs(newX) < barrierX) {
            newX = currentPos.x >= 0 ? barrierX : -barrierX;
          }
        }
        break;
      }
    }

    // 4. Love Lock Pier & Han River Seawall Guardrail Confinement (for ground-level actors)
    const onLovePier =
      y < 4.2 && newX >= 13.5 && newX <= 36.2 && newZ >= 34.8 && newZ <= 41.2;

    if (!onElevatedBridge && !stairState) {
      if (onLovePier) {
        newX = Math.max(13.8 + actorRadius, newX);
        newZ = Math.max(35.0 + actorRadius, Math.min(41.0 - actorRadius, newZ));
      } else if (newX > this.riverMinX - actorRadius && newX < this.riverMaxX + actorRadius) {
        if (currentPos.x <= 0) {
          newX = Math.min(newX, this.riverMinX - actorRadius);
        } else {
          newX = Math.max(newX, this.riverMaxX + actorRadius);
        }
      }
    }

    // 5. Static & Dynamic Obstacle AABB Sliding Resolution
    if (this.checkOverlap(newX, y, newZ, actorRadius)) {
      const canMoveX = !this.checkOverlap(newX, y, currentPos.z, actorRadius);
      const canMoveZ = !this.checkOverlap(currentPos.x, y, newZ, actorRadius);

      if (canMoveX && !canMoveZ) {
        newZ = currentPos.z;
      } else if (canMoveZ && !canMoveX) {
        newX = currentPos.x;
      } else {
        newX = currentPos.x;
        newZ = currentPos.z;
      }
    }

    return new THREE.Vector3(newX, currentPos.y, newZ);
  }
}
