/**
 * EastBankLandmarks V2.0: Iconic Real-Life Đà Nẵng East Bank Waterfront Attractions
 * 1. Tượng Cá Chép Hóa Rồng (Sculpted Non Nước White Marble Carp-Dragon Statue on Inscribed Dark-Granite
 *    Pedestal with Hydrangea Floral Ring, Golden Uplights & Arcing Fountain Jets)
 * 2. Cầu Tình Yêu Đà Nẵng (Walkable Love Lock Pier with Glowing Crimson Heart Lantern Trees & Golden Padlocks)
 * 3. Glowing 3D "ĐÀ NẴNG" Waterfront Letters, Curved Coconut Palms, Tropical Shade Trees & Slatted Benches
 */
import * as THREE from 'three';
import { TextureGenerator } from '../textures/TextureGenerator';
import { BoxCollider } from '../CollisionSystem';
import { StreetProps } from '../props/StreetProps';

interface FountainDroplet {
  mesh: THREE.Mesh;
  angle: number;
  phase: number;
  speed: number;
  isMouthJet: boolean;
}

export class EastBankLandmarks {
  public mesh: THREE.Group;
  public colliders: BoxCollider[] = [];

  private streetProps: StreetProps;
  private heartGlowMat: THREE.MeshStandardMaterial;
  private fountainPoolMat: THREE.MeshPhysicalMaterial;
  private bollardGlowMat: THREE.MeshStandardMaterial;
  private letterGlowMats: THREE.MeshStandardMaterial[] = [];
  private droplets: FountainDroplet[] = [];
  private animTimer: number = 0;

  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.name = 'EastBankLandmarksV2';

    this.streetProps = new StreetProps();
    this.mesh.add(this.streetProps.mesh);

