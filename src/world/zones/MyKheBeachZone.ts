/**
 * MyKheBeachZone: Đại Lộ Võ Văn Kiệt, Phạm Văn Đồng, Công Viên Biển Đông & Bãi Biển Mỹ Khê
 * Connects the East Bank of Sông Hàn (X = +82) all the way out to the East Sea (X = +440):
 * - Grand East-West Boulevards: Đại lộ Võ Văn Kiệt (Z=0), Đường Phạm Văn Đồng (Z=135), Nguyễn Văn Thoại (Z=-112)
 * - North-South Avenues: Đường Ngô Quyền (X=162) & Coastal Đường Võ Nguyên Giáp (X=248)
 * - Công Viên Biển Đông granite oceanfront plaza, White Peace Dove & Wave Monument, coconut palm groves
 * - Sloping Golden PBR Sand Beach (exact height-matched to CollisionSystem), thatched coconut cabanas,
 *   sun loungers, surfboards, Thuyền Thúng (Vietnamese round bamboo basket boats), lifeguard tower,
 *   and animated Biển Đông turquoise clearcoat ocean waves with rolling white surf foam!
 */
import * as THREE from 'three';
import { CityZone, ZoneBounds } from './CityZone';
import { BoxCollider } from '../CollisionSystem';
import { StreetProps } from '../props/StreetProps';
import { TextureGenerator } from '../textures/TextureGenerator';

export class MyKheBeachZone implements CityZone {
  public readonly id = 'zone_my_khe_beach';
  public readonly name = 'Đại Lộ Võ Văn Kiệt & Bãi Biển Mỹ Khê';
  public readonly bounds: ZoneBounds = { minX: 82, maxX: 440, minZ: -210, maxZ: 220 };
  public readonly mesh: THREE.Group;

