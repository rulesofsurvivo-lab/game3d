/**
 * CollisionSystem V2.1: Manages expanded Đà Nẵng terrain elevation, triple-bridge parabolic slopes
 * (Cầu Rồng Z=0, Cầu Sông Hàn Z=+135, Cầu Trần Thị Lý Z=-155) terminated flush at ±71m avenue edges,
 * solid bridge abutment side-wall blocking, dynamic AI traffic AABB colliders, sloping Mỹ Khê shoreline,
 * and zero-GC 3D Camera Ray-AABB Wall Collision.
 */
import * as THREE from 'three';

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
  name?: string;
}

export class CollisionSystem {
  private obstacles: BoxCollider[] = [];
  private dynamicObstacles: BoxCollider[] = [];

  // All 3 Han River bridges terminate at X = ±71.0m, flush with the inner edge of
  // Đường Bạch Đằng (X = -85..-71) and Đường Trần Hưng Đạo (X = +71..+85) — zero road encroachment!
  public readonly bridgeMinX = -71.0;
  public readonly bridgeMaxX = 71.0;
  public readonly bridgeHalfWidth = 8.1;

  // Bridge 2: Cầu Sông Hàn Swing Bridge (Z = +135, X: -71 to +71)
  public readonly hanBridgeCenterZ = 135;
  public readonly hanBridgeHalfWidth = 7.6;

  // Bridge 3: Cầu Trần Thị Lý Sail Cable-Stayed Bridge (Z = -155, X: -71 to +71)
  public readonly tranThiLyCenterZ = -155;
  public readonly tranThiLyHalfWidth = 7.6;

  // River water boundaries (Han River width: X = -35.2 to +35.2)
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

  constructor() {
    this.initWorldObstacles();
  }

