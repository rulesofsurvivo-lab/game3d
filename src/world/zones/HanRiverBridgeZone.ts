/**
 * HanRiverBridgeZone V2.1: Iconic Cầu Sông Hàn (Han River Cable-Stayed Swing Bridge)
 * Spans X = -71.0 to +71.0 at Z = +135, meeting Đường Bạch Đằng (-71) & Đường Trần Hưng Đạo (+71)
 * flush with zero encroachment into North-South traffic lanes, supported by solid granite stone abutments!
 */
import * as THREE from 'three';
import { CityZone, ZoneBounds } from './CityZone';
import { BoxCollider } from '../CollisionSystem';
import { TextureGenerator } from '../textures/TextureGenerator';

export class HanRiverBridgeZone implements CityZone {
  public readonly id = 'zone_han_river_bridge';
  public readonly name = 'Cầu Sông Hàn (Cầu Quay Dây Văng)';
  public readonly bounds: ZoneBounds = { minX: -76, maxX: 76, minZ: 124, maxZ: 146 };
  public readonly mesh: THREE.Group;

  private colliders: BoxCollider[] = [];
  private ledMatPrimary: THREE.MeshStandardMaterial;
  private ledMatSecondary: THREE.MeshStandardMaterial;
  private lampBulbMat: THREE.MeshStandardMaterial;
  private animTimer: number = 0;
  private isNight: boolean = false;

  private readonly spanHalfX = 71.0;

  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.name = 'HanRiverBridgeZone';

