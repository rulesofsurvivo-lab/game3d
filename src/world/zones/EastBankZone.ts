/**
 * EastBankZone V2.0: Đường Trần Hưng Đạo, Đà Nẵng Riverside Café Promenade & Boutique/Highrise District
 * Recreates the exact golden-hour Đà Nẵng East Bank vista from the reference images:
 * - Wet-reflective cut-slate granite flagstone promenade with tactile paving & stainless LED bollards
 * - Zebra crosswalk at Z = 22 linking the crimson Đà Nẵng Riverside Café terrace to Cá Chép Hóa Rồng
 * - Overarching wind-swaying 3D tropical street trees, hydrangea/hibiscus planters & slatted park benches
 * - Seamless East approach road & split sidewalks for Cầu Trần Thị Lý (Z = -155)
 * - Diverse Vietnamese boutique riverside hotels, rooftop cafés, and sculpted glass highrise towers
 */
import * as THREE from 'three';
import { CityZone, ZoneBounds } from './CityZone';
import { BoxCollider } from '../CollisionSystem';
import { StreetProps } from '../props/StreetProps';
import { CafeProps } from '../props/CafeProps';
import { TextureGenerator } from '../textures/TextureGenerator';
import { EastBankLandmarks } from '../landmarks/EastBankLandmarks';

export class EastBankZone implements CityZone {
  public readonly id = 'zone_east_bank';
  public readonly name = 'Phân Vùng Bờ Đông (Đường Trần Hưng Đạo)';
  public readonly bounds: ZoneBounds = { minX: 16, maxX: 132, minZ: -192, maxZ: 204 };
  public readonly mesh: THREE.Group;

