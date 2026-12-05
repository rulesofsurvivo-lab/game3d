/**
 * CharacterController V2.0: Dual-mode GTA-style kinematic controller supporting
 * (1) Responsive camera-relative walking, sprinting, jumping & smooth turn-banking on foot
 * (2) Smooth 3D Vietnamese Urban Scooter driving (~66-79 km/h) across all 3 bridges & Mỹ Khê Beach
 * Spawns on East Bank Đường Trần Hưng Đạo overlooking Cá Chép Hóa Rồng & Cầu Rồng at sunset!
 */
import * as THREE from 'three';
import { Player } from './Player';
import { ScooterVehicle } from './ScooterVehicle';
import { CollisionSystem } from '../world/CollisionSystem';
import { AudioEngine } from '../core/AudioEngine';
import { InputState } from '../types/game';

export class CharacterController {
  private player: Player;
  private scooter: ScooterVehicle;
  private collisionSystem: CollisionSystem;
  private audioEngine: AudioEngine;

  public walkSpeed: number = 4.4;
  public runSpeed: number = 8.4;
  public jumpForce: number = 7.8;
  public gravity: number = -21.0;

  public scooterCruiseSpeed: number = 18.5;
  public scooterBoostSpeed: number = 22.0;
  public scooterReverseSpeed: number = -5.5;

  private velocity: THREE.Vector3 = new THREE.Vector3();
  public isGrounded: boolean = true;
  public currentSpeed: number = 0;
  public driveSpeed: number = 0;
  public stamina: number = 100;
  public readonly maxStamina: number = 100;

  public isRiding: boolean = false;
  public steerAngle: number = 0;
  private vehicleYaw: number = 0;
  private leanRoll: number = 0;
  private pitchAngle: number = 0;
  private turnLeanSignal: number = 0;

  private readonly _moveDir = new THREE.Vector3();
  private readonly _forward = new THREE.Vector3();
  private readonly _right = new THREE.Vector3();
  private readonly _nextPos = new THREE.Vector3();
  private targetRotation: number = 0;

  constructor(
    player: Player,
    scooter: ScooterVehicle,
    collisionSystem: CollisionSystem,
    audioEngine: AudioEngine
  ) {
    this.player = player;
    this.scooter = scooter;
    this.collisionSystem = collisionSystem;
    this.audioEngine = audioEngine;

    this.player.mesh.rotation.order = 'YXZ';

    // Spawn on iconic East Bank Đường Trần Hưng Đạo sidewalk terrace (Exact framing of the 4 reference images!)
    // Looking across the Z = 22 Zebra Crosswalk toward Tượng Cá Chép Hóa Rồng, Danabus & Cầu Rồng breathing fire!
    const startX = 88.2;
    const startZ = 25.6;
    const startY = this.collisionSystem.getGroundHeight(startX, startZ) + 0.16;
    this.player.mesh.position.set(startX, startY, startZ);
    this.player.mesh.rotation.set(0, -1.86, 0);
    this.targetRotation = this.player.mesh.rotation.y;

    // Park player's 3D Đà Nẵng 43-C1 Scooter along the sidewalk curb just steps away
    const scootX = 86.5;
    const scootZ = 36.2;
    const scootY = this.collisionSystem.getGroundHeight(scootX, scootZ) + 0.16;
    this.scooter.mesh.position.set(scootX, scootY, scootZ);
    this.scooter.mesh.rotation.set(0, -2.15, 0);
    this.scooter.setParked(true);
    this.vehicleYaw = this.scooter.mesh.rotation.y;
  }

  public isNearScooter(): boolean {
    if (this.isRiding) return false;
    const dx = this.player.mesh.position.x - this.scooter.mesh.position.x;
    const dz = this.player.mesh.position.z - this.scooter.mesh.position.z;
    return dx * dx + dz * dz <= 25.0;
  }

  public getScooterPosition(): THREE.Vector3 {
    return this.scooter.mesh.position;
  }

