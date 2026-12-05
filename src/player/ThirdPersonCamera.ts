/**
 * ThirdPersonCamera V2.0: GTA V-inspired closer over-the-shoulder follow camera.
 * Features smooth exponential damping, mouse-wheel zoom, dynamic scooter speed FOV,
 * and zero-GC Ray-AABB Camera Obstacle Collision so the camera never clips inside buildings.
 */
import * as THREE from 'three';
import { CollisionSystem } from '../world/CollisionSystem';

export class ThirdPersonCamera {
  public camera: THREE.PerspectiveCamera;
  private collisionSystem: CollisionSystem | null = null;
  private currentPosition: THREE.Vector3 = new THREE.Vector3();
  private currentLookAt: THREE.Vector3 = new THREE.Vector3();

  // GTA V over-the-shoulder framing parameters
  public yaw: number = 0;
  public pitch: number = 0.14;
  public distance: number = 3.75;
  public targetDistance: number = 3.75;
  public shoulderOffset: number = 0.28;
  public heightOffset: number = 1.48;

  // Smooth zoom limits
  public readonly minDistance: number = 1.85;
  public readonly maxDistance: number = 10.5;

  private cinematicAngle: number = 0;

  private checkinActive: boolean = false;
  private readonly checkinPos = new THREE.Vector3();
  private readonly checkinLookAt = new THREE.Vector3();
  private checkinFov: number = 48;
  private checkinDriftTimer: number = 0;

  private readonly _pivot = new THREE.Vector3();
  private readonly _idealPos = new THREE.Vector3();
  private readonly _idealLookAt = new THREE.Vector3();
  private lookIdleTime: number = 1.0;

  constructor(aspect: number, collisionSystem?: CollisionSystem) {
    this.camera = new THREE.PerspectiveCamera(56, aspect, 0.15, 1900);
    this.collisionSystem = collisionSystem ?? null;
    this.camera.position.set(0, 15, 30);
    this.currentPosition.copy(this.camera.position);
    this.currentLookAt.set(0, 5, 0);
  }

  public setCollisionSystem(cs: CollisionSystem) {
    this.collisionSystem = cs;
  }

  public updateAspect(aspect: number) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  public setCheckinView(
    camPos: [number, number, number],
    lookAt: [number, number, number],
    fov: number = 48
  ) {
    this.checkinPos.set(camPos[0], camPos[1], camPos[2]);
    this.checkinLookAt.set(lookAt[0], lookAt[1], lookAt[2]);
    this.checkinFov = fov;
    this.checkinDriftTimer = 0;
    this.checkinActive = true;
  }

  public clearCheckinView() {
    this.checkinActive = false;
  }

  public isCheckinActive(): boolean {
    return this.checkinActive;
  }

  public addLookDelta(dx: number, dy: number) {
    if (Math.abs(dx) > 1e-5 || Math.abs(dy) > 1e-5) {
      this.lookIdleTime = 0;
    }
    if (this.checkinActive && (Math.abs(dx) > 0.008 || Math.abs(dy) > 0.008)) {
      this.checkinActive = false;
    }
    this.yaw -= dx * 1.45;
    this.pitch += dy * 1.45;
    this.pitch = Math.max(-0.22, Math.min(1.12, this.pitch));
  }

  public addZoom(delta: number) {
    this.targetDistance = Math.max(
      this.minDistance,
      Math.min(this.maxDistance, this.targetDistance + delta)
    );
  }

