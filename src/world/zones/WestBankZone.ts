/**
 * WestBankZone V2.0: Vibrant Bạch Đằng Riverside Street, Vietnamese Shophouses & Iconic Đà Nẵng West Skyline
 * Features wet-reflective granite sidewalks, 4-lane asphalt roadway, Cầu Trần Thị Lý (Z=-155) West connector,
 * 3D Vietnamese shophouses, wind-swaying tropical street trees, LED bollards, AND Đà Nẵng's two famous
 * West Bank landmarks rising behind Bạch Đằng:
 *   1. Trung Tâm Hành Chính Đà Nẵng ("Tòa nhà Trái Bắp" curved glass skyscraper)
 *   2. Novotel Danang Premier Han River Tower
 */
import * as THREE from 'three';
import { CityZone, ZoneBounds } from './CityZone';
import { BoxCollider } from '../CollisionSystem';
import { StreetProps } from '../props/StreetProps';
import { CafeProps } from '../props/CafeProps';
import { TextureGenerator } from '../textures/TextureGenerator';

export class WestBankZone implements CityZone {
  public readonly id = 'zone_west_bank';
  public readonly name = 'Phân Vùng Bờ Tây (Đường Bạch Đằng)';
  public readonly bounds: ZoneBounds = { minX: -140, maxX: -40, minZ: -192, maxZ: 204 };
  public readonly mesh: THREE.Group;