  public toggleVehicle() {
    if (!this.isRiding) {
      const near = this.isNearScooter();
      if (near) {
        this.player.mesh.position.copy(this.scooter.mesh.position);
        this.vehicleYaw = this.scooter.mesh.rotation.y;
      } else {
        this.vehicleYaw = this.player.mesh.rotation.y;
        const gx = this.player.mesh.position.x;
        const gz = this.player.mesh.position.z;
        const gy = this.collisionSystem.getGroundHeight(gx, gz, this.player.mesh.position.y);
        this.player.mesh.position.y = gy;
        this.scooter.mesh.position.set(gx, gy, gz);
      }

      this.isRiding = true;
      this.isGrounded = true;
      this.velocity.set(0, 0, 0);
      this.driveSpeed = 0;
      this.currentSpeed = 0;
      this.steerAngle = 0;
      this.leanRoll = 0;
      this.pitchAngle = 0;

      this.scooter.setParked(false);
      this.scooter.mesh.rotation.set(0, this.vehicleYaw, 0);
      this.player.mesh.rotation.set(0, this.vehicleYaw, 0);
      this.audioEngine.playMountSound(true);
    } else {
      this.isRiding = false;
      this.driveSpeed = 0;
      this.currentSpeed = 0;
      this.steerAngle = 0;
      this.leanRoll = 0;
      this.pitchAngle = 0;

      const parkX = this.scooter.mesh.position.x;
      const parkZ = this.scooter.mesh.position.z;
      const parkY = this.collisionSystem.getGroundHeight(
        parkX,
        parkZ,
        this.scooter.mesh.position.y
      );
      this.scooter.mesh.position.set(parkX, parkY, parkZ);
      this.scooter.mesh.rotation.set(0, this.vehicleYaw, 0);
      this.scooter.setParked(true);

      const stepX = parkX + Math.cos(this.vehicleYaw) * 0.92;
      const stepZ = parkZ - Math.sin(this.vehicleYaw) * 0.92;
      this._nextPos.set(stepX, parkY, stepZ);
      const safePos = this.collisionSystem.resolveCollision(
        this.scooter.mesh.position,
        this._nextPos,
        0.38
      );
      const safeY = this.collisionSystem.getGroundHeight(safePos.x, safePos.z, parkY);

      this.player.mesh.position.set(safePos.x, safeY, safePos.z);
      this.player.mesh.rotation.set(0, this.vehicleYaw, 0);
      this.targetRotation = this.vehicleYaw;

      this.audioEngine.playMountSound(false);
      this.audioEngine.updateScooterEngine(false, 0);
    }
  }

  public teleportTo(x: number, z: number, headingY?: number) {
    const safeY = this.collisionSystem.getGroundHeight(x, z);
    const yaw = headingY !== undefined ? headingY : Math.atan2(-x, -z);

    this.velocity.set(0, 0, 0);
    this.driveSpeed = 0;
    this.currentSpeed = 0;
    this.isGrounded = true;
    this.leanRoll = 0;
    this.pitchAngle = 0;
    this.vehicleYaw = yaw;
    this.targetRotation = yaw;

    this.player.mesh.position.set(x, safeY, z);
    this.player.mesh.rotation.set(0, yaw, 0);

    if (this.isRiding) {
      this.scooter.mesh.position.set(x, safeY, z);
      this.scooter.mesh.rotation.set(0, yaw, 0);
    } else {
      const sx = Math.max(-208, Math.min(320, x + 2.2));
      const sz = Math.max(-188, Math.min(200, z + 1.4));
      this._nextPos.set(sx, safeY, sz);
      const resolvedScoot = this.collisionSystem.resolveCollision(
        this.player.mesh.position,
        this._nextPos,
        0.45
      );
      const sy = this.collisionSystem.getGroundHeight(resolvedScoot.x, resolvedScoot.z, safeY);
      this.scooter.mesh.position.set(resolvedScoot.x, sy, resolvedScoot.z);
      this.scooter.mesh.rotation.set(0, yaw, 0);
      this.scooter.setParked(true);
    }
  }

  public update(input: InputState, cameraYaw: number, dt: number) {
    if (this.isRiding) {
      this.updateScooterMode(input, dt);
      return;
    }

    this.updateOnFootMode(input, cameraYaw, dt);
  }