  public snapBehind(targetPosition: THREE.Vector3, headingY: number) {
    this.checkinActive = false;
    this.yaw = headingY + Math.PI;
    const cosPitch = Math.cos(this.pitch);
    const sinPitch = Math.sin(this.pitch);
    const cosYaw = Math.cos(this.yaw);
    const sinYaw = Math.sin(this.yaw);

    this.currentPosition.set(
      targetPosition.x + sinYaw * cosPitch * this.distance + cosYaw * this.shoulderOffset,
      targetPosition.y + sinPitch * this.distance + this.heightOffset,
      targetPosition.z + cosYaw * cosPitch * this.distance - sinYaw * this.shoulderOffset
    );
    this.currentLookAt.set(
      targetPosition.x + cosYaw * this.shoulderOffset * 0.5,
      targetPosition.y + this.heightOffset + 0.16,
      targetPosition.z - sinYaw * this.shoulderOffset * 0.5
    );
    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);
  }

  public update(
    targetPosition: THREE.Vector3,
    groundHeight: number,
    dt: number,
    isRiding: boolean = false,
    speed: number = 0,
    vehicleHeadingY?: number
  ) {
    if (this.checkinActive) {
      this.checkinDriftTimer += dt;
      const swayX = Math.sin(this.checkinDriftTimer * 0.42) * 0.42;
      const swayY = Math.cos(this.checkinDriftTimer * 0.35) * 0.14;

      const nextFov = THREE.MathUtils.damp(this.camera.fov, this.checkinFov, 5.5, dt);
      if (Math.abs(nextFov - this.camera.fov) > 0.02) {
        this.camera.fov = nextFov;
        this.camera.updateProjectionMatrix();
      }

      this.currentPosition.x = THREE.MathUtils.damp(
        this.currentPosition.x,
        this.checkinPos.x + swayX,
        5.5,
        dt
      );
      this.currentPosition.y = THREE.MathUtils.damp(
        this.currentPosition.y,
        this.checkinPos.y + swayY,
        5.5,
        dt
      );
      this.currentPosition.z = THREE.MathUtils.damp(
        this.currentPosition.z,
        this.checkinPos.z,
        5.5,
        dt
      );

      this.currentLookAt.x = THREE.MathUtils.damp(
        this.currentLookAt.x,
        this.checkinLookAt.x,
        6.0,
        dt
      );
      this.currentLookAt.y = THREE.MathUtils.damp(
        this.currentLookAt.y,
        this.checkinLookAt.y,
        6.0,
        dt
      );
      this.currentLookAt.z = THREE.MathUtils.damp(
        this.currentLookAt.z,
        this.checkinLookAt.z,
        6.0,
        dt
      );

      this.camera.position.copy(this.currentPosition);
      this.camera.lookAt(this.currentLookAt);
      return;
    }

    this.lookIdleTime += dt;

    if (
      isRiding &&
      Math.abs(speed) > 1.5 &&
      vehicleHeadingY !== undefined &&
      this.lookIdleTime > 0.75
    ) {
      const desiredYaw = speed >= 0 ? vehicleHeadingY + Math.PI : vehicleHeadingY;
      let diff = desiredYaw - this.yaw;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 2.4);
    }

    const absSpeed = Math.abs(speed);
    const targetFov = isRiding ? 56 + Math.min(10, (absSpeed / 20) * 10) : 56;
    const nextFov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
    if (Math.abs(nextFov - this.camera.fov) > 0.03) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }

    const rideExtraDist = isRiding ? 1.15 + Math.min(1.4, absSpeed * 0.07) : 0;
    this.distance = THREE.MathUtils.damp(
      this.distance,
      this.targetDistance + rideExtraDist,
      10,
      dt
    );

    const cosPitch = Math.cos(this.pitch);
    const sinPitch = Math.sin(this.pitch);
    const cosYaw = Math.cos(this.yaw);
    const sinYaw = Math.sin(this.yaw);

    const activeShoulder = isRiding ? 0.14 : this.shoulderOffset;
    const activeHeight = isRiding ? 1.54 : this.heightOffset;

    const offsetX = sinYaw * cosPitch * this.distance + cosYaw * activeShoulder;
    const offsetY = sinPitch * this.distance + activeHeight;
    const offsetZ = cosYaw * cosPitch * this.distance - sinYaw * activeShoulder;

    let targetY = targetPosition.y + offsetY;
    if (targetY < groundHeight + 0.55) {
      targetY = groundHeight + 0.55;
    }

    this._pivot.set(targetPosition.x, targetPosition.y + activeHeight, targetPosition.z);
    this._idealPos.set(targetPosition.x + offsetX, targetY, targetPosition.z + offsetZ);

    // 3D Camera Wall & Building Obstacle Collision
    let posDampRate = isRiding ? 16 : 14;
    if (this.collisionSystem) {
      const safeT = this.collisionSystem.computeCameraSafeFraction(this._pivot, this._idealPos, 0.36);
      if (safeT < 0.995) {
        this._idealPos.lerpVectors(this._pivot, this._idealPos, safeT);
        posDampRate = 28; // Pull in rapidly so buildings never occlude player
      }
    }

    this._idealLookAt.set(
      targetPosition.x + cosYaw * activeShoulder * 0.5,
      targetPosition.y + activeHeight + 0.16,
      targetPosition.z - sinYaw * activeShoulder * 0.5
    );

    this.currentPosition.x = THREE.MathUtils.damp(
      this.currentPosition.x,
      this._idealPos.x,
      posDampRate,
      dt
    );
    this.currentPosition.y = THREE.MathUtils.damp(
      this.currentPosition.y,
      this._idealPos.y,
      posDampRate,
      dt
    );
    this.currentPosition.z = THREE.MathUtils.damp(
      this.currentPosition.z,
      this._idealPos.z,
      posDampRate,
      dt
    );

    const lookDampRate = isRiding ? 16 : 15;
    this.currentLookAt.x = THREE.MathUtils.damp(
      this.currentLookAt.x,
      this._idealLookAt.x,
      lookDampRate,
      dt
    );
    this.currentLookAt.y = THREE.MathUtils.damp(
      this.currentLookAt.y,
      this._idealLookAt.y,
      lookDampRate,
      dt
    );
    this.currentLookAt.z = THREE.MathUtils.damp(
      this.currentLookAt.z,
      this._idealLookAt.z,
      lookDampRate,
      dt
    );

    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);
  }

  public updateCinematic(dt: number) {
    this.cinematicAngle += dt * 0.12;
    const radius = 65;
    const height = 24 + Math.sin(this.cinematicAngle * 0.5) * 6;

    const targetX = Math.cos(this.cinematicAngle) * radius;
    const targetZ = Math.sin(this.cinematicAngle) * radius;

    this.camera.position.set(targetX, height, targetZ);
    this.camera.lookAt(0, 10, 0);
  }
}