  private streetProps: StreetProps;
  private cafeProps: CafeProps;
  private colliders: BoxCollider[] = [];
  private storefrontGlowMaterials: THREE.MeshStandardMaterial[] = [];

  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.name = 'WestBankZoneV2';
    this.streetProps = new StreetProps();
    this.cafeProps = new CafeProps();
    this.mesh.add(this.streetProps.mesh);
    this.mesh.add(this.cafeProps.mesh);
  }

  public init() {
    // 1. Bạch Đằng 4-lane wet-reflective PBR roadway running continuously UNDER all 3 bridges (`gầm chui`)!
    this.streetProps.createRoadway(-78, -192, 204, 14.0, [-142, 76, 122], [-166, -144, -112, -12, 12, 76, 124, 146]);

    // 1b. Asphalt Underpass Aprons + Frontage Slip-Roads (`đường gom hai bên mố cầu dẫn`, X = -129.0..-84.5)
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
      const apron = new THREE.Mesh(
        new THREE.BoxGeometry(15.2, 0.04, (cfg.halfRampW + 5.2) * 2),
        slipRoadMat
      );
      apron.position.set(-78.0, 3.005, cfg.cz);
      apron.receiveShadow = true;
      this.mesh.add(apron);

      for (const side of [-1, 1]) {
        const slipLane = new THREE.Mesh(new THREE.BoxGeometry(45.5, 0.04, 4.9), slipRoadMat);
        slipLane.position.set(-106.8, 3.006, cfg.cz + side * (cfg.halfRampW + 2.55));
        slipLane.receiveShadow = true;
        this.mesh.add(slipLane);
      }

      const mergePad = new THREE.Mesh(
        new THREE.BoxGeometry(8.5, 0.04, (cfg.halfRampW + 5.0) * 2),
        slipRoadMat
      );
      mergePad.position.set(-127.2, 3.006, cfg.cz);
      mergePad.receiveShadow = true;
      this.mesh.add(mergePad);
    }

    // 2. Wet-Reflective Cut-Slate Granite Sidewalks leaving cross-streets & frontage slip-lanes open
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

    // Continuous granite urban plaza under-slab (X: -128.0..-35.2, top Y = 3.004)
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
    const westUrbanSubSlab = new THREE.Mesh(new THREE.BoxGeometry(92.8, 0.06, 396), underPaveMat);
    westUrbanSubSlab.position.set(-81.6, 2.974, 6);
    westUrbanSubSlab.receiveShadow = true;
    this.mesh.add(westUrbanSubSlab);

    const westSidewalkBlocks = [
      { z1: -192, z2: -168.5 },
      { z1: -141.5, z2: -120 },
      { z1: -104, z2: -14.2 },
      { z1: 14.2, z2: 69 },
      { z1: 83, z2: 121.5 }, // Chợ Hàn East Frontage Sidewalk
      { z1: 148.5, z2: 204 },
    ];
    for (const blk of westSidewalkBlocks) {
      const len = blk.z2 - blk.z1;
      const midZ = (blk.z1 + blk.z2) / 2;
      const sw = new THREE.Mesh(new THREE.BoxGeometry(20, 0.16, len), walkMat);
      sw.position.set(-95.5, 3.08, midZ);
      sw.receiveShadow = true;
      this.mesh.add(sw);
    }

    // Continuous West Riverside Connector Plaza running smoothly UNDERNEATH all 3 elevated bridges!
    const westRiverPlaza = new THREE.Mesh(new THREE.BoxGeometry(36, 0.14, 396), walkMat);
    westRiverPlaza.position.set(-53, 3.05, 6);
    westRiverPlaza.receiveShadow = true;
    this.mesh.add(westRiverPlaza);

    // 2b. Bougainvillea Flower Planters, Tropical Street Trees & LED Bollards along Bạch Đằng
    this.createBougainvilleaPlanters();
    [-92, -52, -20, 22, 48, 96, 158].forEach((tz, idx) => {
      this.streetProps.createTropicalStreetTree(
        -88.2,
        3.16,
        tz,
        1.05,
        idx % 2 === 0 ? 'bougainvillea' : 'green'
      );
    });
    this.streetProps.createSidewalkBollardRow(
      -85.6,
      3.16,
      [-98, -76, -54, -30, -14, 14, 30, 50, 90, 114]
    );
    this.streetProps.createUtilityPole(-86.2, 3.16, -72);
    this.streetProps.createUtilityPole(-86.2, 3.16, 44);

    // 3. Detailed 3D Vietnamese Shophouses along Bạch Đằng street
    this.buildShophouseRow();

    // 3b. Iconic West Bank Skyline Towers rising behind Bạch Đằng (Visible from East Bank as in Ref Image 4!)
    this.buildWestSkylineLandmarks();

    // 4. Da Nang Street Name Signs
    this.streetProps.createStreetNameSign(-85.8, 3.16, 15, 'ĐƯỜNG BẠCH ĐẰNG', Math.PI / 2);
    this.streetProps.createStreetNameSign(-85.8, 3.16, -15, 'ĐƯỜNG BẠCH ĐẰNG', Math.PI / 2);
    this.streetProps.createStreetNameSign(-85.8, 3.16, -147, 'CẦU TRẦN THỊ LÝ', Math.PI / 2);

    // 5. Traffic Lights at Frontage Slip-Road Crossings (clear of overhead bridge girder!)
    this.streetProps.createTrafficLight(-85.8, 3.16, 15.5, 0);
    this.streetProps.createTrafficLight(-85.8, 3.16, -15.5, Math.PI);

    // 6. Danabus Public Transit Shelter
    this.streetProps.createBusShelter(-87, 3.16, -46, Math.PI / 2);
    this.colliders.push({
      minX: -89,
      maxX: -85,
      minZ: -49,
      maxZ: -43,
      minY: 3.0,
      maxY: 6.0,
      name: 'BusShelter',
    });

    // 7. Fire Hydrants & Waste Bins
    this.streetProps.createFireHydrant(-86.2, 3.16, 35);
    this.streetProps.createWasteBins(-86.2, 3.16, -24, Math.PI / 2);
    this.streetProps.createWasteBins(-86.2, 3.16, 55, Math.PI / 2);

    // 8. Sidewalk Cafe Terraces (Quán Cà Phê Vỉa Hè)
    this.buildSidewalkCafes();
  }

  /**
   * Builds Đà Nẵng's 2 signature West Bank highrise landmarks behind Bạch Đằng:
   * 1. Trung Tâm Hành Chính Đà Nẵng ("Tòa nhà Trái Bắp" sculpted curved-glass tower)
   * 2. Novotel Danang Premier Han River (sleek illuminated riverside hotel tower)
   */
  private buildWestSkylineLandmarks() {
    const curtainSet = TextureGenerator.clonePBRSet(
      TextureGenerator.getHotelCurtainWallPBRSet(),
      3,
      6
    );
    const glassMat = TextureGenerator.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: curtainSet.map,
        normalMap: curtainSet.normalMap,
        roughnessMap: curtainSet.roughnessMap,
        emissiveMap: curtainSet.emissiveMap,
        emissive: new THREE.Color(0xfef08a),
        emissiveIntensity: 0.42,
        color: 0xbae6fd,
        roughness: 0.16,
        metalness: 0.82,
        clearcoat: 0.92,
      }),
      1.15,
      1.35
    );
    this.storefrontGlowMaterials.push(glassMat as unknown as THREE.MeshStandardMaterial);

    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.88,
      roughness: 0.25,
    });

    // 1. Trung Tâm Hành Chính Đà Nẵng ("Tòa nhà Trái Bắp" - Curved LatheGeometry at X = -128, Z = 104)
    const adminGroup = new THREE.Group();
    adminGroup.position.set(-128, 3.0, 104);

    const cornProfile: THREE.Vector2[] = [];
    const totalAdminH = 64;
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const r = 7.5 + Math.sin(t * Math.PI * 0.88) * 5.2 - t * 2.4;
      cornProfile.push(new THREE.Vector2(Math.max(3.2, r), t * totalAdminH));
    }
    const cornGeo = new THREE.LatheGeometry(cornProfile, 24);
    const cornTower = new THREE.Mesh(cornGeo, glassMat);
    cornTower.scale.set(1.0, 1.0, 1.22);
    cornTower.castShadow = true;
    adminGroup.add(cornTower);

    // Diagrid horizontal structural rings
    for (let ry = 8; ry <= 58; ry += 8) {
      const t = ry / totalAdminH;
      const r = 7.5 + Math.sin(t * Math.PI * 0.88) * 5.2 - t * 2.4;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r + 0.12, 0.16, 8, 24), steelMat);
      ring.rotation.x = Math.PI / 2;
      ring.scale.set(1.0, 1.22, 1.0);
      ring.position.y = ry;
      adminGroup.add(ring);
    }

    const adminSign = this.createShopSignboard('ĐÀ NẴNG ♥', 'Trung Tâm Hành Chính', '#0f172a', 13.5);
    adminSign.position.set(8.6, 54.5, 0);
    adminGroup.add(adminSign);
    this.mesh.add(adminGroup);

    this.colliders.push({
      minX: -140,
      maxX: -116,
      minZ: 90,
      maxZ: 118,
      minY: 0,
      maxY: 70,
      name: 'DaNangAdminCenter',
    });

    // 2. Novotel Danang Premier Han River (X = -128, Z = 44, Height = 56m)
    const novotelGroup = new THREE.Group();
    novotelGroup.position.set(-128, 3.0, 44);

    const novotelShaft = new THREE.Mesh(new THREE.BoxGeometry(17.5, 52, 22.0), glassMat);
    novotelShaft.position.y = 26;
    novotelShaft.castShadow = true;
    novotelGroup.add(novotelShaft);

    const novotelCrown = new THREE.Mesh(new THREE.BoxGeometry(15.5, 4.2, 19.5), steelMat);
    novotelCrown.position.y = 54.1;
    novotelGroup.add(novotelCrown);

    const novotelSign = this.createShopSignboard('NOVOTEL', 'Đà Nẵng Premier Han River', '#1e3a8a', 16.0);
    novotelSign.position.set(8.9, 50.2, 0);
    novotelGroup.add(novotelSign);
    this.mesh.add(novotelGroup);

    this.colliders.push({
      minX: -138,
      maxX: -118,
      minZ: 32,
      maxZ: 56,
      minY: 0,
      maxY: 62,
      name: 'NovotelDanang',
    });
  }

  private buildShophouseRow() {
    const shophouseThemes = [
      {
        name: 'CÀ PHÊ MUỐI SÔNG HÀN',
        subtitle: 'Đặc sản rang xay · Ngắm Cầu Rồng',
        wallHex: 0xfef3c7,
        bannerColor: '#b45309',
        accentHex: 0xb45309,
        floors: 4,
      },
      {
        name: 'MÌ QUẢNG ẾCH BÀ MUA',
        subtitle: 'Ẩm thực xứ Quảng truyền thống',
        wallHex: 0xffedd5,
        bannerColor: '#dc2626',
        accentHex: 0xdc2626,
        floors: 3,
      },
      {
        name: 'BẠCH ĐẰNG BOUTIQUE HOTEL',
        subtitle: 'Riverside Suites & Rooftop Bar',
        wallHex: 0xf1f5f9,
        bannerColor: '#0369a1',
        accentHex: 0x0369a1,
        floors: 5,
      },
      {
        name: 'BÁNH MÌ ĐÀ NẴNG 1975',
        subtitle: 'Bánh mì chả bò · Nước mía nguyên chất',
        wallHex: 0xecfccb,
        bannerColor: '#15803d',
        accentHex: 0x15803d,
        floors: 4,
      },
      {
        name: 'TRÀ SỮA & KEM BƠ ĐÀ NẴNG',
        subtitle: 'Check-in bờ Tây Sông Hàn',
        wallHex: 0xfce7f3,
        bannerColor: '#be185d',
        accentHex: 0xbe185d,
        floors: 3,
      },
    ];

    const roofSet = TextureGenerator.clonePBRSet(TextureGenerator.getTerracottaRoofPBRSet(), 4, 3);
    const roofMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: roofSet.map,
        normalMap: roofSet.normalMap,
        roughnessMap: roofSet.roughnessMap,
        roughness: 0.72,
        metalness: 0.05,
      }),
      1.35,
      0.75
    );

    const stuccoBase = TextureGenerator.clonePBRSet(TextureGenerator.getStuccoWallPBRSet(), 3, 4);
    const pilasterStoneSet = TextureGenerator.clonePBRSet(TextureGenerator.getGranitePBRSet(), 1, 2);
    const pilasterMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: pilasterStoneSet.map,
        normalMap: pilasterStoneSet.normalMap,
        color: 0x64748b,
        roughness: 0.65,
      }),
      1.1,
      0.8
    );

    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.38,
      metalness: 0.84,
    });
    const shutterWoodMat = new THREE.MeshStandardMaterial({
      color: 0x451a03,
      roughness: 0.68,
    });
    const windowGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0c4a6e,
      roughness: 0.08,
      metalness: 0.85,
      clearcoat: 0.8,
    });
    const acUnitMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.5,
      metalness: 0.25,
    });

    const shopInteriorGlow = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    });
    this.storefrontGlowMaterials.push(shopInteriorGlow);

    // Shifted clear of Cầu Trần Thị Lý (Z = -155)!
    const shophouseSlotsZ = [-178, -133, -86, -61.5, -37, 26, 58, 162, 186];
    for (let i = 0; i < shophouseSlotsZ.length; i++) {
      const zPos = shophouseSlotsZ[i];

      const theme = shophouseThemes[i % shophouseThemes.length];
      const floorH = 3.5;
      const houseHeight = theme.floors * floorH;
      const houseDepth = 18;
      const houseWidth = 20;

      const houseGroup = new THREE.Group();
      houseGroup.position.set(-105.5, 3.16, zPos);

      const wallMat = TextureGenerator.registerMaterial(
        new THREE.MeshStandardMaterial({
          map: stuccoBase.map,
          normalMap: stuccoBase.normalMap,
          roughnessMap: stuccoBase.roughnessMap,
          color: theme.wallHex,
          roughness: 0.78,
        }),
        1.15,
        0.65
      );

      const bodyGeo = new THREE.BoxGeometry(houseDepth, houseHeight, houseWidth);
      bodyGeo.translate(0, houseHeight / 2, 0);
      const body = new THREE.Mesh(bodyGeo, wallMat);
      body.castShadow = true;
      body.receiveShadow = true;
      houseGroup.add(body);

      for (let f = 1; f <= theme.floors; f++) {
        const cornice = new THREE.Mesh(
          new THREE.BoxGeometry(houseDepth + 0.45, 0.24, houseWidth + 0.45),
          pilasterMat
        );
        cornice.position.set(0.1, f * floorH, 0);
        cornice.castShadow = true;
        houseGroup.add(cornice);
      }

      // Sculpted Pitched Terracotta Hip Roof (4-sided hipped prism via Extrude/Cylinder with eaves)
      const eaveSlab = new THREE.Mesh(
        new THREE.BoxGeometry(houseDepth + 1.4, 0.24, houseWidth + 1.4),
        shutterWoodMat
      );
      eaveSlab.position.set(0, houseHeight + 0.12, 0);
      eaveSlab.castShadow = true;
      houseGroup.add(eaveSlab);

      const roofHip = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 14.2, 3.6, 4), roofMat);
      roofHip.rotation.y = Math.PI / 4;
      roofHip.position.set(0, houseHeight + 2.0, 0);
      roofHip.castShadow = true;
      roofHip.receiveShadow = true;
      houseGroup.add(roofHip);

      const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.36, 7.6), pilasterMat);
      ridgeCap.position.set(0, houseHeight + 3.85, 0);
      houseGroup.add(ridgeCap);

      const frontX = houseDepth / 2;

      const step = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, houseWidth - 1.2), pilasterMat);
      step.position.set(frontX + 0.45, 0.08, 0);
      step.receiveShadow = true;
      houseGroup.add(step);

      [-houseWidth / 2 + 0.65, 0, houseWidth / 2 - 0.65].forEach((pz) => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, floorH, 0.95), pilasterMat);
        col.position.set(frontX + 0.2, floorH / 2, pz);
        col.castShadow = true;
        houseGroup.add(col);
      });

      [-4.6, 4.6].forEach((bayZ) => {
        const glassBay = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.65, 7.2), shopInteriorGlow);
        glassBay.position.set(frontX + 0.05, 1.42, bayZ);
        houseGroup.add(glassBay);

        const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.7, 0.12), ironMat);
        doorFrame.position.set(frontX + 0.12, 1.42, bayZ);
        houseGroup.add(doorFrame);
      });

      const awningMat = new THREE.MeshStandardMaterial({
        color: theme.accentHex,
        roughness: 0.55,
      });
      const awning = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, houseWidth - 1.6), awningMat);
      awning.position.set(frontX + 1.35, 3.05, 0);
      awning.rotation.z = -0.22;
      awning.castShadow = true;
      houseGroup.add(awning);

      const signBoardMesh = this.createShopSignboard(
        theme.name,
        theme.subtitle,
        theme.bannerColor,
        houseWidth - 1.8
      );
      signBoardMesh.position.set(frontX + 0.42, 3.72, 0);
      houseGroup.add(signBoardMesh);

      for (let f = 1; f < theme.floors; f++) {
        const fy = f * floorH;

        const balSlab = new THREE.Mesh(
          new THREE.BoxGeometry(1.75, 0.22, houseWidth - 3.6),
          pilasterMat
        );
        balSlab.position.set(frontX + 0.78, fy + 0.1, 0);
        balSlab.castShadow = true;
        houseGroup.add(balSlab);

        const topRail = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.07, houseWidth - 3.6),
          ironMat
        );
        topRail.position.set(frontX + 1.58, fy + 1.02, 0);
        houseGroup.add(topRail);

        for (let sz = -(houseWidth - 4.2) / 2; sz <= (houseWidth - 4.2) / 2; sz += 0.85) {
          const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.88, 6), ironMat);
          spindle.position.set(frontX + 1.58, fy + 0.56, sz);
          houseGroup.add(spindle);
        }

        [-5.2, 0, 5.2].forEach((wz) => {
          const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.15, 2.2), windowGlassMat);
          winGlass.position.set(frontX + 0.04, fy + 1.32, wz);
          houseGroup.add(winGlass);

          [-1.35, 1.35].forEach((sOff) => {
            const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.15, 0.46), shutterWoodMat);
            shutter.position.set(frontX + 0.1, fy + 1.32, wz + sOff);
            houseGroup.add(shutter);
          });
        });

        const acBox = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.62, 0.38), acUnitMat);
        acBox.position.set(frontX - 2.2, fy + 2.3, houseWidth / 2 + 0.2);
        houseGroup.add(acBox);
      }

      this.mesh.add(houseGroup);

      this.colliders.push({
        minX: -115.2,
        maxX: -95.2,
        minZ: zPos - 10.2,
        maxZ: zPos + 10.2,
        minY: 0,
        maxY: houseHeight + 5,
        name: `WestShophouse_${theme.name}`,
      });
    }
  }

  private createShopSignboard(
    title: string,
    subtitle: string,
    bgHexStr: string,
    width: number
  ): THREE.Group {
    const group = new THREE.Group();

    const cabinet = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 1.05, width),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.3 })
    );
    cabinet.castShadow = true;
    group.add(cabinet);

    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = bgHexStr;
      ctx.fillRect(0, 0, 1024, 192);

      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 8;
      ctx.strokeRect(12, 12, 1000, 168);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 54px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, 512, 78);

      ctx.fillStyle = '#fef08a';
      ctx.font = '600 28px sans-serif';
      ctx.fillText(subtitle, 512, 138);
    }

    const signTex = new THREE.CanvasTexture(canvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const signFaceMat = new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });
    this.storefrontGlowMaterials.push(signFaceMat);

    const faceGeo = new THREE.PlaneGeometry(width - 0.2, 0.96);
    faceGeo.rotateY(Math.PI / 2);
    const face = new THREE.Mesh(faceGeo, signFaceMat);
    face.position.x = 0.13;
    group.add(face);

    return group;
  }

  private buildSidewalkCafes() {
    this.cafeProps.createCafeSet(-90.2, 3.16, -35, 0xd97706);
    this.cafeProps.createCafeSet(-90.2, 3.16, -40, 0xd97706);
    this.cafeProps.createMenuBoard(-88.5, 3.16, -32.5, 'CÀ PHÊ MUỐI ĐÀ NẴNG', Math.PI / 2);

    this.cafeProps.createCafeSet(-90.2, 3.16, 60, 0x9f1239);
    this.cafeProps.createCafeSet(-90.2, 3.16, 65, 0x9f1239);
    this.cafeProps.createMenuBoard(-88.5, 3.16, 57.5, 'TRÀ SỮA & NƯỚC MÍA', Math.PI / 2);

    const cartGlow = this.cafeProps.createBanhMiCart(-89.4, 3.16, -28.5, Math.PI / 2);
    this.storefrontGlowMaterials.push(cartGlow);

    this.cafeProps.createParkedScooterRow(-86.6, 3.16, -68, 5);
    this.cafeProps.createParkedScooterRow(-86.6, 3.16, 26, 5);

    const southLanterns = this.cafeProps.createSilkLanternGarland(-88.6, 3.16, -42.5, -32.5);
    const northLanterns = this.cafeProps.createSilkLanternGarland(-88.6, 3.16, 57.5, 67.5);
    this.storefrontGlowMaterials.push(...southLanterns, ...northLanterns);
  }

  private createBougainvilleaPlanters() {
    for (let z = -180; z <= 188; z += 24) {
      if (
        Math.abs(z) < 18 ||
        Math.abs(z - 76) < 12 ||
        Math.abs(z - 135) < 16 ||
        Math.abs(z + 112) < 12 ||
        Math.abs(z + 155) < 14
      ) {
        continue;
      }
      this.streetProps.createFlowerPlanter(
        -86.5,
        3.16,
        z,
        1.25,
        2.8,
        z % 48 === 0 ? 'hydrangea' : 'hibiscus'
      );
    }
  }

  public update(_dt: number) {}

  public getColliders(): BoxCollider[] {
    return this.colliders;
  }

  public setNightMode(isNight: boolean, intensity: number) {
    this.streetProps.setNightMode(isNight);
    const glow = isNight ? 1.2 * Math.max(0.6, intensity) : 0.25;
    this.storefrontGlowMaterials.forEach((mat) => {
      mat.emissiveIntensity = glow;
    });
  }

  public dispose() {}
}