  private updateScooterMode(input: InputState, dt: number) {
    this.stamina = Math.min(this.maxStamina, this.stamina + dt * 20);

    const maxFwd = input.sprint ? this.scooterBoostSpeed : this.scooterCruiseSpeed;
    let targetDriveSpeed = 0;
    let accelLambda = 3.2;
    let isBraking = false;

    if (input.jump) {
      targetDriveSpeed = 0;
      accelLambda = 11.0;
      isBraking = true;
    } else if (input.forward) {
      targetDriveSpeed = maxFwd;
      accelLambda = this.driveSpeed < 0 ? 10.0 : 4.8;
    } else if (input.backward) {
      if (this.driveSpeed > 0.6) {
        targetDriveSpeed = 0;
        accelLambda = 10.5;
        isBraking = true;
      } else {
        targetDriveSpeed = this.scooterReverseSpeed;
        accelLambda = 4.2;
      }
    }

    this.driveSpeed = THREE.MathUtils.damp(this.driveSpeed, targetDriveSpeed, accelLambda, dt);
    if (Math.abs(this.driveSpeed) < 0.03 && targetDriveSpeed === 0) {
      this.driveSpeed = 0;
    }
    this.currentSpeed = Math.abs(this.driveSpeed);

    const rawSteer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    this.steerAngle = THREE.MathUtils.damp(this.steerAngle, rawSteer, 10, dt);

    const absSpd = Math.abs(this.driveSpeed);
    const reverseSign = this.driveSpeed >= -0.1 ? 1 : -1;
    const turnAuthority =
      absSpd > 0.15
        ? Math.min(1.0, 0.35 + absSpd / 12.0)
        : input.left || input.right
        ? 0.35
        : 0;
    const turnRate = 2.25;
    this.vehicleYaw += this.steerAngle * turnRate * turnAuthority * reverseSign * dt;

    const speedFactor = THREE.MathUtils.clamp(absSpd / 15.0, 0, 1);
    const targetLean = -this.steerAngle * speedFactor * 0.25;
    this.leanRoll = THREE.MathUtils.damp(this.leanRoll, targetLean, 9, dt);

    const dirX = Math.sin(this.vehicleYaw);
    const dirZ = Math.cos(this.vehicleYaw);

    if (absSpd > 0.01) {
      const prevX = this.player.mesh.position.x;
      const prevZ = this.player.mesh.position.z;
      this._nextPos.set(
        prevX + dirX * this.driveSpeed * dt,
        this.player.mesh.position.y,
        prevZ + dirZ * this.driveSpeed * dt
      );

      const resolved = this.collisionSystem.resolveCollision(
        this.player.mesh.position,
        this._nextPos,
        0.48
      );

      const movedDist = Math.hypot(resolved.x - prevX, resolved.z - prevZ);
      const expectedDist = absSpd * dt;
      if (expectedDist > 0.02 && movedDist < expectedDist * 0.35) {
        this.driveSpeed *= 0.65;
        this.currentSpeed = Math.abs(this.driveSpeed);
      }

      this.player.mesh.position.x = resolved.x;
      this.player.mesh.position.z = resolved.z;
    }

    const px = this.player.mesh.position.x;
    const pz = this.player.mesh.position.z;
    const curY = this.player.mesh.position.y;
    const groundY = this.collisionSystem.getGroundHeight(px, pz, curY);
    this.player.mesh.position.y = THREE.MathUtils.damp(curY, groundY, 24, dt);
    this.isGrounded = true;

    const rawSlopePitch = this.collisionSystem.getTerrainPitch(
      px,
      pz,
      dirX,
      dirZ,
      this.player.mesh.position.y
    );
    this.pitchAngle = THREE.MathUtils.damp(this.pitchAngle, -rawSlopePitch, 12, dt);

    this.scooter.mesh.position.copy(this.player.mesh.position);
    this.scooter.mesh.rotation.set(this.pitchAngle, this.vehicleYaw, this.leanRoll);
    this.scooter.updateVisuals(this.driveSpeed, this.steerAngle, isBraking, dt);

    this.player.mesh.rotation.set(this.pitchAngle, this.vehicleYaw, this.leanRoll);
    this.player.update(this.currentSpeed, true, dt, true, this.steerAngle);

    this.audioEngine.updateScooterEngine(true, this.driveSpeed);
  }

