/**
 * SkinnedHumanoid V2.0: Continuous skeletal THREE.SkinnedMesh + THREE.Skeleton 3D protagonist.
 * Sculpted "Young Đà Nẵng Streetwear Explorer" matching the V2.0 reference look:
 * - Two-tone charcoal & heather-grey streetwear hoodie with "A / ĐÀ NẴNG OPEN WORLD" back graphic
 * - 3D sculpted folded heather-grey hood resting around the collar
 * - Diagonal matte-black crossbody sling bag with strap & metallic buckle across the back
 * - Dark slate cargo joggers with 3D side cargo pockets, ankle cuffs & chunky white sneakers
 * - Layered textured dark hair, natural UV face, and smooth cadence-locked animations (zero foot slip)
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CharacterAction } from './CharacterAnimation';

interface SkinnedPartSpec {
  geometry: THREE.BufferGeometry;
  computeWeights: (
    x: number,
    y: number,
    z: number
  ) => [number, number, number, number, number, number];
}

function assignSkinAttributes(spec: SkinnedPartSpec): THREE.BufferGeometry {
  const geo = spec.geometry.index ? spec.geometry.toNonIndexed() : spec.geometry.clone();
  const pos = geo.attributes.position;
  const count = pos.count;

  const skinIndices = new Uint16Array(count * 4);
  const skinWeights = new Float32Array(count * 4);

  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const [b0, b1, rawW0, rawW1, b2, rawW2] = spec.computeWeights(x, y, z);
    const sum = rawW0 + rawW1 + rawW2 || 1;

    skinIndices[i * 4 + 0] = b0;
    skinIndices[i * 4 + 1] = b1;
    skinIndices[i * 4 + 2] = b2;
    skinIndices[i * 4 + 3] = 0;

    skinWeights[i * 4 + 0] = rawW0 / sum;
    skinWeights[i * 4 + 1] = rawW1 / sum;
    skinWeights[i * 4 + 2] = rawW2 / sum;
    skinWeights[i * 4 + 3] = 0;
  }

  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  geo.computeVertexNormals();
  return geo;
}

function buildAnatomicalLimbGeometry(
  centerX: number,
  profile: Array<{ y: number; rx: number; rz: number; offsetZ?: number }>,
  radialSegments: number = 20
): THREE.BufferGeometry {
  const rings = profile.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rings; r++) {
    const { y, rx, rz, offsetZ = 0 } = profile[r];
    const v = 1 - r / (rings - 1); // v=1 at top, v=0 at bottom for intuitive CanvasTexture mapping
    for (let s = 0; s <= radialSegments; s++) {
      const u = s / radialSegments;
      const theta = u * Math.PI * 2;
      const px = centerX + Math.cos(theta) * rx;
      const pz = offsetZ + Math.sin(theta) * rz;
      positions.push(px, y, pz);
      uvs.push(u, v);
    }
  }

  const stride = radialSegments + 1;
  for (let r = 0; r < rings - 1; r++) {
    for (let s = 0; s < radialSegments; s++) {
      const a = r * stride + s;
      const b = a + stride;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, b, c);
      indices.push(c, b, d);
    }
  }

  const topCenterIdx = positions.length / 3;
  positions.push(centerX, profile[0].y, profile[0].offsetZ || 0);
  uvs.push(0.5, 1);
  for (let s = 0; s < radialSegments; s++) {
    indices.push(topCenterIdx, s, s + 1);
  }

  const botRingStart = (rings - 1) * stride;
  const botCenterIdx = positions.length / 3;
  const last = profile[rings - 1];
  positions.push(centerX, last.y, last.offsetZ || 0);
  uvs.push(0.5, 0);
  for (let s = 0; s < radialSegments; s++) {
    indices.push(botCenterIdx, botRingStart + s + 1, botRingStart + s);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Streetwear Two-Tone Hoodie Texture:
 * In buildAnatomicalLimbGeometry: +Z (front) is u = 0.25, -Z (back) is u = 0.75!
 */
function createStreetwearHoodieTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Matte charcoal-black hoodie fleece body
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#1f242d');
  grad.addColorStop(0.55, '#181c24');
  grad.addColorStop(0.88, '#14171f');
  grad.addColorStop(0.91, '#e2e8f0'); // Crisp white inner tee layered hem peeking at bottom!
  grad.addColorStop(1.0, '#cbd5e1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle cotton fleece weave micro-grain
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let y = 0; y < 460; y += 3) {
    ctx.fillRect(0, y, 512, 1);
  }

  // Ribbed dark charcoal waistband seam above white layered tee hem
  ctx.fillStyle = '#0f1319';
  ctx.fillRect(0, 422, 512, 42);

  // Front zipper line & minimal chest badge at u = 0.25 (x = 128)
  const frontX = 128;
  ctx.fillStyle = '#334155';
  ctx.fillRect(frontX - 2, 40, 4, 390);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ĐN · 43', frontX + 34, 155);

  // Iconic Back Print at u = 0.75 (x = 384) — seen from Third-Person GTA Camera!
  // Note: Looking at the back (-Z) from behind the character: +X (left arm) is on the left, -X (right arm) is on the right.
  // As theta goes around 3*PI/2 (u=0.75), cos(theta) increases with u, so u increasing goes -X -> +X (left-to-right when viewed from behind? Wait: at u=0.75, theta=1.5*PI, cos=0, sin=-1. At u=0.70, theta=1.4*PI, cos<0 (-X, right side of body!). At u=0.80, cos>0 (+X, left side!). When viewing character from behind (-Z looking toward +Z), character's left (+X) is on screen-LEFT, character's right (-X) is on screen-RIGHT! So screen-left is u=0.80 and screen-right is u=0.70 -> horizontal flip on back!)
  ctx.save();
  ctx.translate(384, 195);
  ctx.scale(-1, 1);

  // Stylized geometric "A" emblem + "ĐÀ NẴNG / OPEN WORLD" typography
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.lineTo(-26, 8);
  ctx.lineTo(26, 8);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 21px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ĐÀ NẴNG', 0, 36);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 12px sans-serif';
  ctx.fillText('COASTAL STREETWEAR', 0, 54);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createTwoToneSleeveTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Upper shoulder charcoal, lower sleeve light heather grey, dark ribbed wrist cuff (exact match to ref photos!)
  ctx.fillStyle = '#1d222b';
  ctx.fillRect(0, 0, 256, 108);

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 108, 256, 6);

  ctx.fillStyle = '#d1d5db';
  ctx.fillRect(0, 114, 256, 118);

  ctx.fillStyle = '#1f2937';
  ctx.fillRect(0, 232, 256, 24);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCargoPantsTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#262b33');
  grad.addColorStop(0.5, '#2d333d');
  grad.addColorStop(0.88, '#1f242c');
  grad.addColorStop(0.93, '#f8fafc'); // Crisp white athletic crew sock at ankle
  grad.addColorStop(1.0, '#e2e8f0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Ripstop cotton micro-grid
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let y = 0; y < 465; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Seam details
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.fillRect(4, 0, 3, 465);
  ctx.fillRect(128, 0, 3, 465);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f1c29e';
  ctx.fillRect(0, 0, 512, 512);

  const drawEye = (cx: number, cy: number) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 14, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#231814';
    ctx.beginPath();
    ctx.arc(cx, cy + 1, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(cx, cy + 1, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 2.5, cy - 2, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, 14, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  };

  drawEye(222, 250);
  drawEye(290, 250);

  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(205, 231);
  ctx.quadraticCurveTo(222, 224, 237, 229);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(275, 229);
  ctx.quadraticCurveTo(290, 224, 307, 231);
  ctx.stroke();

  ctx.fillStyle = 'rgba(175, 110, 84, 0.42)';
  ctx.beginPath();
  ctx.ellipse(256, 276, 4.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#9a5245';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(242, 302);
  ctx.quadraticCurveTo(256, 308, 270, 302);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Bone indices
const B_HIPS = 0;
const B_SPINE = 1;
const B_CHEST = 2;
const B_NECK = 3;
const B_HEAD = 4;
const B_L_UPPER_ARM = 5;
const B_L_FORE_ARM = 6;
const B_R_UPPER_ARM = 7;
const B_R_FORE_ARM = 8;
const B_L_THIGH = 9;
const B_L_CALF = 10;
const B_R_THIGH = 11;
const B_R_CALF = 12;

export class SkinnedHumanoid {
  public mesh: THREE.Group;
  public skeleton: THREE.Skeleton;
  private bones: THREE.Bone[] = [];
  private helmetGroup: THREE.Group;
  private shadowMesh: THREE.Mesh;

  private animTimer: number = 0;

  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.name = 'SkinnedHumanoidAvatarV2';

    // 1. 13-BONE ANATOMICAL SKELETON (~1.78m height, soles flush at Y = 0)
    const hips = new THREE.Bone();
    hips.name = 'Hips';
    hips.position.set(0, 0.94, 0);

    const spine = new THREE.Bone();
    spine.name = 'Spine';
    spine.position.set(0, 0.14, 0);
    hips.add(spine);

    const chest = new THREE.Bone();
    chest.name = 'Chest';
    chest.position.set(0, 0.22, 0);
    spine.add(chest);

    const neck = new THREE.Bone();
    neck.name = 'Neck';
    neck.position.set(0, 0.19, 0);
    chest.add(neck);

    const head = new THREE.Bone();
    head.name = 'Head';
    head.position.set(0, 0.08, 0);
    neck.add(head);

    const lUpperArm = new THREE.Bone();
    lUpperArm.name = 'LeftUpperArm';
    lUpperArm.position.set(0.2, 0.14, 0);
    chest.add(lUpperArm);

    const lForeArm = new THREE.Bone();
    lForeArm.name = 'LeftForeArm';
    lForeArm.position.set(0, -0.25, 0);
    lUpperArm.add(lForeArm);

    const rUpperArm = new THREE.Bone();
    rUpperArm.name = 'RightUpperArm';
    rUpperArm.position.set(-0.2, 0.14, 0);
    chest.add(rUpperArm);

    const rForeArm = new THREE.Bone();
    rForeArm.name = 'RightForeArm';
    rForeArm.position.set(0, -0.25, 0);
    rUpperArm.add(rForeArm);

    const lThigh = new THREE.Bone();
    lThigh.name = 'LeftThigh';
    lThigh.position.set(0.105, -0.04, 0);
    hips.add(lThigh);

    const lCalf = new THREE.Bone();
    lCalf.name = 'LeftCalf';
    lCalf.position.set(0, -0.41, 0);
    lThigh.add(lCalf);

    const rThigh = new THREE.Bone();
    rThigh.name = 'RightThigh';
    rThigh.position.set(-0.105, -0.04, 0);
    hips.add(rThigh);

    const rCalf = new THREE.Bone();
    rCalf.name = 'RightCalf';
    rCalf.position.set(0, -0.41, 0);
    rThigh.add(rCalf);

    this.bones = [
      hips,
      spine,
      chest,
      neck,
      head,
      lUpperArm,
      lForeArm,
      rUpperArm,
      rForeArm,
      lThigh,
      lCalf,
      rThigh,
      rCalf,
    ];

    this.mesh.add(hips);
    hips.updateMatrixWorld(true);
    this.skeleton = new THREE.Skeleton(this.bones);

    // 2. SKINNED CHARCOAL HOODIE TORSO + TWO-TONE LONG SLEEVES
    const hoodieTorsoMat = new THREE.MeshStandardMaterial({
      map: createStreetwearHoodieTexture(),
      roughness: 0.78,
      metalness: 0.04,
    });

    const torsoGeo = assignSkinAttributes({
      geometry: buildAnatomicalLimbGeometry(
        0,
        [
          { y: 1.5, rx: 0.082, rz: 0.074 },
          { y: 1.46, rx: 0.205, rz: 0.125 },
          { y: 1.35, rx: 0.192, rz: 0.136, offsetZ: 0.008 },
          { y: 1.2, rx: 0.174, rz: 0.124 },
          { y: 1.06, rx: 0.168, rz: 0.118 },
          { y: 0.93, rx: 0.172, rz: 0.122 },
        ],
        24
      ),
      computeWeights: (_x, y) => {
        if (y >= 1.3) {
          const wChest = THREE.MathUtils.smoothstep(y, 1.22, 1.38);
          return [B_CHEST, B_SPINE, wChest, 1 - wChest, 0, 0];
        }
        if (y >= 1.06) {
          const wSpine = THREE.MathUtils.smoothstep(y, 0.98, 1.16);
          return [B_SPINE, B_HIPS, wSpine, 1 - wSpine, 0, 0];
        }
        return [B_HIPS, B_SPINE, 0.85, 0.15, 0, 0];
      },
    });

    const torsoSkinned = new THREE.SkinnedMesh(torsoGeo, hoodieTorsoMat);
    torsoSkinned.castShadow = true;
    torsoSkinned.receiveShadow = true;
    torsoSkinned.frustumCulled = false;
    torsoSkinned.bind(this.skeleton);
    this.mesh.add(torsoSkinned);

    const sleeveMat = new THREE.MeshStandardMaterial({
      map: createTwoToneSleeveTexture(),
      roughness: 0.75,
      metalness: 0.03,
    });

    const buildFullHoodieSleeve = (sideX: number, bUpper: number, bFore: number) =>
      assignSkinAttributes({
        geometry: buildAnatomicalLimbGeometry(
          sideX,
          [
            { y: 1.46, rx: 0.068, rz: 0.068 },
            { y: 1.33, rx: 0.062, rz: 0.062 },
            { y: 1.19, rx: 0.056, rz: 0.056 }, // Elbow
            { y: 1.05, rx: 0.052, rz: 0.052 }, // Lower grey forearm panel
            { y: 0.95, rx: 0.042, rz: 0.042 }, // Ribbed cuff at wrist
          ],
          14
        ),
        computeWeights: (_x, y) => {
          if (y > 1.41) return [bUpper, B_CHEST, 0.72, 0.28, 0, 0];
          const elbowBlend = THREE.MathUtils.smoothstep(y, 1.13, 1.25);
          return [bUpper, bFore, elbowBlend, 1 - elbowBlend, 0, 0];
        },
      });

    const sleevesMerged = mergeGeometries([
      buildFullHoodieSleeve(0.2, B_L_UPPER_ARM, B_L_FORE_ARM),
      buildFullHoodieSleeve(-0.2, B_R_UPPER_ARM, B_R_FORE_ARM),
    ]);
    const sleevesSkinned = new THREE.SkinnedMesh(sleevesMerged, sleeveMat);
    sleevesSkinned.castShadow = true;
    sleevesSkinned.receiveShadow = true;
    sleevesSkinned.frustumCulled = false;
    sleevesSkinned.bind(this.skeleton);
    this.mesh.add(sleevesSkinned);

    // 2b. 3D SCULPTED HEATHER-GREY HOOD & DIAGONAL BLACK CROSSBODY SLING BAG (Attached to Chest/Spine)
    const greyHoodMat = new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      roughness: 0.78,
      metalness: 0.02,
    });
    const hoodGroup = new THREE.Group();
    const hoodCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.115, 0.042, 10, 20, Math.PI * 1.35),
      greyHoodMat
    );
    hoodCollar.rotation.x = Math.PI * 0.56;
    hoodCollar.rotation.z = -Math.PI * 0.18;
    hoodCollar.position.set(0, 0.185, -0.025);
    hoodCollar.castShadow = true;

    const hoodDrape = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), greyHoodMat);
    hoodDrape.scale.set(1.18, 0.72, 0.85);
    hoodDrape.position.set(0, 0.145, -0.095);
    hoodDrape.castShadow = true;
    hoodGroup.add(hoodCollar, hoodDrape);
    chest.add(hoodGroup);

    // Diagonal Black Crossbody Sling Bag (Matches all 4 reference images!)
    const bagLeatherMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.42,
      metalness: 0.22,
    });
    const buckleMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.22,
      metalness: 0.88,
    });
    const slingGroup = new THREE.Group();

    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.14, 0.17, 0.06),
      new THREE.Vector3(0.12, 0.16, -0.11),
      new THREE.Vector3(0.01, -0.04, -0.138),
      new THREE.Vector3(-0.12, -0.24, -0.12),
      new THREE.Vector3(-0.16, -0.26, 0.04),
    ]);
    const strapMesh = new THREE.Mesh(
      new THREE.TubeGeometry(strapCurve, 16, 0.016, 6, false),
      bagLeatherMat
    );
    slingGroup.add(strapMesh);

    const bagPouch = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.14, 8, 12), bagLeatherMat);
    bagPouch.scale.set(1.05, 1.0, 0.65);
    bagPouch.position.set(-0.025, -0.19, -0.145);
    bagPouch.rotation.z = 1.08;
    bagPouch.castShadow = true;
    slingGroup.add(bagPouch);

    const zipLine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.015), buckleMat);
    zipLine.position.set(-0.025, -0.18, -0.192);
    zipLine.rotation.z = -0.48;
    slingGroup.add(zipLine);
    chest.add(slingGroup);

    // 3. CONTINUOUS SKINNED DARK SLATE CARGO PANTS + 3D SIDE CARGO POCKETS
    const cargoMat = new THREE.MeshStandardMaterial({
      map: createCargoPantsTexture(),
      roughness: 0.8,
      metalness: 0.04,
    });

    const pelvisGeo = assignSkinAttributes({
      geometry: buildAnatomicalLimbGeometry(
        0,
        [
          { y: 0.98, rx: 0.158, rz: 0.11 },
          { y: 0.9, rx: 0.168, rz: 0.118 },
          { y: 0.83, rx: 0.155, rz: 0.108 },
        ],
        20
      ),
      computeWeights: (x, y) => {
        if (y < 0.89) {
          const legBone = x >= 0 ? B_L_THIGH : B_R_THIGH;
          return [B_HIPS, legBone, 0.65, 0.35, 0, 0];
        }
        return [B_HIPS, B_SPINE, 0.92, 0.08, 0, 0];
      },
    });

    const buildCargoPantLeg = (sideX: number, bThigh: number, bCalf: number) =>
      assignSkinAttributes({
        geometry: buildAnatomicalLimbGeometry(
          sideX,
          [
            { y: 0.91, rx: 0.088, rz: 0.09 },
            { y: 0.68, rx: 0.084, rz: 0.085 }, // Relaxed cargo thigh
            { y: 0.5, rx: 0.072, rz: 0.074, offsetZ: 0.006 },
            { y: 0.28, rx: 0.068, rz: 0.07, offsetZ: -0.005 },
            { y: 0.15, rx: 0.052, rz: 0.054 }, // Elastic jogger ankle cuff
            { y: 0.1, rx: 0.042, rz: 0.044 }, // Crew sock
          ],
          16
        ),
        computeWeights: (_x, y) => {
          if (y > 0.85) return [bThigh, B_HIPS, 0.75, 0.25, 0, 0];
          const kneeBlend = THREE.MathUtils.smoothstep(y, 0.42, 0.57);
          return [bThigh, bCalf, kneeBlend, 1 - kneeBlend, 0, 0];
        },
      });

    const lowerBodyMerged = mergeGeometries([
      pelvisGeo,
      buildCargoPantLeg(0.105, B_L_THIGH, B_L_CALF),
      buildCargoPantLeg(-0.105, B_R_THIGH, B_R_CALF),
    ]);
    const lowerSkinnedMesh = new THREE.SkinnedMesh(lowerBodyMerged, cargoMat);
    lowerSkinnedMesh.castShadow = true;
    lowerSkinnedMesh.receiveShadow = true;
    lowerSkinnedMesh.frustumCulled = false;
    lowerSkinnedMesh.bind(this.skeleton);
    this.mesh.add(lowerSkinnedMesh);

    // 3D Side Cargo Pocket Flaps on Left & Right Thigh Bones!
    const pocketMat = new THREE.MeshStandardMaterial({ color: 0x222730, roughness: 0.82 });
    const lPocket = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.14, 0.115), pocketMat);
    lPocket.position.set(0.078, -0.22, 0.0);
    lPocket.castShadow = true;
    lThigh.add(lPocket);

    const rPocket = lPocket.clone();
    rPocket.position.set(-0.078, -0.22, 0.0);
    rThigh.add(rPocket);

    // 4. SKINNED HANDS & NECK
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xf1c29e,
      roughness: 0.62,
      metalness: 0.02,
    });

    const buildHandSkin = (sideX: number, bFore: number) =>
      assignSkinAttributes({
        geometry: buildAnatomicalLimbGeometry(
          sideX,
          [
            { y: 0.96, rx: 0.033, rz: 0.033 },
            { y: 0.9, rx: 0.037, rz: 0.024 },
            { y: 0.85, rx: 0.028, rz: 0.018 },
          ],
          12
        ),
        computeWeights: () => [bFore, 0, 1, 0, 0, 0],
      });

    const neckSkin = assignSkinAttributes({
      geometry: buildAnatomicalLimbGeometry(
        0,
        [
          { y: 1.59, rx: 0.052, rz: 0.052 },
          { y: 1.48, rx: 0.058, rz: 0.058 },
        ],
        14
      ),
      computeWeights: (_x, y) => {
        const wHead = THREE.MathUtils.smoothstep(y, 1.5, 1.58);
        return [B_NECK, B_CHEST, wHead, 1 - wHead, 0, 0];
      },
    });

    const skinMerged = mergeGeometries([
      neckSkin,
      buildHandSkin(0.2, B_L_FORE_ARM),
      buildHandSkin(-0.2, B_R_FORE_ARM),
    ]);
    const skinSkinnedMesh = new THREE.SkinnedMesh(skinMerged, skinMat);
    skinSkinnedMesh.castShadow = true;
    skinSkinnedMesh.frustumCulled = false;
    skinSkinnedMesh.bind(this.skeleton);
    this.mesh.add(skinSkinnedMesh);

    // 5. SCULPTED HEAD, FACE, EARS & LAYERED TEXTURED HAIR
    const faceMat = new THREE.MeshStandardMaterial({
      map: createFaceTexture(),
      roughness: 0.58,
      metalness: 0.02,
    });

    const headGeo = new THREE.SphereGeometry(0.112, 24, 20);
    headGeo.scale(0.92, 1.08, 0.98);
    headGeo.rotateY(-Math.PI * 0.5);
    const headMesh = new THREE.Mesh(headGeo, faceMat);
    headMesh.position.set(0, 0.095, 0.008);
    headMesh.castShadow = true;
    head.add(headMesh);

    const earGeo = new THREE.SphereGeometry(0.024, 10, 10);
    earGeo.scale(0.45, 1.1, 0.75);
    const leftEar = new THREE.Mesh(earGeo, skinMat);
    leftEar.position.set(0.102, 0.092, 0.0);
    const rightEar = leftEar.clone();
    rightEar.position.x = -0.102;
    head.add(leftEar, rightEar);

    // Layered Textured Two-Block Asian Streetwear Haircut
    const hairMat = new THREE.MeshStandardMaterial({
      color: 0x161413,
      roughness: 0.68,
      metalness: 0.06,
    });
    const hairGroup = new THREE.Group();
    const crownGeo = new THREE.SphereGeometry(0.119, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.6);
    crownGeo.scale(0.97, 1.08, 1.05);
    const crown = new THREE.Mesh(crownGeo, hairMat);
    crown.position.set(0, 0.112, -0.006);
    crown.rotation.x = -0.14;
    crown.castShadow = true;
    hairGroup.add(crown);

    // Textured crown volume puffs + tapered undercut nape
    const topVolume = new THREE.Mesh(new THREE.DodecahedronGeometry(0.088, 1), hairMat);
    topVolume.scale.set(1.18, 0.75, 1.24);
    topVolume.position.set(0, 0.162, 0.005);
    hairGroup.add(topVolume);

    const napeFade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.072, 0.075, 14, 1, false, Math.PI * 0.65, Math.PI * 1.7),
      hairMat
    );
    napeFade.position.set(0, 0.078, -0.018);
    hairGroup.add(napeFade);

    head.add(hairGroup);

    // Stylish 3/4 Đà Nẵng Scooter Helmet (auto-equipped when riding `[F]`)
    this.helmetGroup = new THREE.Group();
    const helmetShellMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e293b,
      roughness: 0.2,
      metalness: 0.35,
      clearcoat: 0.9,
    });
    const helmetStripeMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.3,
    });
    const helmetVisorMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.1,
      metalness: 0.85,
      transparent: true,
      opacity: 0.72,
    });
    const shellMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.132, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.68),
      helmetShellMat
    );
    shellMesh.position.set(0, 0.115, -0.005);
    shellMesh.rotation.x = -0.15;
    this.helmetGroup.add(shellMesh);

    const stripeGeo = new THREE.CylinderGeometry(0.134, 0.134, 0.022, 16, 1, true);
    stripeGeo.rotateZ(Math.PI * 0.5);
    const stripeMesh = new THREE.Mesh(stripeGeo, helmetStripeMat);
    stripeMesh.position.set(0, 0.125, -0.005);
    this.helmetGroup.add(stripeMesh);

    const visorMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.136, 0.142, 0.075, 18, 1, true, -Math.PI * 0.34, Math.PI * 0.68),
      helmetVisorMat
    );
    visorMesh.position.set(0, 0.11, 0.012);
    this.helmetGroup.add(visorMesh);
    this.helmetGroup.visible = false;
    head.add(this.helmetGroup);

    // 6. CHUNKY WHITE STREETWEAR SNEAKERS (Matches the crisp white sneakers in all 4 reference images!)
    const whiteLeatherMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38 });
    const outsoleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 });
    const heelTabMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 });

    const buildChunkyWhiteSneaker = () => {
      const shoe = new THREE.Group();
      const soleShape = new THREE.Shape();
      soleShape.moveTo(-0.052, -0.095);
      soleShape.quadraticCurveTo(-0.058, 0.04, -0.045, 0.125);
      soleShape.quadraticCurveTo(0, 0.162, 0.045, 0.125);
      soleShape.quadraticCurveTo(0.058, 0.04, 0.052, -0.095);
      soleShape.quadraticCurveTo(0, -0.115, -0.052, -0.095);

      const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
        depth: 0.036,
        bevelEnabled: true,
        bevelThickness: 0.007,
        bevelSize: 0.006,
        bevelSegments: 2,
      });
      soleGeo.rotateX(Math.PI * 0.5);
      const sole = new THREE.Mesh(soleGeo, outsoleMat);
      sole.position.set(0, -0.452, 0.025);
      sole.castShadow = true;
      shoe.add(sole);

      const upperGeo = new THREE.SphereGeometry(0.058, 14, 12);
      upperGeo.scale(0.92, 0.76, 1.68);
      const upper = new THREE.Mesh(upperGeo, whiteLeatherMat);
      upper.position.set(0, -0.422, 0.028);
      upper.castShadow = true;
      shoe.add(upper);

      const heelTab = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.028, 0.022), heelTabMat);
      heelTab.position.set(0, -0.395, -0.055);
      shoe.add(heelTab);

      return shoe;
    };

    lCalf.add(buildChunkyWhiteSneaker());
    rCalf.add(buildChunkyWhiteSneaker());

    // 7. SOFT RADIAL GROUND CONTACT SHADOW
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext('2d')!;
    const sGrad = sCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
    sGrad.addColorStop(0, 'rgba(0,0,0,0.52)');
    sGrad.addColorStop(0.6, 'rgba(0,0,0,0.22)');
    sGrad.addColorStop(1, 'rgba(0,0,0,0)');
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 128, 128);

    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    this.shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.98), shadowMat);
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.y = 0.024;
    this.mesh.add(this.shadowMesh);
  }

  public updateAnimation(
    action: CharacterAction,
    speed: number,
    isGrounded: boolean,
    dt: number,
    steerOrTurnAngle: number = 0
  ) {
    const hips = this.bones[B_HIPS];
    const spine = this.bones[B_SPINE];
    const chest = this.bones[B_CHEST];
    const head = this.bones[B_HEAD];
    const lUpperArm = this.bones[B_L_UPPER_ARM];
    const lForeArm = this.bones[B_L_FORE_ARM];
    const rUpperArm = this.bones[B_R_UPPER_ARM];
    const rForeArm = this.bones[B_R_FORE_ARM];
    const lThigh = this.bones[B_L_THIGH];
    const lCalf = this.bones[B_L_CALF];
    const rThigh = this.bones[B_R_THIGH];
    const rCalf = this.bones[B_R_CALF];

    this.helmetGroup.visible = action === 'ride';
    this.shadowMesh.visible = action !== 'ride';

    if (action === 'ride') {
      hips.position.y = THREE.MathUtils.damp(hips.position.y, 0.8, 14, dt);
      hips.position.z = THREE.MathUtils.damp(hips.position.z, -0.14, 14, dt);
      spine.rotation.x = THREE.MathUtils.damp(spine.rotation.x, 0.16, 14, dt);
      spine.rotation.y = THREE.MathUtils.damp(spine.rotation.y, 0, 14, dt);
      chest.rotation.x = THREE.MathUtils.damp(chest.rotation.x, 0.08, 14, dt);
      chest.rotation.z = THREE.MathUtils.damp(chest.rotation.z, -steerOrTurnAngle * 0.15, 12, dt);
      head.rotation.x = THREE.MathUtils.damp(head.rotation.x, -0.16, 14, dt);
      head.rotation.y = THREE.MathUtils.damp(head.rotation.y, steerOrTurnAngle * 0.35, 12, dt);

      lUpperArm.rotation.x = THREE.MathUtils.damp(
        lUpperArm.rotation.x,
        -0.82 - steerOrTurnAngle * 0.12,
        14,
        dt
      );
      lUpperArm.rotation.z = THREE.MathUtils.damp(lUpperArm.rotation.z, -0.1, 14, dt);
      lForeArm.rotation.x = THREE.MathUtils.damp(lForeArm.rotation.x, -0.58, 14, dt);

      rUpperArm.rotation.x = THREE.MathUtils.damp(
        rUpperArm.rotation.x,
        -0.82 + steerOrTurnAngle * 0.12,
        14,
        dt
      );
      rUpperArm.rotation.z = THREE.MathUtils.damp(rUpperArm.rotation.z, 0.1, 14, dt);
      rForeArm.rotation.x = THREE.MathUtils.damp(rForeArm.rotation.x, -0.58, 14, dt);

      lThigh.rotation.x = THREE.MathUtils.damp(lThigh.rotation.x, -1.18, 14, dt);
      lThigh.rotation.z = THREE.MathUtils.damp(lThigh.rotation.z, 0.14, 14, dt);
      lCalf.rotation.x = THREE.MathUtils.damp(lCalf.rotation.x, 1.24, 14, dt);

      rThigh.rotation.x = THREE.MathUtils.damp(rThigh.rotation.x, -1.18, 14, dt);
      rThigh.rotation.z = THREE.MathUtils.damp(rThigh.rotation.z, -0.14, 14, dt);
      rCalf.rotation.x = THREE.MathUtils.damp(rCalf.rotation.x, 1.24, 14, dt);
      return;
    }

    hips.position.z = THREE.MathUtils.damp(hips.position.z, 0, 14, dt);
    lThigh.rotation.z = THREE.MathUtils.damp(lThigh.rotation.z, 0.03, 12, dt);
    rThigh.rotation.z = THREE.MathUtils.damp(rThigh.rotation.z, -0.03, 12, dt);

    if (!isGrounded || action === 'jump') {
      hips.position.y = THREE.MathUtils.damp(hips.position.y, 0.96, 12, dt);
      spine.rotation.x = THREE.MathUtils.damp(spine.rotation.x, 0.12, 12, dt);
      chest.rotation.x = THREE.MathUtils.damp(chest.rotation.x, 0.05, 12, dt);
      chest.rotation.z = THREE.MathUtils.damp(chest.rotation.z, 0, 12, dt);

      lUpperArm.rotation.x = THREE.MathUtils.damp(lUpperArm.rotation.x, -0.95, 12, dt);
      lUpperArm.rotation.z = THREE.MathUtils.damp(lUpperArm.rotation.z, 0.25, 12, dt);
      rUpperArm.rotation.x = THREE.MathUtils.damp(rUpperArm.rotation.x, -0.75, 12, dt);
      rUpperArm.rotation.z = THREE.MathUtils.damp(rUpperArm.rotation.z, -0.25, 12, dt);
      lForeArm.rotation.x = THREE.MathUtils.damp(lForeArm.rotation.x, -0.65, 12, dt);
      rForeArm.rotation.x = THREE.MathUtils.damp(rForeArm.rotation.x, -0.55, 12, dt);

      lThigh.rotation.x = THREE.MathUtils.damp(lThigh.rotation.x, -0.55, 12, dt);
      lCalf.rotation.x = THREE.MathUtils.damp(lCalf.rotation.x, 0.85, 12, dt);
      rThigh.rotation.x = THREE.MathUtils.damp(rThigh.rotation.x, 0.18, 12, dt);
      rCalf.rotation.x = THREE.MathUtils.damp(rCalf.rotation.x, 0.48, 12, dt);
      return;
    }

    if (action === 'run' || (action === 'walk' && speed > 0.2)) {
      const isRunning = action === 'run' || speed > 5.5;
      // Cadence directly proportional to ground speed -> zero foot sliding!
      const freq = Math.max(3.5, speed * (isRunning ? 1.72 : 1.92));
      this.animTimer += dt * freq;

      const stride = THREE.MathUtils.clamp(speed * 0.11, 0.22, isRunning ? 0.84 : 0.52);
      const armArc = THREE.MathUtils.clamp(speed * 0.115, 0.2, isRunning ? 0.96 : 0.54);
      const phase = Math.sin(this.animTimer);
      const oppPhase = -phase;

      const bounce = Math.abs(Math.cos(this.animTimer)) * (isRunning ? 0.052 : 0.024);
      hips.position.y = THREE.MathUtils.damp(hips.position.y, 0.935 + bounce, 18, dt);
      spine.rotation.x = THREE.MathUtils.damp(spine.rotation.x, isRunning ? 0.14 : 0.04, 12, dt);
      spine.rotation.y = phase * 0.075;
      chest.rotation.y = phase * 0.065;
      chest.rotation.z = THREE.MathUtils.damp(
        chest.rotation.z,
        THREE.MathUtils.clamp(-steerOrTurnAngle * 0.18, -0.16, 0.16),
        10,
        dt
      );
      head.rotation.y = THREE.MathUtils.damp(
        head.rotation.y,
        THREE.MathUtils.clamp(steerOrTurnAngle * 0.25, -0.3, 0.3) - phase * 0.04,
        12,
        dt
      );
      head.rotation.x = THREE.MathUtils.damp(head.rotation.x, isRunning ? -0.07 : 0, 12, dt);

      lThigh.rotation.x = phase * stride;
      rThigh.rotation.x = oppPhase * stride;

      lCalf.rotation.x = phase > 0 ? phase * (isRunning ? 1.35 : 0.95) : 0.06;
      rCalf.rotation.x = oppPhase > 0 ? oppPhase * (isRunning ? 1.35 : 0.95) : 0.06;

      lUpperArm.rotation.x = oppPhase * armArc;
      rUpperArm.rotation.x = phase * armArc;
      lUpperArm.rotation.z = THREE.MathUtils.damp(lUpperArm.rotation.z, 0.07, 10, dt);
      rUpperArm.rotation.z = THREE.MathUtils.damp(rUpperArm.rotation.z, -0.07, 10, dt);

      lForeArm.rotation.x = isRunning
        ? -0.82 - Math.max(0, -oppPhase) * 0.32
        : -0.2 - Math.max(0, -oppPhase) * 0.28;
      rForeArm.rotation.x = isRunning
        ? -0.82 - Math.max(0, -phase) * 0.32
        : -0.2 - Math.max(0, -phase) * 0.28;
    } else {
      // Relaxed streetwear stance (matches the confident relaxed silhouette in the reference images!)
      this.animTimer += dt * 1.9;
      const breath = Math.sin(this.animTimer) * 0.01;

      hips.position.y = THREE.MathUtils.damp(hips.position.y, 0.94 + breath * 0.5, 8, dt);
      spine.rotation.x = THREE.MathUtils.damp(spine.rotation.x, 0, 8, dt);
      spine.rotation.y = THREE.MathUtils.damp(
        spine.rotation.y,
        Math.sin(this.animTimer * 0.5) * 0.025,
        6,
        dt
      );
      chest.rotation.x = THREE.MathUtils.damp(chest.rotation.x, breath * 1.3, 8, dt);
      chest.rotation.y = THREE.MathUtils.damp(chest.rotation.y, 0, 8, dt);
      chest.rotation.z = THREE.MathUtils.damp(chest.rotation.z, 0, 8, dt);
      head.rotation.x = THREE.MathUtils.damp(head.rotation.x, -0.03, 8, dt);
      head.rotation.y = THREE.MathUtils.damp(
        head.rotation.y,
        Math.sin(this.animTimer * 0.35) * 0.055,
        6,
        dt
      );

      lThigh.rotation.x = THREE.MathUtils.damp(lThigh.rotation.x, -0.025, 8, dt);
      rThigh.rotation.x = THREE.MathUtils.damp(rThigh.rotation.x, 0.025, 8, dt);
      lCalf.rotation.x = THREE.MathUtils.damp(lCalf.rotation.x, 0.045, 8, dt);
      rCalf.rotation.x = THREE.MathUtils.damp(rCalf.rotation.x, 0.045, 8, dt);

      lUpperArm.rotation.x = THREE.MathUtils.damp(lUpperArm.rotation.x, 0.03, 8, dt);
      rUpperArm.rotation.x = THREE.MathUtils.damp(rUpperArm.rotation.x, -0.02, 8, dt);
      lUpperArm.rotation.z = THREE.MathUtils.damp(lUpperArm.rotation.z, 0.06, 8, dt);
      rUpperArm.rotation.z = THREE.MathUtils.damp(rUpperArm.rotation.z, -0.06, 8, dt);
      lForeArm.rotation.x = THREE.MathUtils.damp(lForeArm.rotation.x, -0.12, 8, dt);
      rForeArm.rotation.x = THREE.MathUtils.damp(rForeArm.rotation.x, -0.12, 8, dt);
    }
  }
}
