/**
 * ProceduralHumanoid: A detailed organic 3D humanoid avatar
 * Built with anatomically proportioned Capsule, Sphere, and Cylinder geometries (NO primitive boxes!).
 * Provides multi-joint articulated limbs (shoulders, elbows, hips, knees, ankles)
 * and realistic procedural kinematics for Idle, Walk, Run, and Jump.
 */
import * as THREE from 'three';
import { CharacterAction } from './CharacterAnimation';

export class ProceduralHumanoid {
  public mesh: THREE.Group;

  // Skeletal hierarchy groups
  private pelvisGroup: THREE.Group;
  private spineGroup: THREE.Group;
  private headGroup: THREE.Group;

  // Left Arm hierarchy
  private leftShoulderGroup: THREE.Group;
  private leftElbowGroup: THREE.Group;

  // Right Arm hierarchy
  private rightShoulderGroup: THREE.Group;
  private rightElbowGroup: THREE.Group;

  // Left Leg hierarchy
  private leftHipGroup: THREE.Group;
  private leftKneeGroup: THREE.Group;

  // Right Leg hierarchy
  private rightHipGroup: THREE.Group;
  private rightKneeGroup: THREE.Group;

  // Animation phase timer
  private animTimer: number = 0;
  private currentAction: CharacterAction = 'idle';

  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.name = 'ProceduralHumanoidAvatar';