  private streetProps: StreetProps;
  private cafeProps: CafeProps;
  private eastLandmarks: EastBankLandmarks;
  private colliders: BoxCollider[] = [];
  private curtainMaterials: THREE.MeshPhysicalMaterial[] = [];
  private skySignMaterials: THREE.MeshStandardMaterial[] = [];

  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.name = 'EastBankZoneV2';
    this.streetProps = new StreetProps();
    this.cafeProps = new CafeProps();
    this.eastLandmarks = new EastBankLandmarks();
    this.mesh.add(this.streetProps.mesh);
    this.mesh.add(this.cafeProps.mesh);
    this.mesh.add(this.eastLandmarks.mesh);
  }

  public init() {
    // 1. Trần Hưng Đạo 4-lane wet-reflective PBR roadway running continuously UNDER all 3 bridges (`gầm chui`)!
    this.streetProps.createRoadway(78, -192, 204, 14.0, [22, -142, 122], [-166, -144, -112, -12, 12, 124, 146]);

    // 1b. Asphalt Underpass Aprons + Frontage Slip-Roads (`đường gom hai bên mố cầu dẫn`, X = 84.5..129.0)
    // Allows vehicles on Trần Hưng Đạo to drive through the gầm chui OR turn alongside any bridge ramp to climb onto the bridge!
    const slipAsphaltSet = TextureGenerator.clonePBRSet(TextureGenerator.getAsphaltPBRSet(), 2, 10);
    const slipRoadMat = TextureGenerator.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: slipAsphaltSet.map,
        normalMap: slipAsphaltSet.normalMap,
        roughnessMap: slipAsphaltSet.roughnessMap,
        roughness: 0.7,
        metalness: 0.06,
        clearcoat: 0.35,
        clearcoatRoughness: 0.24,
      }),
      1.05,
      1.0,
      true
    );
    const bridgeSlipConfigs = [
      { cz: 0, halfRampW: 8.8 },
      { cz: 135, halfRampW: 7.6 },
      { cz: -155, halfRampW: 7.6 },
    ];
    for (const cfg of bridgeSlipConfigs) {
      // Smooth asphalt apron under overpass + frontage slip-lanes on North & South flanks of the granite ramp
      const apron = new THREE.Mesh(
        new THREE.BoxGeometry(15.2, 0.04, (cfg.halfRampW + 5.2) * 2),
        slipRoadMat
      );
      apron.position.set(78.0, 3.005, cfg.cz);
      apron.receiveShadow = true;
      this.mesh.add(apron);

      for (const side of [-1, 1]) {
        const slipLane = new THREE.Mesh(new THREE.BoxGeometry(45.5, 0.04, 4.9), slipRoadMat);
        slipLane.position.set(106.8, 3.006, cfg.cz + side * (cfg.halfRampW + 2.55));
        slipLane.receiveShadow = true;
        this.mesh.add(slipLane);
      }

      // Merge plaza at East ramp touchdown (X = 123.5..131.5)
      const mergePad = new THREE.Mesh(
        new THREE.BoxGeometry(8.5, 0.04, (cfg.halfRampW + 5.0) * 2),
        slipRoadMat
      );
      mergePad.position.set(127.2, 3.006, cfg.cz);
      mergePad.receiveShadow = true;
      this.mesh.add(mergePad);
    }

    // 2. Large Cut-Slate Flagstone Granite Sidewalks (wettable = true for golden sunset sheen!)
    const graniteSet = TextureGenerator.clonePBRSet(TextureGenerator.getGranitePBRSet(), 3, 18);
    const walkMat = TextureGenerator.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: graniteSet.map,
        normalMap: graniteSet.normalMap,
        roughnessMap: graniteSet.roughnessMap,
        aoMap: graniteSet.aoMap,
        aoMapIntensity: 0.5,
        roughness: 0.62,
        metalness: 0.08,
        clearcoat: 0.28,
        clearcoatRoughness: 0.28,
      }),
      1.15,
      0.95,
      true
    );

    // Continuous granite urban plaza under-slab (X: 35.4..128.0, top Y = 3.004)
    const underGraniteSet = TextureGenerator.clonePBRSet(TextureGenerator.getGranitePBRSet(), 8, 44);
    const underPaveMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: underGraniteSet.map,
        normalMap: underGraniteSet.normalMap,
        roughnessMap: underGraniteSet.roughnessMap,
        roughness: 0.68,
        metalness: 0.06,
      }),
      1.05,
      0.85,
      true
    );
    const eastUrbanSubSlab = new THREE.Mesh(new THREE.BoxGeometry(92.6, 0.06, 396), underPaveMat);
    eastUrbanSubSlab.position.set(81.7, 2.974, 6);
    eastUrbanSubSlab.receiveShadow = true;
    this.mesh.add(eastUrbanSubSlab);

    const eastSidewalkBlocks = [
      { z1: -192, z2: -168.5 },
      { z1: -141.5, z2: -120 },
      { z1: -104, z2: -14.2 },
      { z1: 14.2, z2: 121.5 },
      { z1: 148.5, z2: 204 },
    ];
    for (const blk of eastSidewalkBlocks) {
      const len = blk.z2 - blk.z1;
      const midZ = (blk.z1 + blk.z2) / 2;
      const sw = new THREE.Mesh(new THREE.BoxGeometry(22, 0.16, len), walkMat);
      sw.position.set(96, 3.08, midZ);
      sw.receiveShadow = true;
      this.mesh.add(sw);
    }

    // Continuous East Waterfront Granite Promenade passing smoothly UNDERNEATH all 3 elevated bridges (Image 6 & 7!)
    const waterfrontPromenade = new THREE.Mesh(new THREE.BoxGeometry(35.2, 0.16, 396), walkMat);
    waterfrontPromenade.position.set(53.2, 3.08, 6);
    waterfrontPromenade.receiveShadow = true;
    this.mesh.add(waterfrontPromenade);

    // 3. Hero Trần Hưng Đạo Sidewalk Promenade, Crimson Café Terrace, Shade Trees & Bollards
    this.buildHeroRiversidePromenade();

    // 4. Diverse Vietnamese Boutique Hotels, Cafés & Sculpted Curtain-Wall Highrises (X = 106..108)
    this.buildEastBankArchitecture(walkMat);

    // 5. Register Carp-Dragon Fountain & East Waterfront colliders
    this.eastLandmarks.colliders.forEach((c) => this.colliders.push(c));
  }

  private buildHeroRiversidePromenade() {
    // Tactile blind-guide paving strip running along East Sidewalk
    this.streetProps.createTactilePavingStrip(87.2, 3.16, 11, 124);
    this.streetProps.createTactilePavingStrip(87.2, 3.16, -102, -12);

    // Illuminated Stainless-Steel LED Bollards lining East Sidewalk curb (X = 85.6)
    const eastCurbBollards = [
      -96, -84, -72, -60, -48, -36, -24, -14,
      13, 17.5, 26.2, 30.5, 35.5, 41, 48, 58, 70, 82, 96, 110,
    ];
    this.streetProps.createSidewalkBollardRow(85.6, 3.16, eastCurbBollards);

    // Overarching 3D Wind-Swaying Tropical Shade Trees (Framing the top-left golden sky at spawn!)
    this.streetProps.createTropicalStreetTree(91.8, 3.16, 26.2, 1.22, 'green');
    this.streetProps.createTropicalStreetTree(91.5, 3.16, 42.5, 1.08, 'bougainvillea');
    this.streetProps.createTropicalStreetTree(91.5, 3.16, 68.0, 1.05, 'lagerstroemia');
    this.streetProps.createTropicalStreetTree(91.5, 3.16, -22.0, 1.06, 'green');
    this.streetProps.createTropicalStreetTree(91.5, 3.16, -58.0, 1.04, 'bougainvillea');
    this.streetProps.createTropicalStreetTree(91.5, 3.16, -92.0, 1.02, 'green');

    // Crimson "ĐÀ NẴNG RIVERSIDE CAFÉ" Terrace Sets + Warm Table Lanterns + Chalkboard Menu
    this.cafeProps.createCafeSet(93.0, 3.16, 24.4, 0x9f1239);
    this.cafeProps.createCafeSet(93.2, 3.16, 28.8, 0x9f1239);
    this.cafeProps.createMenuBoard(91.2, 3.16, 25.4, 'RIVERSIDE CAFÉ', -Math.PI * 0.42);

    // Angled Cast-Iron & Slatted Teak Park Bench + Hydrangea & Hibiscus Planters (Foreground of ref images 1-3!)
    this.streetProps.createParkBench(90.8, 3.16, 31.2, -Math.PI * 0.38);
    this.streetProps.createFlowerPlanter(91.4, 3.16, 28.2, 2.3, 1.1, 'hydrangea');
    this.streetProps.createFlowerPlanter(88.2, 3.16, 33.8, 2.1, 1.05, 'hibiscus');
    this.streetProps.createFlowerPlanter(91.6, 3.16, 35.6, 2.2, 1.1, 'hydrangea');

    // Dark-Granite "ĐÀ NẴNG RIVERSIDE PROMENADE" Monument Sign across the street (seen in ref image 4!)
    this.streetProps.createMonumentSign(66.8, 3.16, 27.5, Math.PI * 0.45);

    // Modern Danabus Shelter with Illuminated Đà Nẵng Skyline Lightbox + Dual Waste Bins + Street Signs + Traffic Signals
    this.streetProps.createBusShelter(87.6, 3.16, 14.8, -Math.PI / 2);
    this.streetProps.createWasteBins(86.6, 3.16, 18.2, -Math.PI / 2);
    this.streetProps.createStreetNameSign(85.8, 3.16, 19.6, 'ĐƯỜNG TRẦN HƯNG ĐẠO', -Math.PI / 2);
    this.streetProps.createStreetNameSign(85.8, 3.16, -15.0, 'ĐƯỜNG TRẦN HƯNG ĐẠO', -Math.PI / 2);
    this.streetProps.createStreetNameSign(85.8, 3.16, -147.0, 'CẦU TRẦN THỊ LÝ', -Math.PI / 2);

    this.streetProps.createTrafficLight(85.8, 3.16, 18.8, Math.PI);
    this.streetProps.createTrafficLight(85.8, 3.16, -12.0, 0);
    this.streetProps.createUtilityPole(86.2, 3.16, -66.0);
    this.streetProps.createUtilityPole(86.2, 3.16, 104.0);
  }

  private buildBoutiqueRiversideBuilding(
    zPos: number,
    floors: number,
    wallHex: number,
    brandTitle: string,
    subtitle: string,
    accentHex: number
  ) {
    const group = new THREE.Group();
    group.position.set(105.5, 3.16, zPos);

    const floorH = 3.7;
    const totalH = floors * floorH;
    const depthX = 18.5;
    const widthZ = 21.0;

    const stuccoSet = TextureGenerator.clonePBRSet(TextureGenerator.getStuccoWallPBRSet(), 3, 4);
    const wallMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: stuccoSet.map,
        normalMap: stuccoSet.normalMap,
        roughnessMap: stuccoSet.roughnessMap,
        color: wallHex,
        roughness: 0.72,
      }),
      1.1,
      0.7
    );
    const stoneTrimMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.62 });
    const darkFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.3 });
    const warmInteriorMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      roughness: 0.18,
    });
    this.skySignMaterials.push(warmInteriorMat);

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0c4a6e,
      roughness: 0.1,
      metalness: 0.82,
      clearcoat: 0.85,
    });

    const body = new THREE.Mesh(new THREE.BoxGeometry(depthX, totalH, widthZ), wallMat);
    body.position.y = totalH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const frontX = -depthX / 2;

    // Ground floor warm glazed café / boutique storefront + crimson awning
    const cafeGlass = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.1, widthZ - 2.6), warmInteriorMat);
    cafeGlass.position.set(frontX - 0.05, 1.65, 0);
    group.add(cafeGlass);

    for (let mz = -(widthZ - 3) / 2; mz <= (widthZ - 3) / 2; mz += 2.6) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.2, 0.12), darkFrameMat);
      mullion.position.set(frontX - 0.12, 1.65, mz);
      group.add(mullion);
    }

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.16, widthZ - 1.4),
      new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.6 })
    );
    awning.position.set(frontX - 1.25, 3.25, 0);
    awning.rotation.z = 0.22;
    awning.castShadow = true;
    group.add(awning);

    // Illuminated Storefront Signboard facing Trần Hưng Đạo (-X)
    const signTex = this.createSignTexture(brandTitle, subtitle, '#0f172a', '#fbbf24');
    const signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    });
    this.skySignMaterials.push(signMat);

    const signPlane = new THREE.Mesh(new THREE.PlaneGeometry(widthZ - 3.0, 1.05), signMat);
    signPlane.rotation.y = -Math.PI / 2;
    signPlane.position.set(frontX - 0.18, 3.92, 0);
    group.add(signPlane);

    // Upper floor French windows, wrought-iron balconies & cascading bougainvillea boxes
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.72 });
    const bougMat = new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.48 });

    for (let f = 1; f < floors; f++) {
      const fy = f * floorH;
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(depthX + 0.5, 0.24, widthZ + 0.5), stoneTrimMat);
      cornice.position.y = fy;
      group.add(cornice);

      const balSlab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.2, widthZ - 3.4), stoneTrimMat);
      balSlab.position.set(frontX - 0.75, fy + 0.1, 0);
      balSlab.castShadow = true;
      group.add(balSlab);

      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.88, widthZ - 3.5), darkFrameMat);
      rail.position.set(frontX - 1.48, fy + 0.54, 0);
      group.add(rail);

      [-5.6, 0, 5.6].forEach((wz, wIdx) => {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.25, 2.6), glassMat);
        win.position.set(frontX - 0.06, fy + 1.38, wz);
        group.add(win);

        if ((f + wIdx) % 2 === 0) {
          const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), leafMat);
          bush.scale.set(0.8, 0.7, 1.8);
          bush.position.set(frontX - 1.45, fy + 0.95, wz);
          const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), bougMat);
          bloom.scale.set(0.8, 0.6, 1.5);
          bloom.position.set(frontX - 1.55, fy + 1.05, wz);
          group.add(bush, bloom);
        }
      });
    }

    // Rooftop parapet + pergola terrace
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(depthX + 0.6, 0.85, widthZ + 0.6), stoneTrimMat);
    parapet.position.y = totalH + 0.42;
    group.add(parapet);

    this.mesh.add(group);
    this.colliders.push({
      minX: 95.8,
      maxX: 115.5,
      minZ: zPos - 10.8,
      maxZ: zPos + 10.8,
      minY: 0,
      maxY: totalH + 4,
      name: `EastBoutique_${zPos}`,
    });
  }

  private createSignTexture(
    title: string,
    subtitle: string,
    bg: string,
    border: string
  ): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 192;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 192);
    ctx.strokeStyle = border;
    ctx.lineWidth = 7;
    ctx.strokeRect(10, 10, 1004, 172);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 512, 86);
    ctx.fillStyle = '#fde68a';
    ctx.font = '600 28px sans-serif';
    ctx.fillText(subtitle, 512, 142);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private buildEastBankArchitecture(podiumStoneMat: THREE.Material) {
    // 1. Mid-rise Vietnamese Boutique Hotels, Riverside Cafés & Convenience Stores (Diverse human-scale streetscape!)
    this.buildBoutiqueRiversideBuilding(
      26.0,
      4,
      0xf8fafc,
      'ĐÀ NẴNG RIVERSIDE CAFÉ & BISTRO',
      'Cà Phê Rang Xay · Rooftop Ngắm Cầu Rồng',
      0x9f1239
    );
    this.buildBoutiqueRiversideBuilding(
      56.0,
      5,
      0xfef3c7,
      'SÔNG HÀN BOUTIQUE HOTEL',
      'Khách Sạn Ven Sông · Đặc Sản Đà Nẵng',
      0x0369a1
    );
    this.buildBoutiqueRiversideBuilding(
      -26.0,
      4,
      0xf1f5f9,
      'SIÊU THỊ MINI 24H & TRÀ ĐÀO',
      'Cửa Hàng Tiện Lợi · Quà Lưu Niệm Miền Trung',
      0x15803d
    );

    // 2. Sculpted Modern Curtain-Wall Luxury Highrise Towers (Clear of Z = -155 Cầu Trần Thị Lý!)
    const hotelBrands = [
      'TRAN THI LY MARINA TOWER',
      'HAN RIVER GRAND HOTEL',
      'DRAGON BRIDGE SUITES',
      'SON TRA LUXURY PLAZA',
      'EAST SEA SKYLINE RESORT',
    ];

    const aluminumMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.3,
      metalness: 0.85,
    });
    const darkSteelMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.38,
      metalness: 0.78,
    });
    const lobbyGlowMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.8,
      roughness: 0.15,
    });
    this.skySignMaterials.push(lobbyGlowMat);

    const towerSlotsZ = [-130, -78, -50, 88, 168];
    for (let i = 0; i < towerSlotsZ.length; i++) {
      const zPos = towerSlotsZ[i];
      const towerHeight = 40 + (i % 3) * 13;
      const towerGroup = new THREE.Group();
      towerGroup.position.set(108, 3.16, zPos);

      const curtainSet = TextureGenerator.clonePBRSet(
        TextureGenerator.getHotelCurtainWallPBRSet(),
        2,
        Math.round(towerHeight / 10)
      );
      const glassTowerMat = TextureGenerator.registerMaterial(
        new THREE.MeshPhysicalMaterial({
          map: curtainSet.map,
          normalMap: curtainSet.normalMap,
          roughnessMap: curtainSet.roughnessMap,
          emissiveMap: curtainSet.emissiveMap,
          emissive: new THREE.Color(0xfef08a),
          emissiveIntensity: 0.38,
          roughness: 0.2,
          metalness: 0.76,
          clearcoat: 0.88,
          clearcoatRoughness: 0.08,
        }),
        1.2,
        1.3
      );
      this.curtainMaterials.push(glassTowerMat);

      const podiumH = 5.4;
      const podium = new THREE.Mesh(new THREE.BoxGeometry(22.5, podiumH, 22.5), podiumStoneMat);
      podium.position.y = podiumH / 2;
      podium.castShadow = true;
      podium.receiveShadow = true;
      towerGroup.add(podium);

      const lobbyGlass = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4.2, 13.5), lobbyGlowMat);
      lobbyGlass.position.set(-11.3, 2.2, 0);
      towerGroup.add(lobbyGlass);

      [-7.2, -2.4, 2.4, 7.2].forEach((cz) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, podiumH, 12), aluminumMat);
        col.position.set(-12.1, podiumH / 2, cz);
        col.castShadow = true;
        towerGroup.add(col);
      });

      const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.36, 14.2), darkSteelMat);
      canopy.position.set(-12.9, 4.45, 0);
      canopy.castShadow = true;
      towerGroup.add(canopy);

      // Stepped architectural lower + upper curtain-wall shaft (avoids simple uniform box!)
      const lowerShaftH = (towerHeight - podiumH) * 0.62;
      const upperShaftH = (towerHeight - podiumH) * 0.38;

      const lowerShaft = new THREE.Mesh(new THREE.BoxGeometry(20.5, lowerShaftH, 20.5), glassTowerMat);
      lowerShaft.position.y = podiumH + lowerShaftH / 2;
      lowerShaft.castShadow = true;
      lowerShaft.receiveShadow = true;
      towerGroup.add(lowerShaft);

      const skyDeckTrim = new THREE.Mesh(new THREE.BoxGeometry(21.4, 0.48, 21.4), aluminumMat);
      skyDeckTrim.position.y = podiumH + lowerShaftH;
      towerGroup.add(skyDeckTrim);

      const upperShaft = new THREE.Mesh(new THREE.BoxGeometry(17.2, upperShaftH, 17.8), glassTowerMat);
      upperShaft.position.set(0.8, podiumH + lowerShaftH + upperShaftH / 2, 0);
      upperShaft.castShadow = true;
      towerGroup.add(upperShaft);

      [-10.2, 0, 10.2].forEach((fz) => {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.5, lowerShaftH + 1.0, 0.5), aluminumMat);
        fin.position.set(-10.35, podiumH + lowerShaftH / 2, fz);
        towerGroup.add(fin);
      });

      const crown = new THREE.Mesh(new THREE.BoxGeometry(14.5, 3.2, 14.5), darkSteelMat);
      crown.position.set(0.8, towerHeight + 1.6, 0);
      crown.castShadow = true;
      towerGroup.add(crown);

      const skySign = this.createRooftopSkySign(hotelBrands[i % hotelBrands.length]);
      skySign.position.set(-7.9, towerHeight - 1.6, 0);
      towerGroup.add(skySign);

      this.mesh.add(towerGroup);

      this.colliders.push({
        minX: 95.5,
        maxX: 119.5,
        minZ: zPos - 11.6,
        maxZ: zPos + 11.6,
        minY: 0,
        maxY: towerHeight + 10,
        name: `EastTower_${zPos}`,
      });
    }
  }

  private createRooftopSkySign(brandName: string): THREE.Mesh {
    const tex = this.createSignTexture(brandName, 'ĐÀ NẴNG LUXURY SKYLINE', '#0f172a', '#38bdf8');
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.7,
      roughness: 0.25,
    });
    this.skySignMaterials.push(mat);

    const geo = new THREE.PlaneGeometry(16.5, 2.5);
    geo.rotateY(-Math.PI / 2);
    return new THREE.Mesh(geo, mat);
  }

  public update(dt: number) {
    this.eastLandmarks.update(dt);
  }

  public getColliders(): BoxCollider[] {
    return this.colliders;
  }

  public setNightMode(isNight: boolean, intensity: number) {
    this.eastLandmarks.setNightMode(isNight, intensity);
    this.streetProps.setNightMode(isNight);

    const suiteGlow = isNight ? 1.3 * Math.max(0.65, intensity) : 0.22;
    this.curtainMaterials.forEach((mat) => {
      mat.emissiveIntensity = suiteGlow;
    });

    const signGlow = isNight ? 1.55 : 0.45;
    this.skySignMaterials.forEach((mat) => {
      mat.emissiveIntensity = signGlow;
    });
  }

  public dispose() {}
}
