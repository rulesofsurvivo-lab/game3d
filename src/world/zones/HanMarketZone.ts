/**
 * HanMarketZone: Historic Downtown Trần Phú Avenue, Cross-Streets & Iconic Chợ Hàn (Han Market)
 * Opens up the entire Western Da Nang urban grid (X: -215 to -78, Z: -192 to +204):
 * - Đường Trần Phú (X = -152) parallel to Đường Bạch Đằng
 * - 4 East-West Cross-Streets: Hùng Vương (Z=135 -> Cầu Sông Hàn), Trần Quốc Toản (Z=76),
 *   Nguyễn Văn Linh (Z=0 -> Cầu Rồng), and Nguyễn Thái Học (Z=-112)
 * - Iconic 2-story ochre-yellow Nhà Lồng Chợ Hàn with clock gable, arched colonnades,
 *   outdoor conical-hat fruit/silk/specialty stalls, and heritage Trần Phú commercial blocks.
 */
import * as THREE from 'three';
import { CityZone, ZoneBounds } from './CityZone';
import { BoxCollider } from '../CollisionSystem';
import { StreetProps } from '../props/StreetProps';
import { TextureGenerator } from '../textures/TextureGenerator';

export class HanMarketZone implements CityZone {
  public readonly id = 'zone_han_market';
  public readonly name = 'Phố Cổ Trần Phú & Chợ Hàn Đà Nẵng';
  public readonly bounds: ZoneBounds = { minX: -215, maxX: -78, minZ: -195, maxZ: 205 };
  public readonly mesh: THREE.Group;