    this.ledMatPrimary = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.15,
      roughness: 0.25,
    });
    this.ledMatSecondary = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xdb2777,
      emissiveIntensity: 0.15,
      roughness: 0.25,
    });
    this.lampBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.18,
      roughness: 0.15,
    });
  }

  private bridgeElevation(x: number): number {
    const normX = x / this.spanHalfX;
    return 3.0 + 5.2 * Math.max(0, 1 - normX * normX);
  }

  public init() {
    const centerZ = 135;
    const spanSegments = 36;
    const minX = -this.spanHalfX;
    const maxX = this.spanHalfX;
    const segLen = (maxX - minX) / spanSegments;

    const asphaltSet = TextureGenerator.clonePBRSet(TextureGenerator.getAsphaltPBRSet(), 2, 2);
    const roadMat = TextureGenerator.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: asphaltSet.map,
        normalMap: asphaltSet.normalMap,
        roughnessMap: asphaltSet.roughnessMap,
        roughness: 0.72,
        metalness: 0.06,
        clearcoat: 0.4,
        clearcoatRoughness: 0.22,
      }),
      1.1,
      0.95,
      true
    );

    const concreteSet = TextureGenerator.clonePBRSet(TextureGenerator.getConcreteWallPBRSet(), 4, 4);
    const concreteMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: concreteSet.map,
        normalMap: concreteSet.normalMap,
        roughness: 0.76,
        color: 0xe2e8f0,
      }),
      1.15,
      0.75
    );

    const graniteSet = TextureGenerator.clonePBRSet(TextureGenerator.getGranitePBRSet(), 3, 3);
    const abutmentStoneMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: graniteSet.map,
        normalMap: graniteSet.normalMap,
        roughnessMap: graniteSet.roughnessMap,
        color: 0x94a3b8,
        roughness: 0.68,
        metalness: 0.08,
      }),
      1.25,
      0.85
    );

    const railSteelMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.28,
      metalness: 0.82,
    });
    const yellowLineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const whiteLineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

    // 1. PARABOLIC SEGMENTED BRIDGE GIRDER, ROADWAY, SIDEWALKS & BALUSTRADES (X = -71..+71)
    for (let i = 0; i < spanSegments; i++) {
      const x1 = minX + i * segLen;
      const x2 = x1 + segLen;
      const xm = (x1 + x2) * 0.5;
      const y1 = this.bridgeElevation(x1);
      const y2 = this.bridgeElevation(x2);
      const ym = (y1 + y2) * 0.5;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const chordLen = Math.hypot(dx, dy) + 0.06;
      const pitchZ = Math.atan2(dy, dx);

      const segGroup = new THREE.Group();
      segGroup.position.set(xm, ym, centerZ);
      segGroup.rotation.z = pitchZ;

      const isEndRamp = i === 0 || i === spanSegments - 1;
      const girderDepth = isEndRamp ? 0.36 : 1.08;
      const girder = new THREE.Mesh(
        new THREE.BoxGeometry(chordLen, girderDepth, 14.8),
        concreteMat
      );
      girder.position.y = -girderDepth * 0.5 - 0.04;
      girder.castShadow = true;
      girder.receiveShadow = true;
      segGroup.add(girder);

      [-7.52, 7.52].forEach((sz) => {
        const ledBar = new THREE.Mesh(
          new THREE.BoxGeometry(chordLen, 0.14, 0.12),
          i % 2 === 0 ? this.ledMatPrimary : this.ledMatSecondary
        );
        ledBar.position.set(0, -0.16, sz);
        segGroup.add(ledBar);
      });

      const deckRoad = new THREE.Mesh(new THREE.BoxGeometry(chordLen, 0.06, 11.6), roadMat);
      deckRoad.position.y = -0.01;
      deckRoad.receiveShadow = true;
      segGroup.add(deckRoad);

      [-0.14, 0.14].forEach((lz) => {
        const yLine = new THREE.Mesh(new THREE.BoxGeometry(chordLen, 0.02, 0.1), yellowLineMat);
        yLine.position.set(0, 0.025, lz);
        segGroup.add(yLine);
      });

      if (i % 2 === 0) {
        [-2.9, 2.9].forEach((wz) => {
          const wLine = new THREE.Mesh(new THREE.BoxGeometry(chordLen * 0.65, 0.02, 0.12), whiteLineMat);
          wLine.position.set(0, 0.025, wz);
          segGroup.add(wLine);
        });
      }

      [-6.65, 6.65].forEach((walkZ) => {
        const walkSlab = new THREE.Mesh(new THREE.BoxGeometry(chordLen, 0.2, 1.75), concreteMat);
        walkSlab.position.set(0, 0.08, walkZ);
        walkSlab.receiveShadow = true;
        segGroup.add(walkSlab);

        const railZ = walkZ > 0 ? 7.42 : -7.42;
        const topRail = new THREE.Mesh(new THREE.BoxGeometry(chordLen, 0.07, 0.09), railSteelMat);
        topRail.position.set(0, 1.06, railZ);
        segGroup.add(topRail);

        const midRail = new THREE.Mesh(new THREE.BoxGeometry(chordLen, 0.05, 0.06), railSteelMat);
        midRail.position.set(0, 0.6, railZ);
        segGroup.add(midRail);

        const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.98, 0.11), railSteelMat);
        post.position.set(0, 0.56, railZ);
        segGroup.add(post);
      });

      if (i % 4 === 2 && Math.abs(xm) < 62) {
        [-7.35, 7.35].forEach((lz) => {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.8, 8), railSteelMat);
          pole.position.set(0, 2.5, lz);
          pole.castShadow = true;
          segGroup.add(pole);

          const armDir = lz > 0 ? -1 : 1;
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.35), railSteelMat);
          arm.position.set(0, 4.85, lz + armDir * 0.6);
          segGroup.add(arm);

          const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.45), this.lampBulbMat);
          lamp.position.set(0, 4.78, lz + armDir * 1.15);
          segGroup.add(lamp);
        });
      }

      this.mesh.add(segGroup);
    }

    // 1b. SOLID GRANITE BRIDGE ABUTMENTS & RETAINING WALLS (Seals the hollow gap under land ramps!)
    this.buildSolidBridgeAbutment(-71.0, -47.0, centerZ, 15.1, abutmentStoneMat, concreteMat);
    this.buildSolidBridgeAbutment(47.0, 71.0, centerZ, 15.1, abutmentStoneMat, concreteMat);

    // Twin Promenade Support Columns at X = ±39.5
    [-39.5, 39.5].forEach((colX) => {
      const topY = this.bridgeElevation(colX) - 0.9;
      const h = Math.max(1.0, topY - 2.9);
      [-5.2, 5.2].forEach((cz) => {
        const col = new THREE.Mesh(
          new THREE.CylinderGeometry(0.95, 1.05, h, 14),
          concreteMat
        );
        col.position.set(colX, 2.9 + h * 0.5, centerZ + cz);
        col.castShadow = true;
        this.mesh.add(col);
      });
    });

    // 2. CENTRAL CIRCULAR SWING TURNTABLE PIER & AUXILIARY RIVER PIERS
    const turntableGroup = new THREE.Group();
    turntableGroup.position.set(0, 0, centerZ);

    const drumPier = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.6, 8.2, 24), concreteMat);
    drumPier.position.y = 2.65;
    drumPier.castShadow = true;
    drumPier.receiveShadow = true;
    turntableGroup.add(drumPier);

    const gearRing = new THREE.Mesh(
      new THREE.CylinderGeometry(7.05, 7.05, 0.45, 24),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.35 })
    );
    gearRing.position.y = 6.72;
    turntableGroup.add(gearRing);

    [-25, 25].forEach((px) => {
      const topY = this.bridgeElevation(px) - 1.15;
      const botY = -2.2;
      const h = topY - botY;
      const pier = new THREE.Mesh(new THREE.BoxGeometry(3.2, h, 13.2), concreteMat);
      pier.position.set(px, (topY + botY) * 0.5, 0);
      pier.castShadow = true;
      pier.receiveShadow = true;
      turntableGroup.add(pier);
    });

    // 3. ICONIC 29-METER A-FRAME CABLE-STAYED PYLON TOWER
    const pylonWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.38,
      metalness: 0.12,
    });

    const legHeight = 27.8;
    const legTiltAngle = Math.atan2(8.0, 26.5);

    [-1, 1].forEach((sideSign) => {
      const legGeo = new THREE.BoxGeometry(2.15, legHeight, 1.85);
      const leg = new THREE.Mesh(legGeo, pylonWhiteMat);
      leg.position.set(0, 20.2, sideSign * 4.85);
      leg.rotation.x = -sideSign * legTiltAngle;
      leg.castShadow = true;
      leg.receiveShadow = true;
      turntableGroup.add(leg);

      const legLed = new THREE.Mesh(
        new THREE.BoxGeometry(2.25, legHeight - 2, 0.22),
        this.ledMatPrimary
      );
      legLed.position.set(0, 20.2, sideSign * 4.85);
      legLed.rotation.x = -sideSign * legTiltAngle;
      turntableGroup.add(legLed);
    });

    const lowerStrut = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.35, 9.8), pylonWhiteMat);
    lowerStrut.position.set(0, 18.8, 0);
    lowerStrut.castShadow = true;
    turntableGroup.add(lowerStrut);

    const upperStrut = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.25, 4.6), pylonWhiteMat);
    upperStrut.position.set(0, 27.8, 0);
    upperStrut.castShadow = true;
    turntableGroup.add(upperStrut);

    const apexCrown = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.2, 2.8), pylonWhiteMat);
    apexCrown.position.set(0, 34.4, 0);
    apexCrown.castShadow = true;
    turntableGroup.add(apexCrown);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 4.5, 8), railSteelMat);
    spire.position.set(0, 38.0, 0);
    turntableGroup.add(spire);

    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), this.ledMatSecondary);
    beacon.position.set(0, 40.3, 0);
    turntableGroup.add(beacon);

    // 4. FAN-ARRANGED STEEL STAY CABLES (Crisp 0.08m gauge to prevent sub-pixel aliasing!)
    const cableMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.3,
      metalness: 0.45,
    });

    const anchorDistances = [12, 21, 30, 39, 48, 57];
    anchorDistances.forEach((dist, idx) => {
      const topY = 26.5 + idx * 1.45;
      const topZAbs = THREE.MathUtils.lerp(2.4, 0.85, idx / (anchorDistances.length - 1));

      [-1, 1].forEach((xSign) => {
        const deckX = xSign * dist;
        const deckY = this.bridgeElevation(deckX) + 0.55;

        [-1, 1].forEach((zSign) => {
          const start = new THREE.Vector3(0, topY, zSign * topZAbs);
          const end = new THREE.Vector3(deckX, deckY, zSign * 7.25);
          const vec = new THREE.Vector3().subVectors(end, start);
          const length = vec.length();
          const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);

          const cableGeo = new THREE.CylinderGeometry(0.08, 0.08, length, 6);
          const cable = new THREE.Mesh(cableGeo, cableMat);
          cable.position.copy(mid);
          cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vec.clone().normalize());
          turntableGroup.add(cable);
        });
      });
    });

    this.mesh.add(turntableGroup);

    // 5. BRIDGE APPROACH NAME MONUMENTS PLACED ON SIDEWALKS (Clear of traffic lanes!)
    this.createBridgeSignMonument(-69.2, 3.08, centerZ - 9.2, 'CẦU SÔNG HÀN', Math.PI / 2);
    this.createBridgeSignMonument(69.2, 3.08, centerZ + 9.2, 'CẦU SÔNG HÀN', -Math.PI / 2);
  }

  private buildSolidBridgeAbutment(
    xStart: number,
    xEnd: number,
    centerZ: number,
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
      const topY = Math.max(baseY + 0.06, this.bridgeElevation(x) - 0.16);

      // 4 vertices per cross-section: bottom-left, top-left, top-right, bottom-right
      positions.push(
        x, baseY, centerZ - halfW,
        x, topY, centerZ - halfW,
        x, topY, centerZ + halfW,
        x, baseY, centerZ + halfW
      );
      uvs.push(u * 4, 0, u * 4, (topY - baseY) * 0.4, u * 4, (topY - baseY) * 0.4, u * 4, 0);
    }

    for (let i = 0; i < steps; i++) {
      const a = i * 4;
      const b = (i + 1) * 4;
      // North/South retaining walls
      indices.push(a, b, a + 1, b, b + 1, a + 1);
      indices.push(a + 2, b + 2, a + 3, b + 2, b + 3, a + 3);
    }
    // End cap at river-facing vertical abutment wall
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

    // Architectural stone vertical pilasters at river-facing abutment end
    const faceX = xStart < 0 ? xEnd : xStart;
    const faceTop = this.bridgeElevation(faceX) - 0.12;
    const faceH = Math.max(0.5, faceTop - baseY);
    const endCapBeam = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, faceH, widthZ + 0.5),
      trimMat
    );
    endCapBeam.position.set(faceX, baseY + faceH * 0.5, centerZ);
    endCapBeam.castShadow = true;
    this.mesh.add(endCapBeam);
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
    ctx.fillText('BIỂU TƯỢNG CẦU QUAY ĐÀ NẴNG', 256, 118);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const plateMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });
    [-0.26, 0.26].forEach((pz) => {
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.95, 0.98), plateMat);
      if (pz < 0) plate.rotation.y = Math.PI;
      plate.position.set(0, 0.65, pz);
      group.add(plate);
    });

    this.mesh.add(group);
  }

  public update(dt: number) {
    if (!this.isNight) return;
    this.animTimer += dt;
    const hue1 = (this.animTimer * 0.06) % 1;
    const hue2 = (hue1 + 0.38) % 1;
    this.ledMatPrimary.color.setHSL(hue1, 0.85, 0.6);
    this.ledMatPrimary.emissive.setHSL(hue1, 0.9, 0.48);
    this.ledMatSecondary.color.setHSL(hue2, 0.85, 0.6);
    this.ledMatSecondary.emissive.setHSL(hue2, 0.9, 0.48);
  }

  public getColliders(): BoxCollider[] {
    return this.colliders;
  }

  public setNightMode(isNight: boolean, intensity: number) {
    this.isNight = isNight;
    const glow = isNight ? 1.75 * Math.max(0.65, intensity) : 0.08;
    this.ledMatPrimary.emissiveIntensity = glow;
    this.ledMatSecondary.emissiveIntensity = glow;
    this.lampBulbMat.emissiveIntensity = isNight ? 1.85 : 0.12;
  }

  public dispose() {}
}