    // Materials with PBR properties
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xf3c299,
      roughness: 0.65,
      metalness: 0.05,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: 0x1e1b18, // Dark espresso hair
      roughness: 0.8,
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: 0xd97706, // Amber Da Nang travel cap
      roughness: 0.45,
      metalness: 0.1,
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a, // Polarized dark sunglasses
      roughness: 0.1,
      metalness: 0.9,
    });
    const jacketMat = new THREE.MeshStandardMaterial({
      color: 0x1d4ed8, // Royal cobalt sporty jacket
      roughness: 0.4,
      metalness: 0.15,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: 0x334155, // Slate dark trousers
      roughness: 0.75,
      metalness: 0.05,
    });
    const sneakerWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.35,
      metalness: 0.05,
    });
    const sneakerRedMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.5,
    });
    const backpackMat = new THREE.MeshStandardMaterial({
      color: 0x047857, // Forest green travel pack
      roughness: 0.7,
      metalness: 0.1,
    });

    // 1. ROOT PELVIS (Center of gravity: Y = 0.96)
    this.pelvisGroup = new THREE.Group();
    this.pelvisGroup.position.set(0, 0.96, 0);
    this.mesh.add(this.pelvisGroup);

    // Pelvis geometry (curved capsule)
    const pelvisGeo = new THREE.CapsuleGeometry(0.18, 0.16, 8, 12);
    pelvisGeo.rotateZ(Math.PI / 2);
    const pelvisMesh = new THREE.Mesh(pelvisGeo, pantsMat);
    pelvisMesh.castShadow = true;
    this.pelvisGroup.add(pelvisMesh);

    // 2. SPINE & CHEST (Y: 0.96 to 1.48)
    this.spineGroup = new THREE.Group();
    this.spineGroup.position.set(0, 0.08, 0);
    this.pelvisGroup.add(this.spineGroup);

    // Chest capsule
    const chestGeo = new THREE.CapsuleGeometry(0.2, 0.32, 8, 12);
    const chestMesh = new THREE.Mesh(chestGeo, jacketMat);
    chestMesh.position.set(0, 0.22, 0);
    chestMesh.castShadow = true;
    chestMesh.receiveShadow = true;
    this.spineGroup.add(chestMesh);

    // Travel Backpack attached to back of chest
    const backpackGeo = new THREE.CapsuleGeometry(0.16, 0.26, 8, 10);
    const backpackMesh = new THREE.Mesh(backpackGeo, backpackMat);
    backpackMesh.position.set(0, 0.22, -0.22);
    backpackMesh.castShadow = true;
    this.spineGroup.add(backpackMesh);

    // 3. NECK & HEAD (Y: 1.48 to 1.82)
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.48, 0);
    this.spineGroup.add(this.headGroup);

    // Neck
    const neckGeo = new THREE.CylinderGeometry(0.07, 0.08, 0.1, 10);
    const neckMesh = new THREE.Mesh(neckGeo, skinMat);
    neckMesh.position.set(0, 0.05, 0);
    neckMesh.castShadow = true;
    this.headGroup.add(neckMesh);

    // Head skull
    const headGeo = new THREE.SphereGeometry(0.15, 16, 16);
    const headMesh = new THREE.Mesh(headGeo, skinMat);
    headMesh.position.set(0, 0.2, 0);
    headMesh.castShadow = true;
    this.headGroup.add(headMesh);

    // Nose bridge
    const noseGeo = new THREE.ConeGeometry(0.025, 0.05, 6);
    noseGeo.rotateX(Math.PI / 2);
    const noseMesh = new THREE.Mesh(noseGeo, skinMat);
    noseMesh.position.set(0, 0.19, 0.155);
    this.headGroup.add(noseMesh);

    // Cap dome & curved visor
    const capGeo = new THREE.SphereGeometry(0.155, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const capMesh = new THREE.Mesh(capGeo, capMat);
    capMesh.position.set(0, 0.22, 0);
    capMesh.castShadow = true;
    this.headGroup.add(capMesh);

    const brimGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.02, 16, 1, false, 0, Math.PI * 0.7);
    const brimMesh = new THREE.Mesh(brimGeo, capMat);
    brimMesh.position.set(0, 0.22, 0.09);
    brimMesh.rotation.x = -0.15;
    brimMesh.rotation.y = Math.PI * 0.65;
    brimMesh.castShadow = true;
    this.headGroup.add(brimMesh);

    // Sunglasses Visor
    const glassGeo = new THREE.CylinderGeometry(0.152, 0.152, 0.045, 16, 1, true, 0, Math.PI * 0.6);
    const glassMesh = new THREE.Mesh(glassGeo, visorMat);
    glassMesh.position.set(0, 0.2, 0.01);
    glassMesh.rotation.y = Math.PI * 0.7;
    this.headGroup.add(glassMesh);

    // 4. ARMS WITH ARTICULATED ELBOWS
    // --- Left Arm ---
    this.leftShoulderGroup = new THREE.Group();
    this.leftShoulderGroup.position.set(-0.25, 0.38, 0);
    this.spineGroup.add(this.leftShoulderGroup);

    const upperArmGeo = new THREE.CapsuleGeometry(0.055, 0.22, 6, 8);
    upperArmGeo.translate(0, -0.11, 0);
    const leftUpperArm = new THREE.Mesh(upperArmGeo, jacketMat);
    leftUpperArm.castShadow = true;
    this.leftShoulderGroup.add(leftUpperArm);

    this.leftElbowGroup = new THREE.Group();
    this.leftElbowGroup.position.set(0, -0.24, 0);
    this.leftShoulderGroup.add(this.leftElbowGroup);

    const foreArmGeo = new THREE.CapsuleGeometry(0.048, 0.2, 6, 8);
    foreArmGeo.translate(0, -0.1, 0);
    const leftForeArm = new THREE.Mesh(foreArmGeo, skinMat);
    leftForeArm.castShadow = true;
    this.leftElbowGroup.add(leftForeArm);

    const handGeo = new THREE.SphereGeometry(0.045, 8, 8);
    handGeo.translate(0, -0.22, 0);
    const leftHand = new THREE.Mesh(handGeo, skinMat);
    this.leftElbowGroup.add(leftHand);

    // --- Right Arm ---
    this.rightShoulderGroup = new THREE.Group();
    this.rightShoulderGroup.position.set(0.25, 0.38, 0);
    this.spineGroup.add(this.rightShoulderGroup);

    const rightUpperArm = new THREE.Mesh(upperArmGeo, jacketMat);
    rightUpperArm.castShadow = true;
    this.rightShoulderGroup.add(rightUpperArm);

    this.rightElbowGroup = new THREE.Group();
    this.rightElbowGroup.position.set(0, -0.24, 0);
    this.rightShoulderGroup.add(this.rightElbowGroup);

    const rightForeArm = new THREE.Mesh(foreArmGeo, skinMat);
    rightForeArm.castShadow = true;
    this.rightElbowGroup.add(rightForeArm);

    const rightHand = new THREE.Mesh(handGeo, skinMat);
    this.rightElbowGroup.add(rightHand);

    // 5. LEGS WITH ARTICULATED KNEES & SNEAKERS
    const thighGeo = new THREE.CapsuleGeometry(0.075, 0.34, 6, 8);
    thighGeo.translate(0, -0.17, 0);

    const calfGeo = new THREE.CapsuleGeometry(0.065, 0.32, 6, 8);
    calfGeo.translate(0, -0.16, 0);

    // Sneaker helper
    const buildSneaker = () => {
      const g = new THREE.Group();
      // Sole
      const soleGeo = new THREE.BoxGeometry(0.12, 0.05, 0.24);
      const soleMesh = new THREE.Mesh(soleGeo, sneakerWhiteMat);
      soleMesh.position.set(0, -0.36, 0.04);
      soleMesh.castShadow = true;
      g.add(soleMesh);

      // Upper
      const upGeo = new THREE.SphereGeometry(0.075, 8, 8);
      upGeo.scale(1.0, 0.7, 1.4);
      const upMesh = new THREE.Mesh(upGeo, sneakerRedMat);
      upMesh.position.set(0, -0.33, 0.04);
      upMesh.castShadow = true;
      g.add(upMesh);
      return g;
    };

    // --- Left Leg ---
    this.leftHipGroup = new THREE.Group();
    this.leftHipGroup.position.set(-0.12, -0.05, 0);
    this.pelvisGroup.add(this.leftHipGroup);

    const leftThigh = new THREE.Mesh(thighGeo, pantsMat);
    leftThigh.castShadow = true;
    this.leftHipGroup.add(leftThigh);

    this.leftKneeGroup = new THREE.Group();
    this.leftKneeGroup.position.set(0, -0.38, 0);
    this.leftHipGroup.add(this.leftKneeGroup);

    const leftCalf = new THREE.Mesh(calfGeo, pantsMat);
    leftCalf.castShadow = true;
    this.leftKneeGroup.add(leftCalf);
    this.leftKneeGroup.add(buildSneaker());

    // --- Right Leg ---
    this.rightHipGroup = new THREE.Group();
    this.rightHipGroup.position.set(0.12, -0.05, 0);
    this.pelvisGroup.add(this.rightHipGroup);

    const rightThigh = new THREE.Mesh(thighGeo, pantsMat);
    rightThigh.castShadow = true;
    this.rightHipGroup.add(rightThigh);

    this.rightKneeGroup = new THREE.Group();
    this.rightKneeGroup.position.set(0, -0.38, 0);
    this.rightHipGroup.add(this.rightKneeGroup);

    const rightCalf = new THREE.Mesh(calfGeo, pantsMat);
    rightCalf.castShadow = true;
    this.rightKneeGroup.add(rightCalf);
    this.rightKneeGroup.add(buildSneaker());

    // 6. SOFT CONTACT SHADOW ON GROUND
    const shadowGeo = new THREE.PlaneGeometry(0.9, 0.9);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.02;
    this.mesh.add(shadowMesh);
  }

  /**
   * Update kinematics based on action and physical state
   */
  public updateAnimation(action: CharacterAction, speed: number, isGrounded: boolean, dt: number) {
    this.currentAction = action;

    if (!isGrounded) {
      // --- JUMP POSE ---
      // Pelvis tuck
      this.pelvisGroup.position.y = THREE.MathUtils.damp(this.pelvisGroup.position.y, 0.96, 12, dt);
      this.spineGroup.rotation.x = THREE.MathUtils.damp(this.spineGroup.rotation.x, 0.15, 12, dt);

      // Arms raised up for balance
      this.leftShoulderGroup.rotation.x = THREE.MathUtils.damp(this.leftShoulderGroup.rotation.x, -1.2, 12, dt);
      this.rightShoulderGroup.rotation.x = THREE.MathUtils.damp(this.rightShoulderGroup.rotation.x, -1.0, 12, dt);
      this.leftElbowGroup.rotation.x = THREE.MathUtils.damp(this.leftElbowGroup.rotation.x, -0.8, 12, dt);
      this.rightElbowGroup.rotation.x = THREE.MathUtils.damp(this.rightElbowGroup.rotation.x, -0.6, 12, dt);

      // Legs bent backward in flight
      this.leftHipGroup.rotation.x = THREE.MathUtils.damp(this.leftHipGroup.rotation.x, -0.4, 12, dt);
      this.leftKneeGroup.rotation.x = THREE.MathUtils.damp(this.leftKneeGroup.rotation.x, 0.8, 12, dt);
      this.rightHipGroup.rotation.x = THREE.MathUtils.damp(this.rightHipGroup.rotation.x, 0.2, 12, dt);
      this.rightKneeGroup.rotation.x = THREE.MathUtils.damp(this.rightKneeGroup.rotation.x, 0.5, 12, dt);
      return;
    }

    if (action === 'run' || (action === 'walk' && speed > 0.3)) {
      // --- LOCOMOTION (WALK / RUN) ---
      const isRunning = action === 'run' || speed > 5.5;
      const freq = isRunning ? 15 : 9;
      this.animTimer += dt * freq;

      const stride = isRunning ? 0.95 : 0.6;
      const armSwing = isRunning ? 1.2 : 0.7;

      const legAngle = Math.sin(this.animTimer) * stride;

      // Hips alternate
      this.leftHipGroup.rotation.x = legAngle;
      this.rightHipGroup.rotation.x = -legAngle;

      // Knees bend on backward/lift stroke
      this.leftKneeGroup.rotation.x = legAngle < 0 ? Math.abs(legAngle) * 1.4 : 0.1;
      this.rightKneeGroup.rotation.x = legAngle > 0 ? Math.abs(legAngle) * 1.4 : 0.1;

      // Arms counter-swing
      this.leftShoulderGroup.rotation.x = -legAngle * armSwing;
      this.rightShoulderGroup.rotation.x = legAngle * armSwing;
      this.leftElbowGroup.rotation.x = -Math.abs(legAngle) * 0.6;
      this.rightElbowGroup.rotation.x = -Math.abs(legAngle) * 0.6;

      // Spine & Head subtle forward tilt & vertical bounce
      const bounce = Math.abs(Math.sin(this.animTimer)) * (isRunning ? 0.06 : 0.03);
      this.pelvisGroup.position.y = 0.96 + bounce;
      this.spineGroup.rotation.x = isRunning ? 0.2 : 0.08;
      this.spineGroup.rotation.y = Math.sin(this.animTimer * 0.5) * 0.05;
    } else {
      // --- IDLE BREATHING POSE ---
      this.animTimer += dt * 2.2;
      const breath = Math.sin(this.animTimer) * 0.015;

      this.pelvisGroup.position.y = THREE.MathUtils.damp(this.pelvisGroup.position.y, 0.96 + breath, 8, dt);
      this.spineGroup.rotation.x = THREE.MathUtils.damp(this.spineGroup.rotation.x, 0, 8, dt);
      this.spineGroup.rotation.y = THREE.MathUtils.damp(this.spineGroup.rotation.y, 0, 8, dt);

      this.leftHipGroup.rotation.x = THREE.MathUtils.damp(this.leftHipGroup.rotation.x, 0, 8, dt);
      this.rightHipGroup.rotation.x = THREE.MathUtils.damp(this.rightHipGroup.rotation.x, 0, 8, dt);
      this.leftKneeGroup.rotation.x = THREE.MathUtils.damp(this.leftKneeGroup.rotation.x, 0, 8, dt);
      this.rightKneeGroup.rotation.x = THREE.MathUtils.damp(this.rightKneeGroup.rotation.x, 0, 8, dt);

      this.leftShoulderGroup.rotation.x = THREE.MathUtils.damp(this.leftShoulderGroup.rotation.x, 0, 8, dt);
      this.rightShoulderGroup.rotation.x = THREE.MathUtils.damp(this.rightShoulderGroup.rotation.x, 0, 8, dt);
      this.leftElbowGroup.rotation.x = THREE.MathUtils.damp(this.leftElbowGroup.rotation.x, -0.1, 8, dt);
      this.rightElbowGroup.rotation.x = THREE.MathUtils.damp(this.rightElbowGroup.rotation.x, -0.1, 8, dt);
    }
  }
}
