/**
 * CafeProps V2.0: Authentic Đà Nẵng Riverside Café Terraces & Street Food Culture
 * Features crimson octagonal scalloped parasols, natural wood tables with warm glowing table lanterns,
 * woven rattan bistro chairs, phin iced coffee, chalkboard menus, and parked 3D scooters.
 */
import * as THREE from 'three';
import { TextureGenerator } from '../textures/TextureGenerator';

export class CafeProps {
  public mesh: THREE.Group;
  public lanternGlowMats: THREE.MeshStandardMaterial[] = [];

  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.name = 'CafePropsGroupV2';
  }

  /**
   * Complete outdoor riverside café terrace set (Wood Table + Warm Glowing Table Lantern + 4 Rattan Chairs + Crimson Scalloped Parasol)
   */
  public createCafeSet(x: number, y: number, z: number, parasolColor: number = 0x9f1239): THREE.Group {
    const setGroup = new THREE.Group();
    setGroup.position.set(x, y, z);

    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.82,
      roughness: 0.25,
    });
    const teakSet = TextureGenerator.getTeakWoodPBRSet();
    const woodMat = new THREE.MeshStandardMaterial({
      map: teakSet.map,
      normalMap: teakSet.normalMap,
      roughness: 0.52,
    });
    const rattanMat = new THREE.MeshStandardMaterial({
      color: 0x451a03,
      roughness: 0.82,
    });
    const parasolFabricMat = new THREE.MeshStandardMaterial({
      color: parasolColor,
      roughness: 0.68,
      side: THREE.DoubleSide,
    });

    // 1. SQUARE / ROUND TEAK BISTRO TABLE
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.04, 0.88), woodMat);
    tableTop.position.y = 0.74;
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    setGroup.add(tableTop);

    const tablePole = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.72, 10), steelMat);
    tablePole.position.y = 0.36;
    const tableBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.46), steelMat);
    tableBase.position.y = 0.018;
    setGroup.add(tablePole, tableBase);

    // 2. WARM GLOWING TABLE LANTERN + ICED COFFEE GLASSES (Matches reference images!)
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    this.lanternGlowMats.push(lanternMat);

    const lanternFrame = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.2, 0.13), steelMat);
    lanternFrame.position.set(0.14, 0.86, 0.1);
    const lanternCore = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.15, 10), lanternMat);
    lanternCore.position.set(0.14, 0.86, 0.1);
    setGroup.add(lanternFrame, lanternCore);

    const coffeeMat = new THREE.MeshPhysicalMaterial({
      color: 0x78350f,
      transparent: true,
      opacity: 0.82,
      roughness: 0.12,
      clearcoat: 0.9,
    });
    const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.11, 10), coffeeMat);
    cup1.position.set(-0.18, 0.81, -0.12);
    const cup2 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.11, 10), coffeeMat);
    cup2.position.set(-0.15, 0.81, 0.16);
    setGroup.add(cup1, cup2);

    // 3. FOUR WOVEN RATTAN BISTRO CHAIRS
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const chair = this.createBistroChair(rattanMat, steelMat);
      chair.position.set(Math.sin(angle) * 0.78, 0, Math.cos(angle) * 0.78);
      chair.rotation.y = angle + Math.PI;
      setGroup.add(chair);
    }

    // 4. LARGE OCTAGONAL SUN PARASOL WITH SCALLOPED VALANCE SKIRT
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 2.75, 10), steelMat);
    pole.position.y = 1.375;
    setGroup.add(pole);

    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.52, 8), parasolFabricMat);
    canopy.position.y = 2.72;
    canopy.castShadow = true;
    setGroup.add(canopy);

    // Valance skirt around umbrella rim
    const valance = new THREE.Mesh(
      new THREE.CylinderGeometry(1.74, 1.75, 0.18, 8, 1, true),
      parasolFabricMat
    );
    valance.position.y = 2.38;
    setGroup.add(valance);

    this.mesh.add(setGroup);
    return setGroup;
  }

  private createBistroChair(chairMat: THREE.Material, legMat: THREE.Material): THREE.Group {
    const chair = new THREE.Group();

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.42), chairMat);
    seat.position.y = 0.44;
    seat.castShadow = true;
    chair.add(seat);

    const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.035), chairMat);
    back.position.set(0, 0.66, -0.2);
    back.rotation.x = -0.12;
    back.castShadow = true;
    chair.add(back);

    [-0.17, 0.17].forEach((lx) => {
      [-0.17, 0.17].forEach((lz) => {
        const legGeo = new THREE.CylinderGeometry(0.016, 0.014, 0.44, 6);
        legGeo.translate(0, 0.22, 0);
        const leg = new THREE.Mesh(legGeo, legMat);
        leg.position.set(lx, 0, lz);
        leg.castShadow = true;
        chair.add(leg);
      });
    });

    return chair;
  }

  /**
   * Sidewalk Wooden Chalkboard Menu Easel (Bảng thực đơn Đà Nẵng Riverside Café)
   */
  public createMenuBoard(x: number, y: number, z: number, title: string, rotY: number = 0) {
    const boardGroup = new THREE.Group();
    boardGroup.position.set(x, y, z);
    boardGroup.rotation.y = rotY;

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 });

    [-0.32, 0.32].forEach((xOff) => {
      const legF = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.18, 0.04), woodMat);
      legF.position.set(xOff, 0.58, 0.14);
      legF.rotation.x = -0.18;
      const legB = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.18, 0.04), woodMat);
      legB.position.set(xOff, 0.58, -0.14);
      legB.rotation.x = 0.18;
      legF.castShadow = true;
      boardGroup.add(legF, legB);
    });

    const boardMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.92 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.86, 0.04), boardMat);
    board.position.set(0, 0.66, 0.08);
    board.rotation.x = -0.18;
    board.castShadow = true;
    boardGroup.add(board);

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 340;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, 256, 340);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, 236, 320);

      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, 128, 48);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '16px sans-serif';
      ctx.fillText('• Cà Phê Muối: 25k', 128, 105);
      ctx.fillText('• Cà Phê Dừa: 35k', 128, 142);
      ctx.fillText('• Trà Đào Cam Sả: 30k', 128, 179);
      ctx.fillText('• Bánh Mì Đà Nẵng: 25k', 128, 216);

      // Coffee cup icon
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.strokeRect(104, 248, 48, 34);
      ctx.beginPath();
      ctx.moveTo(92, 288);
      ctx.lineTo(164, 288);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.6, 0.8),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    plate.position.set(0, 0.66, 0.105);
    plate.rotation.x = -0.18;
    boardGroup.add(plate);

    this.mesh.add(boardGroup);
  }

  /**
   * Traditional Vietnamese Bánh Mì Đà Nẵng Street Food Cart
   */
  public createBanhMiCart(x: number, y: number, z: number, rotY: number = 0): THREE.MeshStandardMaterial {
    const cart = new THREE.Group();
    cart.position.set(x, y, z);
    cart.rotation.y = rotY;

    const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.22 });
    const redAccent = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
      clearcoat: 0.9,
    });
    const warmLightMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    });
    this.lanternGlowMats.push(warmLightMat);
    const breadMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72 });

    const counter = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.86, 1.55), steelMat);
    counter.position.y = 0.56;
    counter.castShadow = true;
    cart.add(counter);

    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.42, 1.56), redAccent);
    apron.position.y = 0.48;
    cart.add(apron);

    const displayCase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.68, 1.48), glassMat);
    displayCase.position.y = 1.34;
    cart.add(displayCase);

    for (let b = 0; b < 5; b++) {
      const loaf = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 6, 8), breadMat);
      loaf.rotation.z = Math.PI / 2;
      loaf.position.set(0, 1.08, -0.46 + b * 0.23);
      cart.add(loaf);
    }

    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 1.2), warmLightMat);
    bulb.position.y = 1.62;
    cart.add(bulb);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 1.85), redAccent);
    canopy.position.y = 1.98;
    canopy.castShadow = true;
    cart.add(canopy);

    [-0.68, 0.68].forEach((pz) => {
      [-0.36, 0.36].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 6), steelMat);
        post.position.set(px, 1.48, pz);
        cart.add(post);
      });
    });

    const tireMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    [-0.45, 0.45].forEach((wx) => {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 16), tireMat);
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(wx, 0.24, 0.2);
      cart.add(wheel);
    });

    this.mesh.add(cart);
    return warmLightMat;
  }

  /**
   * Sculpted Multi-Part Parked Vietnamese Scooters along Sidewalk Curb
   */
  public createParkedScooterRow(x: number, y: number, startZ: number, count: number) {
    const colors = [0x991b1b, 0xf8fafc, 0x1e3a8a, 0x111827, 0x0f766e];
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.82 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.16 });

    // Extruded aerodynamic side fairing profile
    const fairingShape = new THREE.Shape();
    fairingShape.moveTo(-0.55, 0.26);
    fairingShape.quadraticCurveTo(-0.15, 0.24, 0.12, 0.26);
    fairingShape.lineTo(0.32, 0.68);
    fairingShape.lineTo(0.18, 0.72);
    fairingShape.lineTo(0.02, 0.36);
    fairingShape.lineTo(-0.18, 0.58);
    fairingShape.quadraticCurveTo(-0.48, 0.64, -0.58, 0.48);
    fairingShape.closePath();

    const fairingGeo = new THREE.ExtrudeGeometry(fairingShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    fairingGeo.rotateY(Math.PI / 2);
    fairingGeo.center();

    for (let i = 0; i < count; i++) {
      const scooter = new THREE.Group();
      scooter.position.set(x, y, startZ + i * 1.25);
      scooter.rotation.y = 0.42;
      scooter.rotation.z = 0.08;

      const paintMat = new THREE.MeshPhysicalMaterial({
        color: colors[i % colors.length],
        roughness: 0.2,
        metalness: 0.55,
        clearcoat: 0.9,
      });

      [-0.52, 0.52].forEach((wz) => {
        const w = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 8, 14), tireMat);
        w.rotation.y = Math.PI / 2;
        w.position.set(0, 0.24, wz);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 10), rimMat);
        rim.rotation.z = Math.PI / 2;
        rim.position.set(0, 0.24, wz);
        scooter.add(w, rim);
      });

      const body = new THREE.Mesh(fairingGeo, paintMat);
      body.position.set(0, 0.48, -0.04);
      body.castShadow = true;
      scooter.add(body);

      const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.42, 6, 10), seatMat);
      seat.rotation.x = Math.PI / 2;
      seat.scale.set(1.1, 1.0, 0.55);
      seat.position.set(0, 0.69, -0.22);
      scooter.add(seat);

      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 8), chromeMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, 0.96, 0.34);
      scooter.add(bar);

      // Side mirrors
      [-0.24, 0.24].forEach((mx) => {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 5), chromeMat);
        stem.position.set(mx, 1.04, 0.34);
        const glass = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), chromeMat);
        glass.scale.set(1.2, 0.8, 0.35);
        glass.position.set(mx * 1.12, 1.12, 0.34);
        scooter.add(stem, glass);
      });

      this.mesh.add(scooter);
    }
  }

  public createSilkLanternGarland(
    x: number,
    groundY: number,
    zStart: number,
    zEnd: number
  ): THREE.MeshStandardMaterial[] {
    const glowMats: THREE.MeshStandardMaterial[] = [];
    const cordMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const lanternColors = [0xef4444, 0xfacc15, 0x10b981, 0xec4899, 0xf97316];

    const poleHeight = 3.05;
    const topY = groundY + poleHeight;
    const span = Math.abs(zEnd - zStart);
    const cordPts = [
      new THREE.Vector3(x, topY, zStart),
      new THREE.Vector3(x, topY - 0.36, (zStart + zEnd) / 2),
      new THREE.Vector3(x, topY, zEnd),
    ];
    const curve = new THREE.CatmullRomCurve3(cordPts);
    const cord = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.015, 5, false), cordMat);
    this.mesh.add(cord);

    [zStart, zEnd].forEach((pz) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, poleHeight, 8), cordMat);
      pole.position.set(x, groundY + poleHeight / 2, pz);
      pole.castShadow = true;
      this.mesh.add(pole);
    });

    const count = Math.max(4, Math.floor(span / 1.4));
    for (let i = 1; i < count; i++) {
      const u = i / count;
      const pt = curve.getPointAt(u);
      const col = lanternColors[i % lanternColors.length];
      const mat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.9,
        roughness: 0.35,
      });
      glowMats.push(mat);

      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mat);
      lantern.scale.set(1, 1.25, 1);
      lantern.position.set(pt.x, pt.y - 0.24, pt.z);
      this.mesh.add(lantern);
    }

    return glowMats;
  }
}