  private streetProps: StreetProps;
  private colliders: BoxCollider[] = [];
  private glowMaterials: THREE.MeshStandardMaterial[] = [];

  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.name = 'HanMarketZone';
    this.streetProps = new StreetProps();
    this.mesh.add(this.streetProps.mesh);
  }

  public init() {
    // 1. ĐƯỜNG TRẦN PHÚ 4-LANE AVENUE (X = -152, Z: -192 to +204)
    this.streetProps.createRoadway(-152, -192, 204, 14.0, [], [-155, -112, 0, 76, 135]);

    // 2. FIVE INTERCONNECTED EAST-WEST CROSS-STREETS (Meeting all 3 bridge approach ramps at X = -124.0m!)
    this.streetProps.createEastWestRoadway(135, -208, -123.5, 15.2, [-152]);  // Đường Hùng Vương -> Cầu Sông Hàn
    this.streetProps.createEastWestRoadway(76, -145, -85.0, 12.0);            // Đường Trần Quốc Toản (South of Chợ Hàn)
    this.streetProps.createEastWestRoadway(0, -208, -123.5, 17.2, [-152]);    // Đường Nguyễn Văn Linh -> Cầu Rồng
    this.streetProps.createEastWestRoadway(-112, -208, -85.0, 13.0, [-152]);  // Đường Nguyễn Thái Học
    this.streetProps.createEastWestRoadway(-155, -208, -123.5, 15.2, [-152]); // Đường Duy Tân -> Cầu Trần Thị Lý

    // Street Name Signs at Major Intersections
    this.streetProps.createStreetNameSign(-144, 3.16, 12, 'ĐƯỜNG TRẦN PHÚ', Math.PI / 2);
    this.streetProps.createStreetNameSign(-144, 3.16, 124, 'ĐƯỜNG TRẦN PHÚ', Math.PI / 2);
    this.streetProps.createStreetNameSign(-128, 3.16, 125, 'ĐƯỜNG HÙNG VƯƠNG', 0);
    this.streetProps.createStreetNameSign(-128, 3.16, -11, 'NGUYỄN VĂN LINH', 0);
    this.streetProps.createStreetNameSign(-90, 3.16, 84, 'TRẦN QUỐC TOẢN', 0);
    this.streetProps.createStreetNameSign(-90, 3.16, -104, 'NGUYỄN THÁI HỌC', 0);

    // 3. GRANITE SIDEWALK PLAZAS AROUND BLOCKS (Segmented cleanly around roads + continuous sub-slab)
    const graniteSet = TextureGenerator.clonePBRSet(TextureGenerator.getGranitePBRSet(), 6, 18);
    const plazaMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: graniteSet.map,
        normalMap: graniteSet.normalMap,
        roughnessMap: graniteSet.roughnessMap,
        roughness: 0.72,
        metalness: 0.06,
      }),
      1.2,
      0.8
    );

    const downtownSubSlab = new THREE.Mesh(new THREE.BoxGeometry(114, 0.06, 396), plazaMat);
    downtownSubSlab.position.set(-142, 2.974, 6);
    downtownSubSlab.receiveShadow = true;
    this.mesh.add(downtownSubSlab);

    // Chợ Hàn Full Block Pedestrian Courtyard (X: -144.5 to -85.5, Z: 82.5 to 121.5)
    const marketPlaza = new THREE.Mesh(new THREE.BoxGeometry(59, 0.16, 39.0), plazaMat);
    marketPlaza.position.set(-115, 3.08, 102.0);
    marketPlaza.receiveShadow = true;
    this.mesh.add(marketPlaza);

    // Western Trần Phú Sidewalk Blocks (X: -198 to -159.5)
    const westTranPhuBlocks = [
      { z1: -192, z2: -164 },
      { z1: -146, z2: -120 },
      { z1: -104, z2: -10 },
      { z1: 10, z2: 126 },
      { z1: 144, z2: 204 },
    ];
    for (const blk of westTranPhuBlocks) {
      const len = blk.z2 - blk.z1;
      const midZ = (blk.z1 + blk.z2) / 2;
      const sw = new THREE.Mesh(new THREE.BoxGeometry(38, 0.16, len), plazaMat);
      sw.position.set(-178.5, 3.08, midZ);
      sw.receiveShadow = true;
      this.mesh.add(sw);
    }

    // Mid-block connectors along East side of Trần Phú (X: -144.5 to -131.0, clear of bridge ramp merge!)
    const midBlocks = [
      { z1: -192, z2: -164 },
      { z1: -146, z2: -120 },
      { z1: -104, z2: -10 },
      { z1: 10, z2: 69 },
      { z1: 144, z2: 204 },
    ];
    for (const mb of midBlocks) {
      const len = mb.z2 - mb.z1;
      const midZ = (mb.z1 + mb.z2) / 2;
      const sw = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.16, len), plazaMat);
      sw.position.set(-137.5, 3.08, midZ);
      sw.receiveShadow = true;
      this.mesh.add(sw);
    }

    // 4. ICONIC NHÀ LỒNG CHỢ HÀN (HAN MARKET MAIN PAVILION) AT (X = -115, Z = 104.5)
    this.buildHanMarketHall(-115, 104.5);

    // 5. VIBRANT OUTDOOR MARKET STALLS AROUND CHỢ HÀN COURTYARD
    this.buildOutdoorMarketStalls();

    // 6. HISTORIC TRẦN PHÚ COMMERCIAL & CULTURAL BUILDINGS (X = -180)
    this.buildTranPhuDistrict();
  }

  private buildHanMarketHall(cx: number, cz: number) {
    const hall = new THREE.Group();
    hall.position.set(cx, 3.16, cz);

    const hallW = 36; // X width (-133 to -97)
    const hallD = 26; // Z depth (91.5 to 117.5)
    const hallH = 10.2;

    const stuccoSet = TextureGenerator.clonePBRSet(TextureGenerator.getStuccoWallPBRSet(), 6, 4);
    const yellowWallMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: stuccoSet.map,
        normalMap: stuccoSet.normalMap,
        roughnessMap: stuccoSet.roughnessMap,
        color: 0xfde047, // Classic French-Colonial ochre yellow of Chợ Hàn!
        roughness: 0.76,
      }),
      1.15,
      0.65
    );

    const creamTrimMat = new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      roughness: 0.6,
    });
    const greenShutterMat = new THREE.MeshStandardMaterial({
      color: 0x15803d,
      roughness: 0.55,
    });

    const roofSet = TextureGenerator.clonePBRSet(TextureGenerator.getTerracottaRoofPBRSet(), 8, 6);
    const roofMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: roofSet.map,
        normalMap: roofSet.normalMap,
        roughnessMap: roofSet.roughnessMap,
        roughness: 0.7,
      }),
      1.3,
      0.75
    );

    const interiorMarketGlow = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    });
    this.glowMaterials.push(interiorMarketGlow);

    // Main 2-story market structure
    const mainBody = new THREE.Mesh(new THREE.BoxGeometry(hallW, hallH, hallD), yellowWallMat);
    mainBody.position.y = hallH / 2;
    mainBody.castShadow = true;
    mainBody.receiveShadow = true;
    hall.add(mainBody);

    // Ground & Mid-level white architectural cornice bands
    [4.8, hallH].forEach((cy) => {
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(hallW + 0.7, 0.36, hallD + 0.7),
        creamTrimMat
      );
      band.position.y = cy;
      band.castShadow = true;
      hall.add(band);
    });

    // Arched Colonnade Pilasters & Bustling Glowing Market Bays on All 4 Facades
    for (let z = -10; z <= 10; z += 5) {
      [-hallW / 2 - 0.15, hallW / 2 + 0.15].forEach((sideX) => {
        // Pilaster column
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, hallH, 0.75), creamTrimMat);
        col.position.set(sideX, hallH / 2, z + 2.5);
        col.castShadow = true;
        hall.add(col);

        // Ground floor open market archway glow
        const bay = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.6, 3.6), interiorMarketGlow);
        bay.position.set(sideX * 0.995, 1.9, z);
        hall.add(bay);

        // Second floor green louvered ventilation windows
        const louver = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.4, 2.6), greenShutterMat);
        louver.position.set(sideX * 0.998, 7.2, z);
        hall.add(louver);
      });
    }

    // Double-Tiered Hipped Terracotta Roof with Raised Clerestory Ventilation Lantern
    const lowerRoofGeo = new THREE.ConeGeometry(23.5, 3.6, 4);
    lowerRoofGeo.rotateY(Math.PI / 4);
    lowerRoofGeo.scale(1.12, 1.0, 0.84);
    const lowerRoof = new THREE.Mesh(lowerRoofGeo, roofMat);
    lowerRoof.position.y = hallH + 1.8;
    lowerRoof.castShadow = true;
    hall.add(lowerRoof);

    const clerestory = new THREE.Mesh(new THREE.BoxGeometry(18, 1.6, 12), creamTrimMat);
    clerestory.position.y = hallH + 3.2;
    clerestory.castShadow = true;
    hall.add(clerestory);

    const upperRoofGeo = new THREE.ConeGeometry(13.5, 2.6, 4);
    upperRoofGeo.rotateY(Math.PI / 4);
    upperRoofGeo.scale(1.15, 1.0, 0.82);
    const upperRoof = new THREE.Mesh(upperRoofGeo, roofMat);
    upperRoof.position.y = hallH + 5.1;
    upperRoof.castShadow = true;
    hall.add(upperRoof);

    // Iconic Stepped Central Entrance Gable Pediment + Clock & "CHỢ HÀN" Sign on BOTH Bạch Đằng (+X) & Trần Phú (-X) Fronts!
    [-1, 1].forEach((dirX) => {
      const fx = dirX * (hallW / 2 + 0.35);

      // Stepped modernist frontispiece tower rising to Y = 14.2
      const frontispiece = new THREE.Mesh(new THREE.BoxGeometry(1.4, 13.8, 10.5), yellowWallMat);
      frontispiece.position.set(fx, 6.9, 0);
      frontispiece.castShadow = true;
      hall.add(frontispiece);

      const crownStep = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 6.4), creamTrimMat);
      crownStep.position.set(fx, 14.4, 0);
      crownStep.castShadow = true;
      hall.add(crownStep);

      // Portico entrance canopy extending over shoppers
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.32, 11.2), greenShutterMat);
      canopy.position.set(fx + dirX * 1.6, 4.45, 0);
      canopy.castShadow = true;
      hall.add(canopy);

      // Market Clock Dial
      const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.25, 20), greenShutterMat);
      clockRim.rotation.z = Math.PI / 2;
      clockRim.position.set(fx + dirX * 0.72, 12.2, 0);
      hall.add(clockRim);

      const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.28, 20), interiorMarketGlow);
      clockFace.rotation.z = Math.PI / 2;
      clockFace.position.set(fx + dirX * 0.73, 12.2, 0);
      hall.add(clockFace);

      // Red & Gold "CHỢ HÀN - HAN MARKET" Illuminated Signboard
      const signBoard = this.createBannerMesh('CHỢ HÀN ĐÀ NẴNG', 'HAN MARKET · ĐẶC SẢN MIỀN TRUNG', '#b91c1c', 9.8, 1.55);
      signBoard.rotation.y = dirX > 0 ? Math.PI / 2 : -Math.PI / 2;
      signBoard.position.set(fx + dirX * 0.76, 5.65, 0);
      hall.add(signBoard);
    });

    this.mesh.add(hall);

    this.colliders.push({
      minX: cx - hallW / 2 - 1.2,
      maxX: cx + hallW / 2 + 1.2,
      minZ: cz - hallD / 2 - 0.6,
      maxZ: cz + hallD / 2 + 0.6,
      minY: 0,
      maxY: 20,
      name: 'ChoHanMainHall',
    });
  }

  private createBannerMesh(
    title: string,
    subtitle: string,
    bgHex: string,
    width: number,
    height: number
  ): THREE.Mesh {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 192;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 1024, 192);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, 1000, 168);

    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 60px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 512, 74);

    ctx.fillStyle = '#ffffff';
    ctx.font = '600 28px sans-serif';
    ctx.fillText(subtitle, 512, 140);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });
    this.glowMaterials.push(mat);

    return new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  }

  private buildOutdoorMarketStalls() {
    const stallConfigs = [
      { x: -91.5, z: 92, umbrella: 0xdc2626, fruit: 0xf97316 },
      { x: -91.5, z: 99, umbrella: 0x0284c7, fruit: 0xfacc15 },
      { x: -91.5, z: 111, umbrella: 0x16a34a, fruit: 0xec4899 },
      { x: -91.5, z: 118, umbrella: 0xd97706, fruit: 0x84cc16 },
      { x: -138.5, z: 93, umbrella: 0xdb2777, fruit: 0xf59e0b },
      { x: -138.5, z: 115, umbrella: 0x0284c7, fruit: 0xef4444 },
      { x: -108, z: 86.5, umbrella: 0xea580c, fruit: 0xfacc15 },
      { x: -122, z: 86.5, umbrella: 0x15803d, fruit: 0xf43f5e },
    ];

    const bambooMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.78 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.35 });
    const conicalHatMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.72 });

    stallConfigs.forEach((cfg) => {
      const stall = new THREE.Group();
      stall.position.set(cfg.x, 3.16, cfg.z);

      // Bamboo table counter
      const table = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.78, 3.2), bambooMat);
      table.position.y = 0.39;
      table.castShadow = true;
      stall.add(table);

      // Market Canvas Umbrella Canopy
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.7, 8), poleMat);
      pole.position.y = 1.35;
      stall.add(pole);

      const canopyMat = new THREE.MeshStandardMaterial({ color: cfg.umbrella, roughness: 0.55 });
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(2.15, 0.68, 8), canopyMat);
      canopy.position.y = 2.65;
      canopy.castShadow = true;
      stall.add(canopy);

      // 3 Woven Bamboo Baskets heaped with Tropical Da Nang Fruit & Specialties
      const fruitMat = new THREE.MeshStandardMaterial({ color: cfg.fruit, roughness: 0.45 });
      [-0.85, 0, 0.85].forEach((bz, idx) => {
        const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.22, 10), conicalHatMat);
        basket.position.set(0, 0.88, bz);
        stall.add(basket);

        const heap = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 8), idx === 1 ? conicalHatMat : fruitMat);
        heap.scale.set(1, 0.55, 1);
        heap.position.set(0, 1.0, bz);
        stall.add(heap);
      });

      // Stack of Iconic Vietnamese Nón Lá Conical Hats on display!
      const hatStack = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.32, 12), conicalHatMat);
      hatStack.position.set(0.65, 1.02, 1.15);
      stall.add(hatStack);

      this.mesh.add(stall);
    });
  }

  private buildTranPhuDistrict() {
    const buildings = [
      {
        z: -156,
        floors: 4,
        wallHex: 0xfef3c7,
        accentHex: 0xb45309,
        bannerBg: '#92400e',
        title: 'NHÀ HÁT TRƯNG VƯƠNG',
        sub: 'Trung tâm biểu diễn nghệ thuật Đà Nẵng',
      },
      {
        z: -62,
        floors: 5,
        wallHex: 0xf8fafc,
        accentHex: 0x0369a1,
        bannerBg: '#0c4a6e',
        title: 'KHÁCH SẠN ĐÔNG ĐÔ TRẦN PHÚ',
        sub: 'Downtown Suites & Heritage Cafe',
      },
      {
        z: 42,
        floors: 4,
        wallHex: 0xffedd5,
        accentHex: 0xdc2626,
        bannerBg: '#991b1b',
        title: 'CHÈ LIÊN & ĐẶC SẢN CHỢ HÀN',
        sub: 'Chả bò Đà Nẵng · Mực rim me · Bánh khô mè',
      },
      {
        z: 96,
        floors: 4,
        wallHex: 0xfef9c3,
        accentHex: 0x15803d,
        bannerBg: '#166534',
        title: 'NHÀ THỜ CHÍNH TÒA · PHỐ TRẦN PHÚ',
        sub: 'Kiến trúc cổ điển trung tâm Hải Châu',
      },
      {
        z: 172,
        floors: 5,
        wallHex: 0xf1f5f9,
        accentHex: 0x0284c7,
        bannerBg: '#1e3a8a',
        title: 'TRUNG TÂM HÀNH CHÍNH HẢI CHÂU',
        sub: 'Khu phố thương mại Bắc Trần Phú',
      },
    ];

    const stuccoSet = TextureGenerator.clonePBRSet(TextureGenerator.getStuccoWallPBRSet(), 4, 4);
    const roofSet = TextureGenerator.clonePBRSet(TextureGenerator.getTerracottaRoofPBRSet(), 4, 3);
    const roofMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: roofSet.map,
        normalMap: roofSet.normalMap,
        roughness: 0.72,
      }),
      1.2,
      0.7
    );
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0c4a6e,
      roughness: 0.1,
      metalness: 0.85,
      clearcoat: 0.8,
    });

    buildings.forEach((b) => {
      const group = new THREE.Group();
      const bx = -180;
      const bw = 22;
      const bd = 26;
      const bh = b.floors * 3.8;
      group.position.set(bx, 3.16, b.z);

      const wallMat = TextureGenerator.registerMaterial(
        new THREE.MeshStandardMaterial({
          map: stuccoSet.map,
          normalMap: stuccoSet.normalMap,
          color: b.wallHex,
          roughness: 0.76,
        }),
        1.1,
        0.65
      );

      const body = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), wallMat);
      body.position.y = bh / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);

      for (let f = 1; f <= b.floors; f++) {
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.5, 0.25, bd + 0.5), trimMat);
        cornice.position.y = f * 3.8;
        group.add(cornice);

        if (f < b.floors) {
          [-7, 0, 7].forEach((wz) => {
            const win = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.1, 3.2), glassMat);
            win.position.set(bw / 2 + 0.05, f * 3.8 + 1.5, wz);
            group.add(win);
          });
        }
      }

      const roofGeo = new THREE.ConeGeometry(18.5, 4.2, 4);
      roofGeo.rotateY(Math.PI / 4);
      const roof = new THREE.Mesh(roofGeo, roofMat);
      roof.position.y = bh + 2.1;
      roof.castShadow = true;
      group.add(roof);

      const sign = this.createBannerMesh(b.title, b.sub, b.bannerBg, bd - 2.5, 1.3);
      sign.rotation.y = Math.PI / 2;
      sign.position.set(bw / 2 + 0.22, 4.2, 0);
      group.add(sign);

      this.mesh.add(group);

      this.colliders.push({
        minX: bx - bw / 2 - 0.5,
        maxX: bx + bw / 2 + 0.5,
        minZ: b.z - bd / 2 - 0.5,
        maxZ: b.z + bd / 2 + 0.5,
        minY: 0,
        maxY: bh + 5,
        name: `TranPhu_${b.title}`,
      });
    });
  }

  public update(_dt: number) {}

  public getColliders(): BoxCollider[] {
    return this.colliders;
  }

  public setNightMode(isNight: boolean, intensity: number) {
    const glow = isNight ? 1.3 * Math.max(0.65, intensity) : 0.16;
    this.glowMaterials.forEach((m) => {
      m.emissiveIntensity = glow;
    });
  }

  public dispose() {}
}