    this.heartGlowMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });

    this.bollardGlowMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.15,
      roughness: 0.18,
    });

    const waterNormal = TextureGenerator.getWaterWaveNormalMap().clone();
    waterNormal.wrapS = THREE.RepeatWrapping;
    waterNormal.wrapT = THREE.RepeatWrapping;
    waterNormal.repeat.set(3, 3);
    waterNormal.needsUpdate = true;

    this.fountainPoolMat = TextureGenerator.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        normalMap: waterNormal,
        color: 0x0ea5e9,
        roughness: 0.08,
        metalness: 0.62,
        clearcoat: 0.95,
      }),
      0.95,
      1.25
    );

    // 1. Tượng Cá Chép Hóa Rồng (X = 46, Z = 22)
    this.buildCarpDragonFountain(46, 3.16, 22);

    // 2. Cầu Tình Yêu Đà Nẵng - Walkable Love Lock Pier over Han River (X: 16.5 to 35.8, Z = 38)
    this.buildLoveLockPier(38);

    // 3. Glowing 3D "ĐÀ NẴNG" Waterfront Check-in Sign (seen in reference image 3!)
    this.buildDaNangWaterfrontSign(39.4, 3.16, 31.2);

    // 4. East Bank Waterfront Curved Palms, Shade Trees, Slatted Benches & Heart Lantern Accents
    this.buildEastPromenadeDecor();
  }

  private createPedestalPlaqueTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 220;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#1e2430';
    ctx.fillRect(0, 0, 512, 220);

    // Subtle dark granite grain
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let i = 0; i < 180; i++) {
      ctx.fillRect((i * 73) % 512, (i * 41) % 220, 3, 2);
    }

    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 5;
    ctx.strokeRect(14, 14, 484, 192);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 42px serif';
    ctx.textAlign = 'center';
    ctx.fillText('Cá Chép Hóa Rồng', 256, 98);

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('Đà Nẵng', 256, 152);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private buildCarpDragonFountain(x: number, y: number, z: number) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const darkGraniteSet = TextureGenerator.clonePBRSet(TextureGenerator.getGranitePBRSet(), 2, 2);
    const darkGraniteMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: darkGraniteSet.map,
        normalMap: darkGraniteSet.normalMap,
        roughnessMap: darkGraniteSet.roughnessMap,
        color: 0x334155,
        roughness: 0.48,
        metalness: 0.16,
      }),
      1.15,
      0.95,
      true
    );

    const marbleSet = TextureGenerator.clonePBRSet(TextureGenerator.getNonNuocMarblePBRSet(), 3, 3);
    const marbleMat = TextureGenerator.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: marbleSet.map,
        normalMap: marbleSet.normalMap,
        roughnessMap: marbleSet.roughnessMap,
        color: 0xf8fafc,
        roughness: 0.16,
        metalness: 0.04,
        clearcoat: 0.82,
        clearcoatRoughness: 0.12,
      }),
      1.05,
      1.25
    );

    // 1. Circular Fountain Pool Basin + Floral Hydrangea Collar Ring
    const outerFloralCurb = new THREE.Mesh(
      new THREE.CylinderGeometry(6.35, 6.55, 0.34, 28),
      darkGraniteMat
    );
    outerFloralCurb.position.y = 0.17;
    outerFloralCurb.receiveShadow = true;
    group.add(outerFloralCurb);

    // Colorful hydrangea & pink/violet flower clusters ringing the fountain base (exact match to ref images 1 & 3!)
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x1f6335, roughness: 0.78 });
    const petalColors = [0xc084fc, 0xf472b6, 0xe879f9, 0xfb7185];
    const bushGeo = new THREE.DodecahedronGeometry(0.36, 1);
    const bloomGeo = new THREE.SphereGeometry(0.14, 8, 8);
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2;
      const rx = Math.cos(ang) * 5.82;
      const rz = Math.sin(ang) * 5.82;
      const bush = new THREE.Mesh(bushGeo, leafMat);
      bush.position.set(rx, 0.42, rz);
      bush.scale.set(1.2, 0.75, 1.2);
      group.add(bush);

      const bloomMat = new THREE.MeshStandardMaterial({
        color: petalColors[i % petalColors.length],
        roughness: 0.52,
      });
      const bloom = new THREE.Mesh(bloomGeo, bloomMat);
      bloom.position.set(rx * 1.01, 0.62, rz * 1.01);
      group.add(bloom);
    }

    const basinWall = new THREE.Mesh(
      new THREE.CylinderGeometry(5.25, 5.45, 0.68, 24),
      darkGraniteMat
    );
    basinWall.position.y = 0.34;
    basinWall.castShadow = true;
    basinWall.receiveShadow = true;
    group.add(basinWall);

    const poolWater = new THREE.Mesh(
      new THREE.CylinderGeometry(4.85, 4.85, 0.08, 28),
      this.fountainPoolMat
    );
    poolWater.position.y = 0.62;
    group.add(poolWater);

    // Warm golden underwater uplight rings around the pool
    for (let u = 0; u < 12; u++) {
      const ua = (u / 12) * Math.PI * 2;
      const uplight = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.14, 0.08, 10),
        this.bollardGlowMat
      );
      uplight.position.set(Math.cos(ua) * 4.15, 0.65, Math.sin(ua) * 4.15);
      group.add(uplight);
    }

    // 2. Stepped Dark-Granite Architectural Pedestal with "Cá Chép Hóa Rồng · Đà Nẵng" Plaque
    const stepBase = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.55, 4.1), darkGraniteMat);
    stepBase.position.y = 0.82;
    stepBase.castShadow = true;
    group.add(stepBase);

    const mainPlinth = new THREE.Mesh(new THREE.BoxGeometry(3.45, 1.65, 3.45), darkGraniteMat);
    mainPlinth.position.y = 1.85;
    mainPlinth.castShadow = true;
    mainPlinth.receiveShadow = true;
    group.add(mainPlinth);

    const corniceCap = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.22, 3.75), darkGraniteMat);
    corniceCap.position.y = 2.74;
    corniceCap.castShadow = true;
    group.add(corniceCap);

    const plaqueTex = this.createPedestalPlaqueTexture();
    const plaqueMat = new THREE.MeshStandardMaterial({
      map: plaqueTex,
      emissiveMap: plaqueTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.42,
      roughness: 0.3,
    });
    this.letterGlowMats.push(plaqueMat);

    // East-facing (+X toward Trần Hưng Đạo crosswalk) & West-facing (-X toward Sông Hàn) plaques
    [1.74, -1.74].forEach((px) => {
      const pGeo = new THREE.PlaneGeometry(2.65, 1.14);
      pGeo.rotateY(px > 0 ? Math.PI / 2 : -Math.PI / 2);
      const plaque = new THREE.Mesh(pGeo, plaqueMat);
      plaque.position.set(px, 1.86, 0);
      group.add(plaque);
    });

    // 3. Sculpted White Marble Wave Crest Base & S-Curved Carp-Dragon Statue
    const waveCrest = new THREE.Mesh(
      new THREE.TorusKnotGeometry(1.02, 0.26, 56, 12, 2, 3),
      marbleMat
    );
    waveCrest.rotation.x = Math.PI / 2;
    waveCrest.position.y = 3.05;
    waveCrest.castShadow = true;
    group.add(waveCrest);

    // Variable-radius sculpted carp body rising from Y = 3.0 to Y = 7.3
    const bodyCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.35, 3.05, 0),
      new THREE.Vector3(-0.48, 4.35, 0.12),
      new THREE.Vector3(0.28, 5.85, -0.1),
      new THREE.Vector3(-0.36, 7.25, 0),
    ]);
    const carpBody = new THREE.Mesh(
      new THREE.TubeGeometry(bodyCurve, 36, 0.74, 16, false),
      marbleMat
    );
    carpBody.castShadow = true;
    group.add(carpBody);

    // Sculpted marble carp scale bands along torso
    for (let s = 1; s <= 9; s++) {
      const u = s / 10;
      const pt = bodyCurve.getPointAt(u);
      const tang = bodyCurve.getTangentAt(u);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.73, 0.08, 8, 18), marbleMat);
      ring.position.copy(pt);
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tang);
      group.add(ring);
    }

    // Flowing bifurcated tail fins (ExtrudeGeometry fan blades — zero primitive cones!)
    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.quadraticCurveTo(0.85, 0.55, 1.45, 1.35);
    finShape.quadraticCurveTo(0.95, 0.25, 1.25, -0.35);
    finShape.quadraticCurveTo(0.55, -0.25, 0, 0);
    const finGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    });

    [-0.32, 0.32].forEach((tz, idx) => {
      const tailFin = new THREE.Mesh(finGeo, marbleMat);
      tailFin.position.set(0.55, 3.35, tz);
      tailFin.rotation.y = idx === 0 ? -0.38 : 0.38;
      tailFin.castShadow = true;
      group.add(tailFin);
    });

    // Sculpted Dragon Head at Summit facing Han River (-X)
    const dragonHead = new THREE.Group();
    dragonHead.position.set(-0.52, 7.68, 0);
    dragonHead.rotation.z = 0.24;

    const cranium = new THREE.Mesh(new THREE.DodecahedronGeometry(0.76, 1), marbleMat);
    cranium.scale.set(1.35, 1.0, 0.92);
    cranium.castShadow = true;
    dragonHead.add(cranium);

    const upperJaw = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.44, 0.86), marbleMat);
    upperJaw.position.set(-0.78, 0.14, 0);
    upperJaw.rotation.z = -0.12;
    upperJaw.castShadow = true;
    dragonHead.add(upperJaw);

    const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.3, 0.74), marbleMat);
    lowerJaw.position.set(-0.68, -0.34, 0);
    lowerJaw.rotation.z = 0.28;
    dragonHead.add(lowerJaw);

    // Swept marble dragon horns & mane crest
    [-0.36, 0.36].forEach((hz) => {
      const hornCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.15, 0.45, hz),
        new THREE.Vector3(0.65, 1.05, hz * 1.2),
        new THREE.Vector3(1.15, 1.55, hz * 1.35),
      ]);
      const horn = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 8, 0.11, 8, false), marbleMat);
      dragonHead.add(horn);

      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 8),
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.9,
        })
      );
      eye.position.set(-0.32, 0.3, hz * 1.18);
      dragonHead.add(eye);
    });

    group.add(dragonHead);

    // 4. Animated Fountain Water Jets (Perimeter Rim + High-Arcing Dragon Mouth Spout!)
    const dropGeo = new THREE.SphereGeometry(0.12, 6, 6);
    const dropMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.86,
    });

    for (let i = 0; i < 36; i++) {
      const drop = new THREE.Mesh(dropGeo, dropMat);
      const isMouthJet = i >= 20;
      if (isMouthJet) {
        drop.scale.set(1.45, 1.15, 1.45);
      }
      group.add(drop);
      this.droplets.push({
        mesh: drop,
        angle: ((i % 20) / 20) * Math.PI * 2,
        phase: (i / 36) * Math.PI * 2,
        speed: isMouthJet ? 1.85 + (i % 3) * 0.15 : 2.1 + (i % 4) * 0.25,
        isMouthJet,
      });
    }

    this.mesh.add(group);

    this.colliders.push({
      minX: x - 6.2,
      maxX: x + 6.2,
      minZ: z - 6.2,
      maxZ: z + 6.2,
      minY: 2.8,
      maxY: 11.5,
      name: 'CarpDragonFountain',
    });
  }

  private buildDaNangWaterfrontSign(x: number, y: number, z: number) {
    const signGroup = new THREE.Group();
    signGroup.position.set(x, y, z);
    signGroup.rotation.y = Math.PI * 0.42; // Angled toward Trần Hưng Đạo & Cá Chép Hóa Rồng plaza!

    const plinthMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.28, 0.85), plinthMat);
    plinth.position.y = 0.14;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    signGroup.add(plinth);

    // 3D Pink Location Pin Icon + Extruded Glowing White "ĐÀ NẴNG" Board
    const pinMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    this.letterGlowMats.push(pinMat);

    const pinRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.11, 10, 20), pinMat);
    pinRing.position.set(-2.25, 0.95, 0);
    signGroup.add(pinRing);

    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 220;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 1024, 220);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(244, 63, 94, 0.85)';
    ctx.shadowBlur = 18;
    ctx.font = '900 132px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ĐÀ NẴNG', 512, 118);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const textMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 1.2,
      transparent: true,
      alphaTest: 0.15,
      side: THREE.DoubleSide,
    });
    this.letterGlowMats.push(textMat);

    const lettersPlane = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.98), textMat);
    lettersPlane.position.set(0.35, 0.82, 0);
    signGroup.add(lettersPlane);

    this.mesh.add(signGroup);
  }

  private buildLoveLockPier(centerZ: number) {
    const pierGroup = new THREE.Group();
    const minX = 16.5;
    const maxX = 35.8;
    const length = maxX - minX;
    const midX = (minX + maxX) / 2;
    const deckWidth = 6.8;

    const teakSet = TextureGenerator.clonePBRSet(TextureGenerator.getTeakWoodPBRSet(), 6, 2);
    const deckMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: teakSet.map,
        normalMap: teakSet.normalMap,
        roughness: 0.52,
        metalness: 0.06,
      }),
      1.15,
      0.75,
      true
    );

    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
    const redRailMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.3, metalness: 0.65 });
    const goldLockMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.22, metalness: 0.9 });

    [18.5, 24.5, 30.5].forEach((px) => {
      [-2.6, 2.6].forEach((pzOff) => {
        const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 4.4, 10), concreteMat);
        pile.position.set(px, 1.1, centerZ + pzOff);
        pile.castShadow = true;
        pierGroup.add(pile);
      });
    });

    const mainDeck = new THREE.Mesh(new THREE.BoxGeometry(length, 0.24, deckWidth), deckMat);
    mainDeck.position.set(midX, 3.04, centerZ);
    mainDeck.receiveShadow = true;
    mainDeck.castShadow = true;
    pierGroup.add(mainDeck);

    const endRotunda = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.24, 24), deckMat);
    endRotunda.position.set(minX + 0.6, 3.05, centerZ);
    endRotunda.receiveShadow = true;
    pierGroup.add(endRotunda);

    const lockGeo = new THREE.BoxGeometry(0.08, 0.11, 0.05);
    [-deckWidth / 2 + 0.15, deckWidth / 2 - 0.15].forEach((zOff, sideIdx) => {
      const rz = centerZ + zOff;

      const topRail = new THREE.Mesh(new THREE.BoxGeometry(length - 1.2, 0.08, 0.09), redRailMat);
      topRail.position.set(midX + 0.5, 4.05, rz);
      pierGroup.add(topRail);

      const midWire = new THREE.Mesh(new THREE.BoxGeometry(length - 1.2, 0.03, 0.03), goldLockMat);
      midWire.position.set(midX + 0.5, 3.68, rz);
      pierGroup.add(midWire);

      for (let rx = minX + 2.2; rx <= maxX - 0.6; rx += 2.2) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.95, 8), redRailMat);
        post.position.set(rx, 3.6, rz);
        pierGroup.add(post);

        for (let k = 0; k < 4; k++) {
          const lx = rx - 0.8 + k * 0.42;
          const lock = new THREE.Mesh(lockGeo, (k + sideIdx) % 2 === 0 ? goldLockMat : this.heartGlowMat);
          lock.position.set(lx, 3.64 + (k % 2) * 0.05, rz);
          lock.rotation.z = (((k * 17) % 5) - 2) * 0.12;
          pierGroup.add(lock);
        }
      }

      [19.5, 26.5, 33.2].forEach((tx) => {
        const treeCol = this.createHeartLanternTree(redRailMat, goldLockMat);
        treeCol.position.set(tx, 3.16, rz);
        pierGroup.add(treeCol);
      });
    });

    // Additional iconic Heart Lantern Trees along the East Waterfront Promenade (matching reference photos!)
    [
      { x: 41.2, z: 29.5 },
      { x: 41.2, z: 45.5 },
      { x: 64.5, z: 15.8 },
    ].forEach((pt) => {
      const promHeartTree = this.createHeartLanternTree(redRailMat, goldLockMat);
      promHeartTree.position.set(pt.x, 3.16, pt.z);
      promHeartTree.scale.setScalar(1.12);
      this.mesh.add(promHeartTree);
    });

    for (let a = Math.PI * 0.55; a <= Math.PI * 1.45; a += Math.PI / 8) {
      const gx = minX + 0.6 + Math.cos(a) * 3.95;
      const gz = centerZ + Math.sin(a) * 3.95;
      const gPost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.95, 8), redRailMat);
      gPost.position.set(gx, 3.6, gz);
      pierGroup.add(gPost);
    }

    this.mesh.add(pierGroup);
  }

  private createHeartLanternTree(poleMat: THREE.Material, goldMat: THREE.Material): THREE.Group {
    const tree = new THREE.Group();

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.7, 8), poleMat);
    trunk.position.y = 1.85;
    trunk.castShadow = true;
    tree.add(trunk);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.18, 8), goldMat);
    collar.position.y = 2.85;
    tree.add(collar);

    // Extruded 3D Heart Geometry for crisp romantic lantern clusters
    const heartShape = new THREE.Shape();
    heartShape.moveTo(0, -0.18);
    heartShape.bezierCurveTo(0.24, -0.02, 0.26, 0.22, 0, 0.1);
    heartShape.bezierCurveTo(-0.26, 0.22, -0.24, -0.02, 0, -0.18);
    const heartGeo = new THREE.ExtrudeGeometry(heartShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    heartGeo.center();

    const heartOffsets = [
      { x: 0, y: 4.05, z: 0, s: 1.25 },
      { x: -0.52, y: 3.65, z: 0.25, s: 1.0 },
      { x: 0.52, y: 3.65, z: -0.25, s: 1.0 },
      { x: 0.28, y: 3.55, z: 0.48, s: 0.95 },
      { x: -0.28, y: 3.55, z: -0.48, s: 0.95 },
      { x: 0, y: 3.25, z: 0.58, s: 0.85 },
      { x: 0, y: 3.25, z: -0.58, s: 0.85 },
      { x: -0.38, y: 3.28, z: 0.35, s: 0.85 },
      { x: 0.38, y: 3.28, z: -0.35, s: 0.85 },
    ];

    heartOffsets.forEach((ho, idx) => {
      const heart = new THREE.Mesh(heartGeo, this.heartGlowMat);
      heart.position.set(ho.x, ho.y, ho.z);
      heart.scale.setScalar(ho.s);
      heart.rotation.y = idx * 0.55;
      tree.add(heart);
    });

    return tree;
  }

  private createCurvedCoconutPalm(x: number, y: number, z: number, seed: number): THREE.Group {
    const palm = new THREE.Group();
    palm.position.set(x, y, z);
    palm.rotation.y = seed * 1.3;

    const barkSet = TextureGenerator.getPalmBarkPBRSet();
    const barkMat = new THREE.MeshStandardMaterial({
      map: barkSet.map,
      normalMap: barkSet.normalMap,
      roughness: 0.88,
    });
    const frondMat = new THREE.MeshStandardMaterial({
      color: 0x1e6b34,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });

    const leanX = Math.sin(seed) * 0.55;
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(leanX * 0.4, 2.4, 0.12),
      new THREE.Vector3(leanX * 0.85, 4.9, -0.08),
      new THREE.Vector3(leanX, 6.8, 0),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 12, 0.22, 9, false), barkMat);
    trunk.castShadow = true;
    palm.add(trunk);

    // Arched extruded palm fronds (zero primitive cones!)
    const frondShape = new THREE.Shape();
    frondShape.moveTo(0, 0);
    frondShape.quadraticCurveTo(0.28, 1.3, 0, 2.95);
    frondShape.quadraticCurveTo(-0.28, 1.3, 0, 0);
    const frondGeo = new THREE.ExtrudeGeometry(frondShape, {
      depth: 0.025,
      bevelEnabled: false,
    });
    frondGeo.rotateX(Math.PI * 0.36);

    for (let f = 0; f < 11; f++) {
      const ang = (f / 11) * Math.PI * 2;
      const frondPivot = new THREE.Group();
      frondPivot.position.set(leanX, 6.75, 0);
      frondPivot.rotation.y = ang;
      const leaf = new THREE.Mesh(frondGeo, frondMat);
      leaf.rotation.x = 0.35 + (f % 2) * 0.16;
      leaf.castShadow = true;
      frondPivot.add(leaf);
      palm.add(frondPivot);
    }

    return palm;
  }

  private buildEastPromenadeDecor() {
    // 1. Curved Coconut Palms & Multi-Branch Shade Trees along East Waterfront Promenade
    const eastPalmZ = [-88, -64, -40, 56, 80, 104];
    eastPalmZ.forEach((pz, i) => {
      this.mesh.add(this.createCurvedCoconutPalm(58.5, 3.16, pz, i + 1));
      this.streetProps.createParkBench(40.2, 3.16, pz, -Math.PI / 2);
    });

    // Plaza benches & flower planters framing Cá Chép Hóa Rồng & Trần Hưng Đạo crosswalk!
    this.streetProps.createParkBench(55.2, 3.16, 17.5, Math.PI * 0.5);
    this.streetProps.createParkBench(55.2, 3.16, 26.8, Math.PI * 0.5);
    this.streetProps.createFlowerPlanter(62.5, 3.16, 16.5, 2.6, 1.15, 'hydrangea');
    this.streetProps.createFlowerPlanter(62.5, 3.16, 28.2, 2.6, 1.15, 'hibiscus');

    this.streetProps.createTropicalStreetTree(61.5, 3.16, 48.0, 0.95, 'lagerstroemia');
    this.streetProps.createTropicalStreetTree(61.5, 3.16, -24.0, 0.98, 'green');

    // Illuminated Stainless Bollards lining the East Waterfront Promenade curb (X = 69.6)
    const promBollardZs: number[] = [];
    for (let bz = -92; bz <= 108; bz += 8) {
      if (Math.abs(bz) < 12 || Math.abs(bz - 22) < 3.6) continue;
      promBollardZs.push(bz);
    }
    this.streetProps.createSidewalkBollardRow(69.6, 3.16, promBollardZs);
  }

  public setNightMode(isNight: boolean, intensity: number) {
    this.heartGlowMat.emissiveIntensity = isNight ? 2.2 * Math.max(0.7, intensity) : 0.65;
    this.bollardGlowMat.emissiveIntensity = isNight ? 1.8 : 0.35;
    this.streetProps.setNightMode(isNight);
    for (const mat of this.letterGlowMats) {
      mat.emissiveIntensity = isNight ? 1.65 : 0.55;
    }
  }

  public update(dt: number) {
    this.animTimer += dt;

    for (let i = 0; i < this.droplets.length; i++) {
      const d = this.droplets[i];
      const t = (this.animTimer * d.speed + d.phase) % 1.0;
      if (!d.isMouthJet) {
        // Perimeter inward fountain jets around dark-granite pedestal
        const r = THREE.MathUtils.lerp(4.45, 2.1, t);
        const h = 0.72 + Math.sin(t * Math.PI) * 2.15;
        d.mesh.position.set(Math.cos(d.angle) * r, h, Math.sin(d.angle) * r);
      } else {
        // High-arcing white water plume spouting from Carp-Dragon mouth toward Han River (-X)
        const sx = -1.65 - t * 3.35;
        const sy = 7.55 + Math.sin(t * Math.PI * 0.62) * 0.95 - t * t * 6.85;
        const sz = Math.sin(d.phase * 4.0) * 0.26 * t;
        d.mesh.position.set(sx, Math.max(0.68, sy), sz);
      }
    }
  }
}