  private updateOnFootMode(input: InputState, cameraYaw: number, dt: number) {
    this.player.mesh.rotation.x = 0;
    this.player.mesh.rotation.z = 0;

    this._forward.set(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw)).normalize();
    this._right.set(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw)).normalize();

    this._moveDir.set(0, 0, 0);
    if (input.forward) this._moveDir.add(this._forward);
    if (input.backward) this._moveDir.sub(this._forward);
    if (input.right) this._moveDir.add(this._right);
    if (input.left) this._moveDir.sub(this._right);

    const hasInput = this._moveDir.lengthSq() > 0.001;
    if (hasInput) {
      this._moveDir.normalize();
      this.targetRotation = Math.atan2(this._moveDir.x, this._moveDir.z);
    }

    let isSprinting = false;
    if (input.sprint && hasInput && this.stamina > 5) {
      isSprinting = true;
      this.stamina = Math.max(0, this.stamina - dt * 20);
    } else {
      this.stamina = Math.min(this.maxStamina, this.stamina + dt * 15);
    }

    const targetSpeed = hasInput ? (isSprinting ? this.runSpeed : this.walkSpeed) : 0;
    this.currentSpeed = THREE.MathUtils.damp(this.currentSpeed, targetSpeed, 12, dt);

    // Subtle elevated sidewalk step (+0.16m when standing on ground-level East/West promenade sidewalks)
    const px = this.player.mesh.position.x;
    const pz = this.player.mesh.position.z;
    const baseGround = this.collisionSystem.getGroundHeight(px, pz, this.player.mesh.position.y);
    const onRaisedSidewalk =
      baseGround === 3.0 &&
      ((px >= 36.2 && px <= 70.6) || (px >= 85.2 && px <= 96.0));
    const groundHeight = baseGround + (onRaisedSidewalk ? 0.16 : 0);

    if (this.isGrounded) {
      if (input.jump) {
        this.velocity.y = this.jumpForce;
        this.isGrounded = false;
        this.audioEngine.playJump();
      } else {
        this.player.mesh.position.y = THREE.MathUtils.damp(
          this.player.mesh.position.y,
          groundHeight,
          20,
          dt
        );
        this.velocity.y = 0;
      }
    } else {
      this.velocity.y += this.gravity * dt;
      this.player.mesh.position.y += this.velocity.y * dt;

      if (this.player.mesh.position.y <= groundHeight) {
        this.player.mesh.position.y = groundHeight;
        this.velocity.y = 0;
        this.isGrounded = true;
        this.audioEngine.playLand();
      }
    }

    if (this.currentSpeed > 0.05) {
      this._nextPos.set(
        this.player.mesh.position.x + this._moveDir.x * this.currentSpeed * dt,
        this.player.mesh.position.y,
        this.player.mesh.position.z + this._moveDir.z * this.currentSpeed * dt
      );

      const resolved = this.collisionSystem.resolveCollision(
        this.player.mesh.position,
        this._nextPos,
        0.38
      );
      this.player.mesh.position.x = resolved.x;
      this.player.mesh.position.z = resolved.z;

      if (this.isGrounded) {
        this.audioEngine.playFootstep(isSprinting);
      }
    }

    let yawDiff = 0;
    if (hasInput) {
      yawDiff = this.targetRotation - this.player.mesh.rotation.y;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      this.player.mesh.rotation.y += yawDiff * Math.min(1, dt * 16);
    }
    this.turnLeanSignal = THREE.MathUtils.damp(this.turnLeanSignal, yawDiff, 10, dt);

    this.player.update(this.currentSpeed, this.isGrounded, dt, false, this.turnLeanSignal);
    this.audioEngine.updateScooterEngine(false, 0);
  }
}