  private streetProps: StreetProps;
  private colliders: BoxCollider[] = [];
  private oceanTexture!: THREE.Texture;
  private oceanNormalMap!: THREE.DataTexture;
  private oceanWaveUniform = { value: 0 };
  private surfFoamRibbons: THREE.Mesh[] = [];
  private palmCrowns: THREE.Group[] = [];
  private glowMaterials: THREE.MeshStandardMaterial[] = [];
  private animTimer: number = 0;

  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.name = 'MyKheBeachZone';
    this.streetProps = new StreetProps();
    this.mesh.add(this.streetProps.mesh);
  }

  private sandHeightAt(x: number): number {
    if (x <= 274) return 3.0;
    if (x <= 328) {
      const t = THREE.MathUtils.clamp((x - 274) / (328 - 274), 0, 1);
      const smoothT = t * t * (3 - 2 * t) * 0.35 + t * 0.65;
      return 3.0 - smoothT * 1.92;
    }
    // Continue gentle seabed slope under turquoise surf
    return 1.08 - (x - 328) * 0.065;
  }

  public init() {
    // 1. GRAND COASTAL GRID: NGÔ QUYỀN, VÕ NGUYÊN GIÁP & 4 EAST-WEST BOULEVARDS TO THE SEA
    this.streetProps.createRoadway(162, -192, 204, 14.0, [], [-155, -112, 0, 135]); // Đường Ngô Quyền
    this.streetProps.createRoadway(248, -198, 208, 15.0, [], [-155, -112, 0, 135]); // Đường Võ Nguyên Giáp (Oceanfront Boulevard)

    this.streetProps.createEastWestRoadway(0, 123.5, 240.5, 17.2, [162]);    // Đại lộ Võ Văn Kiệt (Cầu Rồng -> Biển Mỹ Khê!)
    this.streetProps.createEastWestRoadway(135, 123.5, 240.5, 15.6, [162]);  // Đường Phạm Văn Đồng (Cầu Sông Hàn -> Biển!)
    this.streetProps.createEastWestRoadway(-112, 85.0, 240.5, 14.0, [162]);  // Đường Nguyễn Văn Thoại
    this.streetProps.createEastWestRoadway(-155, 123.5, 240.5, 15.2, [162]); // Đường Nguyễn Văn Thoại Nam / Cầu Trần Thị Lý -> Biển!

    // Iconic Blue Da Nang Street Name Signs along the Sea Corridor
    this.streetProps.createStreetNameSign(126, 3.16, 11, 'ĐẠI LỘ VÕ VĂN KIỆT', 0);
    this.streetProps.createStreetNameSign(234, 3.16, 11, 'ĐẠI LỘ VÕ VĂN KIỆT', 0);
    this.streetProps.createStreetNameSign(126, 3.16, 145, 'ĐƯỜNG PHẠM VĂN ĐỒNG', 0);
    this.streetProps.createStreetNameSign(238, 3.16, -16, 'ĐƯỜNG VÕ NGUYÊN GIÁP', -Math.PI / 2);
    this.streetProps.createStreetNameSign(238, 3.16, 122, 'ĐƯỜNG VÕ NGUYÊN GIÁP', -Math.PI / 2);
    this.streetProps.createStreetNameSign(153, 3.16, -15, 'ĐƯỜNG NGÔ QUYỀN', -Math.PI / 2);

    // 2. CÔNG VIÊN BIỂN ĐÔNG OCEANFRONT PROMENADE & PEACE MONUMENT (X: 256 to 274.5)
    this.buildEastSeaParkPromenade();

    // 3. COASTAL RESORT HOTELS & SEAFOOD BISTROS ALONG VÕ NGUYÊN GIÁP & VÕ VĂN KIỆT
    this.buildCoastalResortDistrict();

    // 4. SWAYING TROPICAL COCONUT PALM GROVES (Along Võ Văn Kiệt & My Khe Beachfront)
    this.buildCoconutPalmGrooves();

    // 5. SLOPING GOLDEN PBR SAND BEACH, CABANAS, THUYỀN THÚNG & LIFEGUARD TOWER
    this.buildMyKheSandyBeach();

    // 6. ANIMATED BIỂN ĐÔNG TURQUOISE CLEARCOAT OCEAN & SURF FOAM
    this.buildEastSeaOcean();
  }

  private buildEastSeaParkPromenade() {
    const graniteSet = TextureGenerator.clonePBRSet(TextureGenerator.getGranitePBRSet(), 6, 48);
    const promenadeMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: graniteSet.map,
        normalMap: graniteSet.normalMap,
        roughnessMap: graniteSet.roughnessMap,
        roughness: 0.68,
        metalness: 0.08,
      }),
      1.2,
      0.85
    );

    // Continuous oceanfront stone esplanade along X: 255.8 to 274.2 (Z: -198 to +208)
    const esplanade = new THREE.Mesh(new THREE.BoxGeometry(18.4, 0.16, 406), promenadeMat);
    esplanade.position.set(265, 3.06, 5);
    esplanade.receiveShadow = true;
    this.mesh.add(esplanade);

    // Low decorative white stone seawall steps along X = 274.2 leading smoothly onto the sand
    const marbleSet = TextureGenerator.clonePBRSet(TextureGenerator.getNonNuocMarblePBRSet(), 2, 48);
    const stepMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: marbleSet.map,
        normalMap: marbleSet.normalMap,
        roughness: 0.45,
      }),
      1.0,
      0.9
    );
    const stepUpper = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.18, 406), stepMat);
    stepUpper.position.set(274.4, 3.02, 5);
    stepUpper.receiveShadow = true;
    this.mesh.add(stepUpper);

    // Central Ceremonial Plaza & White Marble "CÔNG VIÊN BIỂN ĐÔNG" Wave-Sail Monument at (X = 266, Z = 0)
    const monument = new THREE.Group();
    monument.position.set(266.5, 3.14, 0);

    const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 0.55, 24), stepMat);
    baseRing.position.y = 0.28;
    baseRing.castShadow = true;
    baseRing.receiveShadow = true;
    monument.add(baseRing);

    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 2.2, 16), stepMat);
    pedestal.position.y = 1.6;
    pedestal.castShadow = true;
    monument.add(pedestal);

    // Soaring sculpted white marble ocean-wave / peace-wing spire
    const wingShape = new THREE.Shape();
    wingShape.moveTo(-0.8, 0);
    wingShape.quadraticCurveTo(1.6, 2.4, 0.3, 6.8);
    wingShape.quadraticCurveTo(-1.2, 4.2, -0.8, 0);
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.45,
      bevelEnabled: true,
      bevelSize: 0.08,
      bevelThickness: 0.08,
      bevelSegments: 3,
    });
    const spireMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xe0f2fe,
      emissiveIntensity: 0.25,
      roughness: 0.25,
      metalness: 0.15,
    });
    this.glowMaterials.push(spireMat);

    const wingLeft = new THREE.Mesh(wingGeo, spireMat);
    wingLeft.position.set(-0.2, 2.6, -0.6);
    wingLeft.rotation.y = 0.35;
    wingLeft.castShadow = true;
    monument.add(wingLeft);

    const wingRight = new THREE.Mesh(wingGeo, spireMat);
    wingRight.position.set(-0.2, 2.6, 0.6);
    wingRight.rotation.y = -0.35;
    wingRight.scale.set(0.82, 0.85, 1);
    wingRight.castShadow = true;
    monument.add(wingRight);

    // Monument Plaque facing Võ Văn Kiệt (-X)
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 128;
    const ctx = signCanvas.getContext('2d')!;
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BIỂN MỸ KHÊ · ĐÀ NẴNG', 256, 50);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '600 22px sans-serif';
    ctx.fillText('CÔNG VIÊN BIỂN ĐÔNG · EAST SEA PARK', 256, 92);

    const plaqueTex = new THREE.CanvasTexture(signCanvas);
    plaqueTex.colorSpace = THREE.SRGBColorSpace;
    const plaqueMat = new THREE.MeshStandardMaterial({
      map: plaqueTex,
      emissiveMap: plaqueTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.5,
      roughness: 0.3,
    });
    this.glowMaterials.push(plaqueMat);
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), plaqueMat);
    plaque.rotation.y = -Math.PI / 2;
    plaque.position.set(-2.22, 1.4, 0);
    monument.add(plaque);

    this.mesh.add(monument);

    this.colliders.push({
      minX: 263.8,
      maxX: 269.2,
      minZ: -2.8,
      maxZ: 2.8,
      minY: 3.0,
      maxY: 11.0,
      name: 'EastSeaMonument',
    });
  }

  private buildCoastalResortDistrict() {
    const graniteSet = TextureGenerator.clonePBRSet(TextureGenerator.getGranitePBRSet(), 4, 16);
    const walkMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: graniteSet.map,
        normalMap: graniteSet.normalMap,
        roughness: 0.72,
      }),
      1.1,
      0.8
    );

    // Coastal Resort Towers & Famous Da Nang Seafood Restaurants along West side of Võ Nguyên Giáp (X = 216)
    const coastalBuildings = [
      {
        x: 218,
        z: -154,
        w: 22,
        d: 26,
        h: 44,
        type: 'tower' as const,
        brand: 'MY KHE BEACHFRONT RESORT',
      },
      {
        x: 218,
        z: -56,
        w: 24,
        d: 26,
        h: 52,
        type: 'tower' as const,
        brand: 'VO NGUYEN GIAP OCEAN SUITES',
      },
      {
        x: 218,
        z: 54,
        w: 20,
        d: 28,
        h: 9.5,
        type: 'seafood' as const,
        brand: 'HẢI SẢN BÉ MẶN · BIỂN MỸ KHÊ',
      },
      {
        x: 218,
        z: 94,
        w: 22,
        d: 24,
        h: 46,
        type: 'tower' as const,
        brand: 'EAST SEA GRAND HOTEL',
      },
      {
        x: 218,
        z: 172,
        w: 22,
        d: 26,
        h: 38,
        type: 'tower' as const,
        brand: 'PHẠM VĂN ĐỒNG BAY HOTEL',
      },
      // Mid-avenue commercial blocks along Đại lộ Võ Văn Kiệt / Ngô Quyền (X = 136)
      {
        x: 136,
        z: -54,
        w: 20,
        d: 24,
        h: 11,
        type: 'seafood' as const,
        brand: 'NHÀ HÀNG HẢI SẢN ĐẠI DƯƠNG',
      },
      {
        x: 136,
        z: 56,
        w: 20,
        d: 24,
        h: 32,
        type: 'tower' as const,
        brand: 'SON TRA PLAZA TOWER',
      },
    ];

    const aluminumMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.78, roughness: 0.28 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.68 });
    const warmGlow = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.8,
      roughness: 0.2,
    });
    this.glowMaterials.push(warmGlow);

    for (const b of coastalBuildings) {
      const g = new THREE.Group();
      g.position.set(b.x, 3.06, b.z);

      // Paved block pad under building
      const pad = new THREE.Mesh(new THREE.BoxGeometry(b.w + 10, 0.14, b.d + 10), walkMat);
      pad.position.y = 0.04;
      pad.receiveShadow = true;
      g.add(pad);

      if (b.type === 'tower') {
        const curtainSet = TextureGenerator.clonePBRSet(
          TextureGenerator.getHotelCurtainWallPBRSet(),
          2,
          Math.max(3, Math.round(b.h / 10))
        );
        const glassMat = TextureGenerator.registerMaterial(
          new THREE.MeshPhysicalMaterial({
            map: curtainSet.map,
            normalMap: curtainSet.normalMap,
            roughnessMap: curtainSet.roughnessMap,
            emissiveMap: curtainSet.emissiveMap,
            emissive: new THREE.Color(0xbae6fd),
            emissiveIntensity: 0.35,
            roughness: 0.2,
            metalness: 0.78,
            clearcoat: 0.88,
          }),
          1.15,
          1.3
        );
        this.glowMaterials.push(glassMat);

        const podium = new THREE.Mesh(new THREE.BoxGeometry(b.w + 2, 5, b.d + 2), walkMat);
        podium.position.y = 2.5;
        podium.castShadow = true;
        podium.receiveShadow = true;
        g.add(podium);

        const shaftH = b.h - 5;
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(b.w, shaftH, b.d), glassMat);
        shaft.position.y = 5 + shaftH / 2;
        shaft.castShadow = true;
        shaft.receiveShadow = true;
        g.add(shaft);

        // Ocean-facing white resort balconies (+X facing My Khe Beach!)
        for (let by = 9; by < b.h - 3; by += 4.5) {
          const bal = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.24, b.d - 3), aluminumMat);
          bal.position.set(b.w / 2 + 0.65, by, 0);
          g.add(bal);
        }

        const sign = this.createSignPlate(b.brand, '#0f172a', '#38bdf8', b.d - 3, 2.2);
        sign.rotation.y = Math.PI / 2;
        sign.position.set(b.w / 2 + 0.15, b.h - 1.6, 0);
        g.add(sign);
      } else {
        // Open-air Da Nang Coastal Seafood Restaurant Pavilion
        const hall = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), walkMat);
        hall.position.y = b.h / 2;
        hall.castShadow = true;
        hall.receiveShadow = true;
        g.add(hall);

        const roofGeo = new THREE.ConeGeometry(b.d * 0.68, 3.6, 4);
        roofGeo.rotateY(Math.PI / 4);
        const roof = new THREE.Mesh(roofGeo, woodMat);
        roof.position.y = b.h + 1.8;
        roof.castShadow = true;
        g.add(roof);

        const openFront = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.8, b.d - 3), warmGlow);
        openFront.position.set(b.w / 2 + 0.08, 2.1, 0);
        g.add(openFront);

        const sign = this.createSignPlate(b.brand, '#991b1b', '#fde047', b.d - 2, 1.5);
        sign.rotation.y = Math.PI / 2;
        sign.position.set(b.w / 2 + 0.2, 5.2, 0);
        g.add(sign);
      }

      this.mesh.add(g);
      this.colliders.push({
        minX: b.x - b.w / 2 - 1,
        maxX: b.x + b.w / 2 + 1,
        minZ: b.z - b.d / 2 - 1,
        maxZ: b.z + b.d / 2 + 1,
        minY: 0,
        maxY: b.h + 6,
        name: `Coastal_${b.brand}`,
      });
    }
  }

  private createSignPlate(text: string, bg: string, stroke: string, w: number, h: number): THREE.Mesh {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 160;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 160);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 1004, 140);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 50px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 512, 82);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    });
    this.glowMaterials.push(mat);
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  }

  private buildCoconutPalmGrooves() {
    const barkSet = TextureGenerator.clonePBRSet(TextureGenerator.getPalmBarkPBRSet(), 1, 5);
    const trunkMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: barkSet.map,
        normalMap: barkSet.normalMap,
        roughness: 0.88,
      }),
      1.3,
      0.6
    );
    const frondMat = new THREE.MeshStandardMaterial({
      color: 0x15803d,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    const coconutMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.6 });

    const spawnPalm = (x: number, z: number, height: number, leanX: number, leanZ: number) => {
      const palm = new THREE.Group();
      const baseY = this.sandHeightAt(x);
      palm.position.set(x, baseY, z);

      // Curved 4-segment coconut trunk
      let curX = 0;
      let curY = 0;
      let curZ = 0;
      const segs = 4;
      const segH = height / segs;
      for (let s = 0; s < segs; s++) {
        const t = s / segs;
        const rBot = THREE.MathUtils.lerp(0.28, 0.14, t);
        const rTop = THREE.MathUtils.lerp(0.28, 0.14, (s + 1) / segs);
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH + 0.12, 8), trunkMat);
        const dx = leanX * (t + 0.2) * 0.45;
        const dz = leanZ * (t + 0.2) * 0.45;
        seg.position.set(curX + dx * 0.5, curY + segH * 0.5, curZ + dz * 0.5);
        seg.rotation.z = -Math.atan2(dx, segH);
        seg.rotation.x = Math.atan2(dz, segH);
        seg.castShadow = true;
        palm.add(seg);
        curX += dx;
        curY += segH;
        curZ += dz;
      }

      // Crown with coconuts & 7 arching tropical palm fronds
      const crown = new THREE.Group();
      crown.position.set(curX, curY, curZ);

      for (let c = 0; c < 3; c++) {
        const nut = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), coconutMat);
        const ang = (c / 3) * Math.PI * 2;
        nut.position.set(Math.cos(ang) * 0.16, -0.1, Math.sin(ang) * 0.16);
        crown.add(nut);
      }

      const frondGeo = new THREE.PlaneGeometry(0.72, 3.1, 1, 4);
      const posAttr = frondGeo.attributes.position;
      for (let k = 0; k < posAttr.count; k++) {
        const fy = posAttr.getY(k) + 1.55; // 0..3.1
        posAttr.setY(k, fy);
        posAttr.setZ(k, -fy * fy * 0.14); // Graceful downward arch!
        // Taper tip width
        const taper = Math.sin((fy / 3.1) * Math.PI);
        posAttr.setX(k, posAttr.getX(k) * (0.25 + taper * 0.85));
      }
      frondGeo.computeVertexNormals();

      for (let f = 0; f < 7; f++) {
        const frondPivot = new THREE.Group();
        frondPivot.rotation.y = (f / 7) * Math.PI * 2;
        const frond = new THREE.Mesh(frondGeo, frondMat);
        frond.rotation.x = 1.05 + (f % 2) * 0.18;
        frond.castShadow = true;
        frondPivot.add(frond);
        crown.add(frondPivot);
      }

      palm.add(crown);
      this.palmCrowns.push(crown);
      this.mesh.add(palm);
    };

    // Palms lining Đại lộ Võ Văn Kiệt (Z = ±10.8) & Đường Phạm Văn Đồng (Z = 135 ± 9.8) East of ramp touchdown
    for (let x = 134; x <= 236; x += 22) {
      if (Math.abs(x - 162) < 12) continue;
      spawnPalm(x, 10.8, 7.6, 0.15, 0.1);
      spawnPalm(x, -10.8, 7.4, 0.15, -0.1);
      spawnPalm(x, 144.8, 7.2, 0.12, 0.08);
      spawnPalm(x, 125.2, 7.5, 0.12, -0.08);
    }

    // Iconic swaying My Khe Beachfront Coconut Groves along X = 272..282
    for (let z = -182; z <= 194; z += 22) {
      if (Math.abs(z) < 14 || Math.abs(z - 135) < 12) continue;
      const seed = Math.sin(z * 0.37);
      spawnPalm(271.5 + seed * 1.5, z, 8.2 + (Math.abs(z) % 3) * 0.7, 0.85, seed * 0.35);
      if (Math.abs(z) % 44 < 22) {
        spawnPalm(278.5, z + 7, 7.4, 1.05, -seed * 0.3);
      }
    }
  }

  private buildMyKheSandyBeach() {
    // 1. Sculpted Sloping Golden PBR Sand Geometry (X: 273.5 to 356, Z: -215 to +225)
    const widthX = 82.5;
    const lengthZ = 440;
    const segsX = 42;
    const segsZ = 64;
    const sandGeo = new THREE.PlaneGeometry(widthX, lengthZ, segsX, segsZ);
    sandGeo.rotateX(-Math.PI / 2);

    const pos = sandGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const centerX = 273.5 + widthX * 0.5;
    const centerZ = 5;

    for (let i = 0; i < pos.count; i++) {
      const worldX = pos.getX(i) + centerX;
      const worldY = this.sandHeightAt(worldX);
      pos.setY(i, worldY);

      // Subtle wet darkened sand tint near surf zone (X = 315..335)
      const wetness = THREE.MathUtils.smoothstep(worldX, 310, 326);
      const r = THREE.MathUtils.lerp(1.0, 0.76, wetness);
      const g = THREE.MathUtils.lerp(0.98, 0.73, wetness);
      const b = THREE.MathUtils.lerp(0.92, 0.68, wetness);
      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
    }
    sandGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    sandGeo.computeVertexNormals();

    const sandSet = TextureGenerator.clonePBRSet(TextureGenerator.getBeachSandPBRSet(), 18, 86);
    const sandMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: sandSet.map,
        normalMap: sandSet.normalMap,
        roughnessMap: sandSet.roughnessMap,
        vertexColors: true,
        roughness: 0.82,
        metalness: 0.04,
      }),
      1.35,
      0.75
    );

    const sandMesh = new THREE.Mesh(sandGeo, sandMat);
    sandMesh.position.set(centerX, 0, centerZ);
    sandMesh.receiveShadow = true;
    this.mesh.add(sandMesh);

    // 2. Thatched Coconut-Leaf Beach Cabanas (Chòi lá dừa Mỹ Khê) & Sun Loungers
    const thatchMat = new THREE.MeshStandardMaterial({ color: 0xb4823e, roughness: 0.92 });
    const bambooPostMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
    const loungerWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const cushionBlueMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.55 });
    const cushionCoralMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });

    const cabanaZList = [-145, -105, -65, -28, 28, 68, 106, 152, 180];
    cabanaZList.forEach((cz, idx) => {
      const cx = 294 + (idx % 2) * 5.5;
      const cy = this.sandHeightAt(cx);
      const cabana = new THREE.Group();
      cabana.position.set(cx, cy, cz);

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.85, 8), bambooPostMat);
      post.position.y = 1.35;
      post.castShadow = true;
      cabana.add(post);

      // Double-layered conical palm-thatch umbrella roof
      const roofLower = new THREE.Mesh(new THREE.ConeGeometry(2.35, 0.95, 12), thatchMat);
      roofLower.position.y = 2.65;
      roofLower.castShadow = true;
      cabana.add(roofLower);

      const roofUpper = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.72, 10), thatchMat);
      roofUpper.position.y = 3.05;
      cabana.add(roofUpper);

      // Pair of Resort Sun Loungers facing the turquoise East Sea (+X)
      [-1.05, 1.05].forEach((lz) => {
        const lounger = new THREE.Group();
        lounger.position.set(0.3, 0.22, lz);
        lounger.rotation.z = -0.05; // Follow gentle sand slope

        const bed = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.12, 0.68), loungerWhiteMat);
        bed.castShadow = true;
        lounger.add(bed);

        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(1.75, 0.08, 0.6),
          idx % 2 === 0 ? cushionBlueMat : cushionCoralMat
        );
        pad.position.y = 0.09;
        lounger.add(pad);

        const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.1, 0.66), loungerWhiteMat);
        backrest.position.set(-0.68, 0.24, 0);
        backrest.rotation.z = -0.52;
        lounger.add(backrest);

        cabana.add(lounger);
      });

      this.mesh.add(cabana);
    });

    // 3. Traditional Vietnamese Round Bamboo Basket Boats (Thuyền Thúng Đà Nẵng!) & Surfboards
    const basketTarMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.85 });
    const basketRimMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72 });
    const basketPositions = [
      { x: 308, z: -44 },
      { x: 310, z: -40.5 },
      { x: 307, z: 86 },
      { x: 309.5, z: 90 },
    ];
    basketPositions.forEach((bp) => {
      const boat = new THREE.Group();
      boat.position.set(bp.x, this.sandHeightAt(bp.x) + 0.36, bp.z);
      boat.rotation.z = -0.06;

      const bowlGeo = new THREE.SphereGeometry(1.18, 16, 10, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48);
      const bowl = new THREE.Mesh(bowlGeo, basketTarMat);
      bowl.scale.set(1, 0.58, 1);
      bowl.castShadow = true;
      boat.add(bowl);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.075, 8, 20), basketRimMat);
      rim.rotation.x = Math.PI / 2;
      boat.add(rim);

      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.06, 0.26), basketRimMat);
      bench.position.y = -0.04;
      boat.add(bench);

      this.mesh.add(boat);
    });

    // Standing Surfboards near Z = +14 (My Khe Surfing Club!)
    const boardColors = [0xef4444, 0x38bdf8, 0xfacc15, 0x10b981];
    boardColors.forEach((hex, idx) => {
      const bx = 286;
      const bz = 14 + idx * 1.4;
      const boardGeo = new THREE.CapsuleGeometry(0.24, 1.75, 6, 12);
      boardGeo.scale(0.22, 1.0, 1.0);
      const board = new THREE.Mesh(
        boardGeo,
        new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.15, clearcoat: 0.9 })
      );
      board.position.set(bx, this.sandHeightAt(bx) + 1.05, bz);
      board.rotation.z = 0.14;
      board.castShadow = true;
      this.mesh.add(board);
    });

    // 4. Iconic My Khe Wooden Lifeguard Watchtower (Chòi Cứu Hộ Bãi Biển) at (X = 288, Z = -14)
    const tower = new THREE.Group();
    const tx = 288;
    const tz = -14;
    tower.position.set(tx, this.sandHeightAt(tx), tz);
    const whiteWood = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
    const redRoof = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });

    [
      [-1.1, -1.1],
      [1.1, -1.1],
      [-1.1, 1.1],
      [1.1, 1.1],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.2, 0.16), whiteWood);
      leg.position.set(lx, 1.5, lz);
      leg.castShadow = true;
      tower.add(leg);
    });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.18, 2.9), whiteWood);
    deck.position.y = 3.1;
    deck.castShadow = true;
    tower.add(deck);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.1, 2.1), whiteWood);
    cabin.position.y = 4.2;
    cabin.castShadow = true;
    tower.add(cabin);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.1, 4), redRoof);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 5.75;
    roof.castShadow = true;
    tower.add(roof);

    this.mesh.add(tower);
    this.colliders.push({
      minX: tx - 1.5,
      maxX: tx + 1.5,
      minZ: tz - 1.5,
      maxZ: tz + 1.5,
      minY: 0,
      maxY: 7,
      name: 'LifeguardWatchtower',
    });
  }

  private buildEastSeaOcean() {
    // Expansive Biển Đông Turquoise Ocean Plane (X: 318 to 560, Z: -250 to +260)
    const oceanWidth = 242;
    const oceanLen = 510;
    const oceanGeo = new THREE.PlaneGeometry(oceanWidth, oceanLen, 72, 96);
    oceanGeo.rotateX(-Math.PI / 2);

    // Vertex color gradient: luminous shallow cyan surf at X=318 -> rich tropical turquoise -> deep East Sea azure!
    const pos = oceanGeo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const shallowCol = new THREE.Color(0x38bdf8);
    const midCol = new THREE.Color(0x0284c7);
    const deepCol = new THREE.Color(0x0369a1);
    const tmpCol = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const localX = pos.getX(i) + oceanWidth * 0.5; // 0..242
      if (localX < 36) {
        tmpCol.lerpColors(shallowCol, midCol, localX / 36);
      } else {
        tmpCol.lerpColors(midCol, deepCol, Math.min(1, (localX - 36) / 140));
      }
      cols[i * 3] = tmpCol.r;
      cols[i * 3 + 1] = tmpCol.g;
      cols[i * 3 + 2] = tmpCol.b;
    }
    oceanGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));

    this.oceanTexture = TextureGenerator.getWaterRippleTexture().clone();
    this.oceanTexture.wrapS = THREE.RepeatWrapping;
    this.oceanTexture.wrapT = THREE.RepeatWrapping;
    this.oceanTexture.repeat.set(16, 36);
    this.oceanTexture.colorSpace = THREE.SRGBColorSpace;
    this.oceanTexture.needsUpdate = true;

    this.oceanNormalMap = TextureGenerator.getWaterWaveNormalMap().clone();
    this.oceanNormalMap.wrapS = THREE.RepeatWrapping;
    this.oceanNormalMap.wrapT = THREE.RepeatWrapping;
    this.oceanNormalMap.repeat.set(24, 52);
    this.oceanNormalMap.needsUpdate = true;

    const oceanMat = TextureGenerator.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: this.oceanTexture,
        normalMap: this.oceanNormalMap,
        vertexColors: true,
        roughness: 0.11,
        metalness: 0.55,
        clearcoat: 0.96,
        clearcoatRoughness: 0.06,
        transparent: true,
        opacity: 0.91,
      }),
      1.25,
      1.45
    );

    const waveUni = this.oceanWaveUniform;
    oceanMat.onBeforeCompile = (shader) => {
      shader.uniforms.uSeaTime = waveUni;
      shader.vertexShader = `uniform float uSeaTime;\n` + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float swell = sin(transformed.x * 0.16 + uSeaTime * 2.1) * 0.14
                    + cos(transformed.z * 0.09 + uSeaTime * 1.3) * 0.07;
        transformed.y += swell;
        `
      );
    };

    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.position.set(318 + oceanWidth * 0.5, 1.14, 5);
    oceanMesh.receiveShadow = true;
    this.mesh.add(oceanMesh);

    // 3 Rolling White Surf Foam Ribbons washing rhythmically onto the golden shoreline!
    const foamCanvas = document.createElement('canvas');
    foamCanvas.width = 128;
    foamCanvas.height = 256;
    const fCtx = foamCanvas.getContext('2d')!;
    const fGrad = fCtx.createLinearGradient(0, 0, 128, 0);
    fGrad.addColorStop(0, 'rgba(255,255,255,0)');
    fGrad.addColorStop(0.28, 'rgba(240,249,255,0.88)');
    fGrad.addColorStop(0.55, 'rgba(255,255,255,0.65)');
    fGrad.addColorStop(1, 'rgba(255,255,255,0)');
    fCtx.fillStyle = fGrad;
    fCtx.fillRect(0, 0, 128, 256);

    const foamTex = new THREE.CanvasTexture(foamCanvas);
    foamTex.colorSpace = THREE.SRGBColorSpace;
    foamTex.wrapS = THREE.ClampToEdgeWrapping;
    foamTex.wrapT = THREE.RepeatWrapping;

    for (let r = 0; r < 3; r++) {
      const foamMat = new THREE.MeshBasicMaterial({
        map: foamTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      });
      const foamGeo = new THREE.PlaneGeometry(3.4, 430);
      foamGeo.rotateX(-Math.PI / 2);
      const ribbon = new THREE.Mesh(foamGeo, foamMat);
      ribbon.position.set(322 + r * 4.5, 1.22, 5);
      this.surfFoamRibbons.push(ribbon);
      this.mesh.add(ribbon);
    }
  }

  public update(dt: number) {
    this.animTimer += dt;
    this.oceanWaveUniform.value = this.animTimer;

    // Roll ocean waves westward (-X) toward My Khe Beach!
    this.oceanTexture.offset.x += dt * 0.045;
    this.oceanNormalMap.offset.x += dt * 0.068;
    this.oceanNormalMap.offset.y += dt * 0.015;

    // Animate rhythmic white surf foam washing up onto wet sand & receding
    for (let i = 0; i < this.surfFoamRibbons.length; i++) {
      const ribbon = this.surfFoamRibbons[i];
      const cycle = (this.animTimer * 0.28 + i / 3) % 1; // 0..1 wave run-up cycle
      const runUpX = THREE.MathUtils.lerp(331, 317.8, Math.sin(cycle * Math.PI * 0.85));
      ribbon.position.x = runUpX;
      ribbon.position.y = Math.max(1.16, this.sandHeightAt(runUpX) + 0.06);
      (ribbon.material as THREE.MeshBasicMaterial).opacity = Math.sin(cycle * Math.PI) * 0.78;
    }

    // Gentle coastal sea breeze swaying coconut palm crowns
    for (let i = 0; i < this.palmCrowns.length; i++) {
      const crown = this.palmCrowns[i];
      crown.rotation.z = Math.sin(this.animTimer * 1.4 + i * 0.8) * 0.045;
      crown.rotation.x = Math.cos(this.animTimer * 1.1 + i * 0.6) * 0.035;
    }
  }

  public getColliders(): BoxCollider[] {
    return this.colliders;
  }

  public setNightMode(isNight: boolean, intensity: number) {
    const glow = isNight ? 1.35 * Math.max(0.65, intensity) : 0.15;
    this.glowMaterials.forEach((m) => {
      m.emissiveIntensity = glow;
    });
  }

  public dispose() {}
}