  private initWorldObstacles() {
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

  /**
   * Determine exact ground surface Y elevation at given (x, z) across all 3 bridges, streets, and Mỹ Khê Beach
   */
  public getGroundHeight(x: number, z: number): number {
    // 1. Cầu Rồng parabolic deck (Y = 3.0 at x=±71, Y = 8.8 at center x=0)
    if (this.isOnDragonBridge(x, z)) {
      const normX = x / this.bridgeMaxX;
      return 3.0 + 5.8 * Math.max(0, 1 - normX * normX);
    }

    // 2. Cầu Sông Hàn cable-stayed swing bridge deck (Y = 3.0 at x=±71, Y = 8.2 at center x=0)
    if (this.isOnHanRiverBridge(x, z)) {
      const normX = x / this.bridgeMaxX;
      return 3.0 + 5.2 * Math.max(0, 1 - normX * normX);
    }

    // 3. Cầu Trần Thị Lý sail-pylon cable-stayed bridge deck (Y = 3.0 at x=±71, Y = 8.0 at center x=0)
    if (this.isOnTranThiLyBridge(x, z)) {
      const normX = x / this.bridgeMaxX;
      return 3.0 + 5.0 * Math.max(0, 1 - normX * normX);
    }

    // 4. Walkable Cầu Tình Yêu (Love Lock Pier) over Han River on East Bank
    if (x >= 13.0 && x <= 36.2 && z >= 34.4 && z <= 41.6) {
      return 3.16;
    }

    // 5. Bãi Biển Mỹ Khê sloping golden sand
    if (x > this.beachSlopeStartX) {
      const t = THREE.MathUtils.clamp(
        (x - this.beachSlopeStartX) / (328 - this.beachSlopeStartX),
        0,
        1
      );
      const smoothT = t * t * (3 - 2 * t) * 0.35 + t * 0.65;
      return 3.0 - smoothT * 1.92;
    }

    // 6. Standard city street, market plaza, and riverside promenade elevation
    return 3.0;
  }

  public getTerrainPitch(x: number, z: number, dirX: number, dirZ: number): number {
    const sampleDist = 0.8;
    const hFront = this.getGroundHeight(x + dirX * sampleDist, z + dirZ * sampleDist);
    const hBack = this.getGroundHeight(x - dirX * sampleDist, z - dirZ * sampleDist);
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
   * Zero-GC Ray-AABB Camera Collision Clipper (prevents third-person camera from clipping inside buildings/walls)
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

    // Prevent ground-level promenade walkers (y < 3.62) from clipping sideways into raised granite bridge abutments
    const bridgeDefs = [
      { centerZ: 0, halfW: this.bridgeHalfWidth },
      { centerZ: this.hanBridgeCenterZ, halfW: this.hanBridgeHalfWidth },
      { centerZ: this.tranThiLyCenterZ, halfW: this.tranThiLyHalfWidth },
    ];

    for (let b = 0; b < bridgeDefs.length; b++) {
      const bd = bridgeDefs[b];
      const wasOutsideFlank = Math.abs(currentPos.z - bd.centerZ) > bd.halfW;
      if (wasOutsideFlank && y < 3.62 && Math.abs(newX) < 66.2) {
        if (Math.abs(newZ - bd.centerZ) < bd.halfW + actorRadius) {
          newZ =
            currentPos.z >= bd.centerZ
              ? bd.centerZ + bd.halfW + actorRadius
              : bd.centerZ - bd.halfW - actorRadius;
        }
      }
    }

    const onDragonBridge =
      this.isOnDragonBridge(newX, currentPos.z) || this.isOnDragonBridge(newX, newZ);
    const onHanBridge =
      this.isOnHanRiverBridge(newX, currentPos.z) || this.isOnHanRiverBridge(newX, newZ);
    const onTranThiLyBridge =
      this.isOnTranThiLyBridge(newX, currentPos.z) || this.isOnTranThiLyBridge(newX, newZ);
    const onLovePier =
      newX >= 13.5 && newX <= 36.2 && newZ >= 34.8 && newZ <= 41.2;

    const isElevatedOrOverWater =
      (newX > this.riverMinX - 1.0 && newX < this.riverMaxX + 1.0) || Math.abs(newX) < 66.2;

    if (onDragonBridge && Math.abs(currentPos.z) <= this.bridgeHalfWidth + 0.45) {
      if (isElevatedOrOverWater || currentPos.y > 3.55) {
        newZ = Math.max(
          -this.bridgeHalfWidth + actorRadius,
          Math.min(this.bridgeHalfWidth - actorRadius, newZ)
        );
      }
    } else if (
      onHanBridge &&
      Math.abs(currentPos.z - this.hanBridgeCenterZ) <= this.hanBridgeHalfWidth + 0.45
    ) {
      if (isElevatedOrOverWater || currentPos.y > 3.55) {
        newZ = Math.max(
          this.hanBridgeCenterZ - this.hanBridgeHalfWidth + actorRadius,
          Math.min(this.hanBridgeCenterZ + this.hanBridgeHalfWidth - actorRadius, newZ)
        );
      }
    } else if (
      onTranThiLyBridge &&
      Math.abs(currentPos.z - this.tranThiLyCenterZ) <= this.tranThiLyHalfWidth + 0.45
    ) {
      if (isElevatedOrOverWater || currentPos.y > 3.55) {
        newZ = Math.max(
          this.tranThiLyCenterZ - this.tranThiLyHalfWidth + actorRadius,
          Math.min(this.tranThiLyCenterZ + this.tranThiLyHalfWidth - actorRadius, newZ)
        );
      }
    } else if (onLovePier) {
      newX = Math.max(13.8 + actorRadius, newX);
      newZ = Math.max(35.0 + actorRadius, Math.min(41.0 - actorRadius, newZ));
    } else if (newX > this.riverMinX - actorRadius && newX < this.riverMaxX + actorRadius) {
      if (currentPos.x <= 0) {
        newX = Math.min(newX, this.riverMinX - actorRadius);
      } else {
        newX = Math.max(newX, this.riverMaxX + actorRadius);
      }
    }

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
