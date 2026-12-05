/**
 * DragonBridge (Cầu Rồng Đà Nẵng) - V3.0 100% Real-World Architectural Specification
 * Built directly from the 7 real-world Đà Nẵng reference photographs:
 * 1. Grade-separated 6-lane span (X = -124m..+124m, crownY = 9.8m) soaring over Đường Bạch Đằng &
 *    Đường Trần Hưng Đạo with >= 3.65m headroom underpasses (`gầm chui` — Image 7 red circle).
 * 2. Wide terracotta-red interlocking brick center median (`dải phân cách lát gạch đỏ cam` — Image 1 & 7)
 *    transitioning into a planted green shrub median on the inland approach ramps (`|X| > 88m` — Image 7),
 *    plus angled white concrete arch thrust blocks & stepped white Dragon Neck Plinth with inspection stairs.
 * 3. Terracotta-red brick outer sidewalks with semicircular cantilevered viewing bays (`ban công bán nguyệt`),
 *    wavy emerald-green CNC steel railing posts + brushed chrome rails (Image 1 & 3), curved double-scroll
 *    streetlamps, and 4 Walkable Helical Spiral Pedestrian Staircases with blue-tiled cylindrical cores
 *    at X = ±58.0m (`thang xoắn đi bộ trụ tròn xanh dương` — Image 7 red square).
 * 4. True 5-Parallel-Tube Golden Steel Arch Bundle (`Chùm 5 ống thép vàng song song`) above the deck +
 *    white diagonal stay cables + Sweeping Inverted Under-Deck Golden Dragon Belly Loops (`bụng rồng luồn dưới
 *    gầm cầu ôm trụ bê tông` — Images 2 & 6).
 * 5. Authentic Multi-Layer CNC Flat-Cut Golden Steel-Plate Dragon Head (`Đầu Rồng thép tấm cắt CNC nhiều lớp` —
 *    Images 1, 3, 6, 7): 5 parallel golden neck pipes with flange collars & LED floodlights, 4 upturned
 *    rounded cloud-scroll nose lobes (`4 cuộn mũi tròn`), circular jaw perforations (`hàng lỗ tròn dọc hàm`),
 *    glowing circular eye orb, flame-cut cheek/beard plates, articulated lower jaw, fire/water cannon,
 *    CNC steel-plate Lotus Tail, and dynamic night multi-color RGB LED transitions (Gold/Sapphire/Emerald/Crimson).
 */
import * as THREE from 'three';
import { TextureGenerator } from '../textures/TextureGenerator';
import {
  ALL_SPIRAL_STAIRS,
  BRIDGE_SPAN_HALF_X,
  DRAGON_BRIDGE_CROWN_Y,
  DRAGON_BRIDGE_HALF_W,
  OVERPASS_PORTAL_X,
  SPIRAL_STAIR_X,
  buildBridgeDeckRibbon,
  buildHelicalSpiralStaircaseMesh,
  buildOverpassPortalAndRampGroup,
  buildProfileExtrusionAlongBridge,
  computeBridgeDeckY,
  computeBridgeSlopeDyDx,
} from './BridgeInfrastructure';

export type DragonShowMode = 'none' | 'fire' | 'water';

interface BreathPlume {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  phase: number;
  spreadY: number;
  spreadZ: number;
}

const _ledPalette = [
  new THREE.Color(0xf59e0b), // Imperial Amber-Gold
  new THREE.Color(0x0284c7), // Sapphire Cyan-Blue (Image 3!)
  new THREE.Color(0x10b981), // Emerald Jade
  new THREE.Color(0xea580c), // Fiery Crimson-Orange (Image 4!)
];
const _tmpLedColor = new THREE.Color();

export class DragonBridge {
  public mesh: THREE.Group;
  public ledLights: THREE.Mesh[] = [];
  private lampBulbs: THREE.MeshStandardMaterial;
  private underpassBulbs!: THREE.MeshStandardMaterial;
  private pierGlowMat: THREE.MeshStandardMaterial;
  private eyeGlowMat: THREE.MeshStandardMaterial;
  private dragonMat: THREE.MeshPhysicalMaterial;
  private dragonHeadMat: THREE.MeshPhysicalMaterial;
  private dragonPlateEdgeMat: THREE.MeshPhysicalMaterial;
  private lowerJaw!: THREE.Group;
  private showLight!: THREE.PointLight;
  private plumes: BreathPlume[] = [];
  private activeShow: DragonShowMode = 'none';
  private showTimer: number = 0;
  private autoShowCooldown: number = 8.0;
  private isNightActive: boolean = false;
  private nightIntensity: number = 1.0;
  private animTimer: number = 0;

  private static readonly CROWN_Y = DRAGON_BRIDGE_CROWN_Y;
  private static readonly HALF_W = DRAGON_BRIDGE_HALF_W; // 8.8m -> 17.6m total width

  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.name = 'DragonBridge';

    // 1. CALIBRATED GOLDEN STRUCTURAL STEEL PBR MATERIALS (Crisp industrial gold paint + clearcoat)
    this.dragonMat = TextureGenerator.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.14,
        roughness: 0.24,
        metalness: 0.46,
        clearcoat: 0.85,
        clearcoatRoughness: 0.16,
      }),
      1.0,
      1.25
    );

    this.dragonHeadMat = TextureGenerator.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.16,
        roughness: 0.22,
        metalness: 0.48,
        clearcoat: 0.9,
        clearcoatRoughness: 0.14,
      }),
      1.0,
      1.3
    );

    this.dragonPlateEdgeMat = new THREE.MeshPhysicalMaterial({
      color: 0xd97706,
      emissive: 0xb45309,
      emissiveIntensity: 0.16,
      roughness: 0.28,
      metalness: 0.55,
      clearcoat: 0.75,
    });

    this.eyeGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef08a,
      emissiveIntensity: 1.9,
      roughness: 0.12,
    });

    this.pierGlowMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x2563eb,
      emissiveIntensity: 0.35,
      roughness: 0.25,
    });

    this.lampBulbs = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfde047,
      emissiveIntensity: 0.22,
      roughness: 0.2,
    });

    this.buildBoxGirderAndRiverPiers();
    this.buildSixLaneRoadwayMediansAndSidewalks();
    this.buildViewingBaysRailingsAndLamps();
    this.buildWalkableSpiralStaircases();
    this.buildFiveTubeDragonArchesAndUnderBelly();
    this.buildCNCSteelPlateDragonHead();
    this.buildCNCLotusTail();
    this.buildFireAndWaterShowSystem();
  }

  // ============================================================================
  // 1. CONTINUOUS TRAPEZOIDAL BOX GIRDER, ELLIPTICAL RIVER PIERS & OVERPASS RAMPS
  // ============================================================================
  private buildBoxGirderAndRiverPiers() {
    const concreteSet = TextureGenerator.clonePBRSet(TextureGenerator.getConcreteWallPBRSet(), 6, 2);
    const girderMat = new THREE.MeshStandardMaterial({
      map: concreteSet.map,
      normalMap: concreteSet.normalMap,
      roughnessMap: concreteSet.roughnessMap,
      color: 0xdbeafe,
      roughness: 0.72,
      metalness: 0.12,
    });

    const darkSteelSoffitMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.48,
      metalness: 0.62,
    });

    const hw = DragonBridge.HALF_W;
    // Trapezoidal box girder from X = -86.4m to +86.4m (clears Bạch Đằng & Trần Hưng Đạo avenues!)
    const girderProfile: Array<[number, number]> = [
      [-0.02, -hw],
      [-0.34, -hw + 0.22],
      [-1.02, -hw + 1.85],
      [-1.02, hw - 1.85],
      [-0.34, hw - 0.22],
      [-0.02, hw],
    ];
    const girderGeo = buildProfileExtrusionAlongBridge(
      -OVERPASS_PORTAL_X - 0.4,
      OVERPASS_PORTAL_X + 0.4,
      68,
      DragonBridge.CROWN_Y,
      girderProfile
    );
    const girderMesh = new THREE.Mesh(girderGeo, girderMat);
    girderMesh.castShadow = true;
    girderMesh.receiveShadow = true;
    this.mesh.add(girderMesh);

    // Steel longitudinal I-beam ribs along underside of cantilevered sidewalk deck (visible in Image 3!)
    for (const zRib of [-hw + 1.05, hw - 1.05]) {
      const ribProfile: Array<[number, number]> = [
        [-0.32, zRib - 0.14],
        [-0.68, zRib - 0.1],
        [-0.68, zRib + 0.1],
        [-0.32, zRib + 0.14],
      ];
      const ribMesh = new THREE.Mesh(
        buildProfileExtrusionAlongBridge(
          -OVERPASS_PORTAL_X,
          OVERPASS_PORTAL_X,
          56,
          DragonBridge.CROWN_Y,
          ribProfile
        ),
        darkSteelSoffitMat
      );
      this.mesh.add(ribMesh);
    }

    // Massive Elliptical Concrete River Piers (Images 2, 3, 4, 6) where the golden dragon belly anchors!
    // River channel is X = -35.2..+35.2 -> river piers at X = -26.0m and X = +13.0m, plus East waterfront pier near seawall!
    const riverPierXs = [-26.0, 13.0];
    for (const px of riverPierXs) {
      const deckY = computeBridgeDeckY(px, DragonBridge.CROWN_Y);
      const pierTopY = deckY - 0.96;
      const pierBotY = 0.2;
      const pierH = pierTopY - pierBotY;

      const pierGroup = new THREE.Group();
      pierGroup.position.set(px, 0, 0);

      // Elongated elliptical concrete pier shaft
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(2.65, 2.95, pierH, 24),
        girderMat
      );
      shaft.scale.set(1.0, 1.0, 2.35);
      shaft.position.y = pierBotY + pierH * 0.5;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      pierGroup.add(shaft);

      // Cutwater granite collar near waterline (Y = 1.45m)
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(3.08, 3.22, 0.95, 24),
        darkSteelSoffitMat
      );
      collar.scale.set(1.02, 1.0, 2.42);
      collar.position.y = 1.65;
      pierGroup.add(collar);

      // Night blue/violet river pier floodlight ring (exact match to Image 3 & Image 4!)
      const glowBand = new THREE.Mesh(
        new THREE.CylinderGeometry(2.74, 2.78, 0.28, 24),
        this.pierGlowMat
      );
      glowBand.scale.set(1.01, 1.0, 2.38);
      glowBand.position.y = pierTopY - 0.55;
      this.ledLights.push(glowBand);
      pierGroup.add(glowBand);

      this.mesh.add(pierGroup);
    }

    // Overpass Concrete Portal Piers (flanking Bạch Đằng & Trần Hưng Đạo) + Inclined Granite Ramps (|X| = 86..124)
    const { group: portalAndRampGroup, underpassBulbs } = buildOverpassPortalAndRampGroup({
      centerZ: 0,
      halfWidth: hw,
      crownY: DragonBridge.CROWN_Y,
      includePlantedRampMedian: true,
      medianHalfWidth: 1.28,
    });
    this.underpassBulbs = underpassBulbs;
    this.mesh.add(portalAndRampGroup);
  }

  // ============================================================================
  // 2. 6-LANE ASPHALT ROADWAY + TERRACOTTA-RED BRICK MEDIAN & SIDEWALKS (IMAGES 1 & 7)
  // ============================================================================
  private buildSixLaneRoadwayMediansAndSidewalks() {
    const asphaltSet = TextureGenerator.clonePBRSet(TextureGenerator.getAsphaltPBRSet(), 2, 36);
    const asphaltMat = TextureGenerator.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: asphaltSet.map,
        normalMap: asphaltSet.normalMap,
        roughnessMap: asphaltSet.roughnessMap,
        aoMap: asphaltSet.aoMap,
        roughness: 0.68,
        metalness: 0.06,
        clearcoat: 0.36,
        clearcoatRoughness: 0.22,
      }),
      1.05,
      1.05,
      true
    );

    const terracottaSidewalkPBR = TextureGenerator.getTerracottaBrickPBRSet(2, 54);
    const terracottaMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: terracottaSidewalkPBR.map,
        normalMap: terracottaSidewalkPBR.normalMap,
        roughnessMap: terracottaSidewalkPBR.roughnessMap,
        aoMap: terracottaSidewalkPBR.aoMap,
        roughness: 0.72,
        metalness: 0.04,
      }),
      1.1,
      0.95,
      true
    );

    const whiteCurbMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.54,
      metalness: 0.08,
    });

    const whiteStripeMat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    const span = BRIDGE_SPAN_HALF_X; // 124.0m
    const crownY = DragonBridge.CROWN_Y;
    const hw = DragonBridge.HALF_W; // 8.8m

    // 2 Separate 3-Lane Carriageways: Southbound/Westbound (-6.60 .. -1.30) & Eastbound (+1.30 .. +6.60)
    for (const dirSign of [-1, 1]) {
      const zInner = dirSign * 1.3;
      const zOuter = dirSign * 6.6;
      const zMin = Math.min(zInner, zOuter);
      const zMax = Math.max(zInner, zOuter);

      const carriageMesh = new THREE.Mesh(
        buildBridgeDeckRibbon(-span, span, 96, zMin, zMax, crownY, 0.02, 34, 1.5),
        asphaltMat
      );
      carriageMesh.receiveShadow = true;
      this.mesh.add(carriageMesh);

      // Continuous solid white edge lines at zInner+0.12 and zOuter-0.12 (exact match to Image 1 & 7!)
      for (const edgeZ of [
        dirSign * 1.44,
        dirSign * 6.46,
      ]) {
        const line = new THREE.Mesh(
          buildBridgeDeckRibbon(-span + 1, span - 1, 96, edgeZ - 0.06, edgeZ + 0.06, crownY, 0.036),
          whiteStripeMat
        );
        this.mesh.add(line);
      }

      // 2 Dashed White Lane Dividers splitting each 5.3m carriageway into 3 crisp lanes! (Image 1 & 7!)
      for (const laneZ of [dirSign * 3.06, dirSign * 4.82]) {
        for (let dx = -span + 4; dx <= span - 6; dx += 5.2) {
          const dash = new THREE.Mesh(
            buildBridgeDeckRibbon(dx, dx + 2.4, 2, laneZ - 0.055, laneZ + 0.055, crownY, 0.038),
            whiteStripeMat
          );
          this.mesh.add(dash);
        }
      }
    }

    // Wide Terracotta-Red Brick Center Median over -88.4m .. +88.4m (transitions to green hedge at |X| > 88.4m!)
    const medianBrick = new THREE.Mesh(
      buildBridgeDeckRibbon(-88.4, 88.4, 72, -1.16, 1.16, crownY, 0.16, 38, 1.4),
      terracottaMat
    );
    medianBrick.receiveShadow = true;
    this.mesh.add(medianBrick);

    // White beveled concrete curbs bordering the terracotta center median
    for (const curbZ of [-1.24, 1.24]) {
      const medCurb = new THREE.Mesh(
        buildBridgeDeckRibbon(-88.4, 88.4, 72, curbZ - 0.09, curbZ + 0.09, crownY, 0.175),
        whiteCurbMat
      );
      this.mesh.add(medCurb);
    }
    // Median curb wall step
    const medStepProfile: Array<[number, number]> = [
      [0.01, -1.32],
      [0.175, -1.26],
      [0.175, 1.26],
      [0.01, 1.32],
    ];
    this.mesh.add(
      new THREE.Mesh(
        buildProfileExtrusionAlongBridge(-88.4, 88.4, 72, crownY, medStepProfile),
        whiteCurbMat
      )
    );

    // Terracotta-Red Interlocking Brick Outer Sidewalks (Z = ±6.60 .. ±8.80, full span -122..+122)
    for (const flankSign of [-1, 1]) {
      const swMin = flankSign > 0 ? 6.68 : -hw;
      const swMax = flankSign > 0 ? hw : -6.68;

      const swBrick = new THREE.Mesh(
        buildBridgeDeckRibbon(-span + 1.5, span - 1.5, 96, swMin, swMax, crownY, 0.15, 52, 1.6),
        terracottaMat
      );
      swBrick.receiveShadow = true;
      this.mesh.add(swBrick);

      // White concrete inner sidewalk curb step
      const cz = flankSign * 6.64;
      const curbTop = new THREE.Mesh(
        buildBridgeDeckRibbon(-span + 1.5, span - 1.5, 96, cz - 0.1, cz + 0.1, crownY, 0.165),
        whiteCurbMat
      );
      this.mesh.add(curbTop);
    }
  }

  // ============================================================================
  // 3. SEMICIRCULAR VIEWING BAYS, WAVY EMERALD-GREEN & CHROME RAILINGS & DOUBLE-SCROLL LAMPS
  // ============================================================================
  private buildViewingBaysRailingsAndLamps() {
    const hw = DragonBridge.HALF_W;
    const crownY = DragonBridge.CROWN_Y;

    const terracottaPBR = TextureGenerator.getTerracottaBrickPBRSet(2, 2);
    const bayBrickMat = new THREE.MeshStandardMaterial({
      map: terracottaPBR.map,
      normalMap: terracottaPBR.normalMap,
      roughness: 0.72,
      metalness: 0.04,
    });

    const whiteConcreteMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.56,
      metalness: 0.08,
    });

    // Wavy Emerald-Green Railing Stanchions + Brushed Stainless Chrome Rails (Exact match to Image 1 & Image 3!)
    const emeraldPostMat = new THREE.MeshPhysicalMaterial({
      color: 0x16a34a,
      roughness: 0.32,
      metalness: 0.45,
      clearcoat: 0.65,
    });

    const chromeRailMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.18,
      metalness: 0.88,
    });

    const lampPoleMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.34,
      metalness: 0.78,
    });

    const goldScrollMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.3,
      metalness: 0.68,
    });

    // Reusable S-wave CNC railing stanchion geometry (Image 3 close-up!)
    const postShape = new THREE.Shape();
    postShape.moveTo(-0.04, 0);
    postShape.bezierCurveTo(-0.14, 0.32, 0.12, 0.68, -0.02, 1.06);
    postShape.lineTo(0.05, 1.06);
    postShape.bezierCurveTo(0.19, 0.68, -0.06, 0.32, 0.05, 0);
    postShape.closePath();
    const wavyPostGeo = new THREE.ExtrudeGeometry(postShape, {
      depth: 0.036,
      bevelEnabled: false,
      curveSegments: 8,
    });
    wavyPostGeo.center();

    // Semicircular cantilevered viewing bays along the river span (Images 1, 3, 7)
    const bayCenterXs = [-30.0, -9.5, 11.5, 32.0];
    const bayHalfLenX = 3.2;
    const bayBulgeZ = 1.18;

    const getOuterRailZ = (x: number, flankSign: 1 | -1): number => {
      let bulge = 0;
      for (const bx of bayCenterXs) {
        const dx = Math.abs(x - bx);
        if (dx < bayHalfLenX) {
          bulge = Math.max(bulge, Math.cos((dx / bayHalfLenX) * (Math.PI * 0.5)) * bayBulgeZ);
        }
      }
      return flankSign * (hw - 0.12 + bulge);
    };

    // Build semicircular viewing bay slabs on North & South flanks
    for (const bx of bayCenterXs) {
      const by = computeBridgeDeckY(bx, crownY);
      for (const flankSign of [-1, 1] as const) {
        const bayGroup = new THREE.Group();
        bayGroup.position.set(bx, by, flankSign * (hw - 0.15));

        const semiSlab = new THREE.Mesh(
          new THREE.CylinderGeometry(
            bayHalfLenX,
            bayHalfLenX * 0.92,
            0.28,
            18,
            1,
            false,
            flankSign > 0 ? -Math.PI * 0.5 : Math.PI * 0.5,
            Math.PI
          ),
          whiteConcreteMat
        );
        semiSlab.scale.set(1.0, 1.0, bayBulgeZ / bayHalfLenX);
        semiSlab.rotation.y = Math.PI * 0.5;
        semiSlab.position.y = 0.01;
        semiSlab.castShadow = true;
        bayGroup.add(semiSlab);

        const semiBrick = new THREE.Mesh(
          new THREE.CylinderGeometry(
            bayHalfLenX - 0.16,
            bayHalfLenX - 0.16,
            0.04,
            18,
            1,
            false,
            flankSign > 0 ? -Math.PI * 0.5 : Math.PI * 0.5,
            Math.PI
          ),
          bayBrickMat
        );
        semiBrick.scale.set(1.0, 1.0, (bayBulgeZ - 0.12) / (bayHalfLenX - 0.16));
        semiBrick.rotation.y = Math.PI * 0.5;
        semiBrick.position.y = 0.155;
        semiBrick.receiveShadow = true;
        bayGroup.add(semiBrick);

        this.mesh.add(bayGroup);
      }
    }

    // Build continuous chrome top/mid rails + wavy green stanchions, leaving clean gateways at X = ±58.0m for Spiral Stairs!
    const railSegments: Array<[number, number]> = [
      [-BRIDGE_SPAN_HALF_X + 1.5, -SPIRAL_STAIR_X - 1.68],
      [-SPIRAL_STAIR_X + 1.68, SPIRAL_STAIR_X - 1.68],
      [SPIRAL_STAIR_X + 1.68, BRIDGE_SPAN_HALF_X - 1.5],
    ];

    for (const flankSign of [-1, 1] as const) {
      for (const [xStart, xEnd] of railSegments) {
        const segSteps = Math.max(12, Math.round((xEnd - xStart) / 1.6));
        const topPts: THREE.Vector3[] = [];
        const midPts: THREE.Vector3[] = [];
        const lowPts: THREE.Vector3[] = [];

        for (let i = 0; i <= segSteps; i++) {
          const x = xStart + (i / segSteps) * (xEnd - xStart);
          const y = computeBridgeDeckY(x, crownY) + 0.15;
          const z = getOuterRailZ(x, flankSign);

          topPts.push(new THREE.Vector3(x, y + 1.06, z));
          midPts.push(new THREE.Vector3(x, y + 0.66, z));
          lowPts.push(new THREE.Vector3(x, y + 0.32, z));

          if (i % 2 === 0 || i === segSteps) {
            const post = new THREE.Mesh(wavyPostGeo, emeraldPostMat);
            post.position.set(x, y + 0.53, z);
            post.rotation.y = flankSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
            this.mesh.add(post);
          }
        }

        this.mesh.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topPts), segSteps * 2, 0.042, 8, false),
            chromeRailMat
          )
        );
        this.mesh.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(midPts), segSteps * 2, 0.026, 8, false),
            chromeRailMat
          )
        );
        this.mesh.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lowPts), segSteps * 2, 0.022, 6, false),
            emeraldPostMat
          )
        );
      }

      // Curved Double-Scroll Lotus-Arch Streetlamps along the sidewalk curb (Image 1, 3, 7!)
      for (let lx = -110; lx <= 110; lx += 20) {
        if (Math.abs(Math.abs(lx) - SPIRAL_STAIR_X) < 4.5) continue;
        const ly = computeBridgeDeckY(lx, crownY) + 0.15;
        const lz = flankSign * 6.82;
        const inSign = -flankSign; // Arm reaches inward over carriageway

        const lampGroup = new THREE.Group();
        lampGroup.position.set(lx, ly, lz);

        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.065, 0.105, 6.6, 10),
          lampPoleMat
        );
        pole.position.y = 3.3;
        pole.castShadow = true;
        lampGroup.add(pole);

        // Curved highway luminaire arm
        const armCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 6.2, 0),
          new THREE.Vector3(0, 6.85, inSign * 0.85),
          new THREE.Vector3(0, 7.05, inSign * 2.15),
        ]);
        lampGroup.add(
          new THREE.Mesh(new THREE.TubeGeometry(armCurve, 12, 0.042, 8, false), lampPoleMat)
        );

        // Signature decorative golden S-scroll bracket inside the lamp curve (Image 1 & 3!)
        const scrollCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 5.15, 0),
          new THREE.Vector3(0, 5.75, inSign * 0.52),
          new THREE.Vector3(0, 6.35, inSign * 0.25),
          new THREE.Vector3(0, 6.72, inSign * 1.15),
        ]);
        lampGroup.add(
          new THREE.Mesh(new THREE.TubeGeometry(scrollCurve, 14, 0.024, 6, false), goldScrollMat)
        );

        const headHousing = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.09, 0.68),
          lampPoleMat
        );
        headHousing.position.set(0, 7.05, inSign * 2.25);
        lampGroup.add(headHousing);

        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.52), this.lampBulbs);
        bulb.position.set(0, 6.99, inSign * 2.25);
        lampGroup.add(bulb);

        this.mesh.add(lampGroup);
      }
    }
  }

  // ============================================================================
  // 4. 4 WALKABLE HELICAL SPIRAL PEDESTRIAN STAIRCASES (IMAGE 7 RED SQUARE!)
  // ============================================================================
  private buildWalkableSpiralStaircases() {
    for (const spec of ALL_SPIRAL_STAIRS) {
      if (spec.bridgeCenterZ === 0) {
        this.mesh.add(buildHelicalSpiralStaircaseMesh(spec));
      }
    }
  }

  // ============================================================================
  // 5. 5-PARALLEL-TUBE GOLDEN STEEL ARCH BUNDLE + UNDER-DECK BELLY LOOPS (IMAGES 1, 2, 6)
  // ============================================================================
  private buildFiveTubeDragonArchesAndUnderBelly() {
    const crownY = DragonBridge.CROWN_Y;

    const whiteConcreteMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.5,
      metalness: 0.06,
    });

    const stairStepMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.65,
      metalness: 0.08,
    });

    const stayCableMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.28,
      metalness: 0.55,
    });

    const collarSteelMat = new THREE.MeshStandardMaterial({
      color: 0x92400e,
      roughness: 0.34,
      metalness: 0.72,
    });

    /**
     * Exact continuous longitudinal centerline Y(x) of the Dragon Body from X = -53m (Tail Plinth)
     * to X = +56m (Neck Plinth):
     * - Soars ABOVE the bridge deck in 3 majestic arches:
     *   Arch 1 (West Tail Arch):   X = -51.5 .. -31.5  (peak +4.5m above deck)
     *   Arch 2 (Grand Center Arch): X = -20.5 .. +8.5   (peak +9.4m above deck)
     *   Arch 3 (Anterior Arch):     X = +17.5 .. +44.5  (peak +6.9m above deck)
     * - Dives UNDERNEATH the bridge box girder (`bụng rồng luồn dưới gầm cầu` — Images 2 & 6!)
     *   between arches to hug the concrete river piers at X = -26.0m, X = +13.0m, and X = +49.5m!
     */
    const evalDragonSpineY = (x: number): number => {
      const deckY = computeBridgeDeckY(x, crownY);
      if (x <= -31.5) {
        // West Tail Arch (-51.5 .. -31.5)
        const u = THREE.MathUtils.clamp((x - -51.5) / 20.0, 0, 1);
        return deckY + 0.35 + Math.sin(u * Math.PI) * 4.5;
      }
      if (x < -20.5) {
        // Under-deck Belly Loop 1 around West River Pier (X = -26.0)
        const u = (x - -31.5) / 11.0;
        return deckY + 0.35 - Math.sin(u * Math.PI) * 4.75;
      }
      if (x <= 8.5) {
        // Grand Central Arch (-20.5 .. +8.5)
        const u = (x - -20.5) / 29.0;
        return deckY + 0.35 + Math.sin(u * Math.PI) * 9.4;
      }
      if (x < 17.5) {
        // Under-deck Belly Loop 2 around East River Pier (X = +13.0)
        const u = (x - 8.5) / 9.0;
        return deckY + 0.35 - Math.sin(u * Math.PI) * 4.85;
      }
      if (x <= 44.5) {
        // Anterior East Arch (+17.5 .. +44.5)
        const u = (x - 17.5) / 27.0;
        return deckY + 0.35 + Math.sin(u * Math.PI) * 6.95;
      }
      // Under-deck Belly Loop 3 diving under the East Seawall / Waterfront Pier (+44.5 .. +55.5)
      // before surging upward as the 5 Neck Pipes through the stepped white Neck Plinth!
      const u = THREE.MathUtils.clamp((x - 44.5) / 11.0, 0, 1);
      return deckY + 0.35 - Math.sin(u * Math.PI) * 4.15;
    };

    // Build the 5 Parallel Golden Steel Tubes (`Chùm 5 ống thép vàng song song` — Images 1, 2, 3, 7!)
    // Cross-section offsets (dY, dZ, tubeRadius) for the 5-pipe bundle:
    const fivePipeOffsets: Array<[number, number, number]> = [
      [0.42, 0.0, 0.34],    // Top crown spine pipe
      [0.14, -0.52, 0.31],  // Upper-South pipe
      [0.14, 0.52, 0.31],   // Upper-North pipe
      [-0.26, -0.74, 0.29], // Lower-South pipe
      [-0.26, 0.74, 0.29],  // Lower-North pipe
    ];

    const sampleCount = 150;
    const xMin = -52.0;
    const xMax = 55.6;

    for (const [offY, offZ, pipeR] of fivePipeOffsets) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= sampleCount; i++) {
        const x = xMin + (i / sampleCount) * (xMax - xMin);
        // Taper bundle slightly toward West tail
        const tailTaper = THREE.MathUtils.clamp((x - -54.0) / 18.0, 0.58, 1.0);
        const y = evalDragonSpineY(x) + offY * tailTaper;
        pts.push(new THREE.Vector3(x, y, offZ * tailTaper));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tubeMesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 180, pipeR, 12, false),
        this.dragonMat
      );
      tubeMesh.castShadow = true;
      tubeMesh.receiveShadow = true;
      this.mesh.add(tubeMesh);
    }

    // Structural Ring Collar Frames + Dorsal CNC Beveled Flame-Fin Armor Plates along the 3 Upper Arches!
    const dorsalFinShape = new THREE.Shape();
    dorsalFinShape.moveTo(-0.85, 0);
    dorsalFinShape.lineTo(0.75, 0);
    dorsalFinShape.lineTo(0.25, 0.52);
    dorsalFinShape.lineTo(-1.15, 0.92);
    dorsalFinShape.lineTo(-0.65, 0.34);
    dorsalFinShape.closePath();
    const dorsalFinGeo = new THREE.ExtrudeGeometry(dorsalFinShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    dorsalFinGeo.center();

    const upperArchRanges: Array<[number, number]> = [
      [-51.5, -31.5],
      [-20.5, 8.5],
      [17.5, 44.5],
    ];

    for (const [ax0, ax1] of upperArchRanges) {
      // Angled White Concrete Arch Thrust Blocks on the red brick median at both ends of each arch (Image 1!)
      for (const endX of [ax0, ax1]) {
        const dy = computeBridgeDeckY(endX, crownY);
        const thrustBlock = new THREE.Mesh(
          new THREE.BoxGeometry(3.8, 1.15, 2.48),
          whiteConcreteMat
        );
        thrustBlock.position.set(endX, dy + 0.52, 0);
        thrustBlock.castShadow = true;
        thrustBlock.receiveShadow = true;
        this.mesh.add(thrustBlock);

        // Sloped top chamfer cap on thrust block
        const cap = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.42, 2.2), whiteConcreteMat);
        cap.position.set(endX, dy + 1.12, 0);
        cap.rotation.z = endX === ax0 ? 0.28 : -0.28;
        this.mesh.add(cap);
      }

      // Collar frames, CNC dorsal flame fins, and White Stay Hanger Cables along each upper arch
      const archLen = ax1 - ax0;
      const numBays = Math.round(archLen / 2.35);

      for (let k = 1; k < numBays; k++) {
        const x = ax0 + (k / numBays) * archLen;
        const spineY = evalDragonSpineY(x);
        const deckY = computeBridgeDeckY(x, crownY);
        const clearH = spineY - (deckY + 0.55);
        if (clearH < 0.7) continue;

        const dYdX = (evalDragonSpineY(x + 0.35) - evalDragonSpineY(x - 0.35)) / 0.7;
        const tangentAngle = Math.atan(dYdX);
        const tailScale = THREE.MathUtils.clamp((x - -54.0) / 18.0, 0.65, 1.0);

        // Internal steel collar ring binding the 5 golden pipes
        const collar = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 1.02 * tailScale, 1.72 * tailScale),
          collarSteelMat
        );
        collar.position.set(x, spineY + 0.06, 0);
        collar.rotation.z = tangentAngle;
        this.mesh.add(collar);

        // Dorsal golden CNC flame-scale fin along the top of the arch (Image 1, 2, 3!)
        const fin = new THREE.Mesh(dorsalFinGeo, this.dragonHeadMat);
        fin.scale.setScalar(tailScale);
        fin.position.set(x, spineY + 0.74 * tailScale, 0);
        fin.rotation.z = tangentAngle;
        fin.castShadow = true;
        this.mesh.add(fin);

        // Twin White Stay Hanger Cables + Conical White Median Anchor Sockets (Image 1!)
        if (clearH > 1.35) {
          for (const zCable of [-0.62, 0.62]) {
            const topAnchor = new THREE.Vector3(x, spineY - 0.18, zCable * tailScale);
            const botAnchor = new THREE.Vector3(x, deckY + 0.52, zCable * 0.92);
            const cableVec = new THREE.Vector3().subVectors(botAnchor, topAnchor);
            const cableLen = cableVec.length();

            const cable = new THREE.Mesh(
              new THREE.CylinderGeometry(0.038, 0.038, cableLen, 8),
              stayCableMat
            );
            cable.position.copy(topAnchor).add(botAnchor).multiplyScalar(0.5);
            cable.quaternion.setFromUnitVectors(
              new THREE.Vector3(0, 1, 0),
              cableVec.normalize()
            );
            this.mesh.add(cable);

            // White cylindrical-conical socket pedestal on the red brick median (Image 1!)
            const socket = new THREE.Mesh(
              new THREE.CylinderGeometry(0.14, 0.24, 0.52, 10),
              whiteConcreteMat
            );
            socket.position.set(x, deckY + 0.36, zCable * 0.92);
            this.mesh.add(socket);
          }
        }
      }
    }

    // Concrete Under-Deck Belly Anchor Saddles on the East Waterfront Pier (X = +49.8m)
    const eastWaterfrontDeckY = computeBridgeDeckY(49.8, crownY);
    const eastSaddlePier = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.35, eastWaterfrontDeckY - 2.6, 20),
      whiteConcreteMat
    );
    eastSaddlePier.scale.set(1.0, 1.0, 1.85);
    eastSaddlePier.position.set(49.8, 2.8 + (eastWaterfrontDeckY - 2.6) * 0.5, 0);
    eastSaddlePier.castShadow = true;
    this.mesh.add(eastSaddlePier);

    // Stepped White Concrete Dragon Neck Plinth with Front Inspection Stairs (Exact match to Image 1 & Image 3!)
    const neckPlinthX = 56.4;
    const neckDeckY = computeBridgeDeckY(neckPlinthX, crownY);
    const plinthBase = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 1.28, 2.52),
      whiteConcreteMat
    );
    plinthBase.position.set(neckPlinthX, neckDeckY + 0.58, 0);
    plinthBase.castShadow = true;
    this.mesh.add(plinthBase);

    // Angled upper white collar block cradling the 5 rising neck tubes
    const plinthUpper = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.92, 2.24),
      whiteConcreteMat
    );
    plinthUpper.position.set(neckPlinthX - 0.45, neckDeckY + 1.38, 0);
    plinthUpper.rotation.z = -0.32;
    this.mesh.add(plinthUpper);

    // Stepped gray inspection staircase on the East (+X) face of the white neck plinth (Image 1 & Image 3!)
    for (let st = 0; st < 6; st++) {
      const stepH = 0.18;
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, stepH * (6 - st), 1.35),
        stairStepMat
      );
      step.position.set(
        neckPlinthX + 1.85 + st * 0.28,
        neckDeckY + 0.16 + (stepH * (6 - st)) * 0.5,
        0
      );
      this.mesh.add(step);
    }
  }

  // ============================================================================
  // 6. AUTHENTIC MULTI-LAYER CNC FLAT-CUT STEEL-PLATE DRAGON HEAD (IMAGES 1, 3, 6, 7)
  // ============================================================================
  private buildCNCSteelPlateDragonHead() {
    const crownY = DragonBridge.CROWN_Y;
    const neckDeckY = computeBridgeDeckY(56.4, crownY);

    const headAssembly = new THREE.Group();
    headAssembly.name = 'CNCDragonHead';

    const flangeMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.32,
      metalness: 0.72,
    });

    const tieRodMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.38,
      metalness: 0.82,
    });

    const floodHousingMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.35,
      metalness: 0.65,
    });

    // A. 5 Heavy Parallel Golden Steel Neck Tubes surging up from the stepped white plinth (Images 1, 3, 7!)
    // Connecting seamlessly from the under-deck loop rise (X = 55.2) into the CNC steel head base (X = 60.8, Y = 12.9)
    const neckTubeSpecs: Array<{ z: number; yOff: number; r: number }> = [
      { z: -0.92, yOff: -0.18, r: 0.33 },
      { z: -0.46, yOff: 0.08, r: 0.35 },
      { z: 0.0, yOff: 0.22, r: 0.36 },
      { z: 0.46, yOff: 0.08, r: 0.35 },
      { z: 0.92, yOff: -0.18, r: 0.33 },
    ];

    for (const nt of neckTubeSpecs) {
      const neckCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(54.8, neckDeckY - 0.65 + nt.yOff * 0.6, nt.z * 0.82),
        new THREE.Vector3(56.6, neckDeckY + 1.15 + nt.yOff, nt.z * 0.92),
        new THREE.Vector3(58.8, neckDeckY + 3.15 + nt.yOff, nt.z),
        new THREE.Vector3(60.9, neckDeckY + 4.95 + nt.yOff, nt.z * 1.05),
      ]);
      const neckTube = new THREE.Mesh(
        new THREE.TubeGeometry(neckCurve, 24, nt.r, 14, false),
        this.dragonHeadMat
      );
      neckTube.castShadow = true;
      headAssembly.add(neckTube);

      // Bolted flange collar rings + white LED floodlight boxes on the neck pipes (visible in Image 3 & Image 7!)
      for (const tFrac of [0.38, 0.74]) {
        const pt = neckCurve.getPoint(tFrac);
        const tan = neckCurve.getTangent(tFrac);
        const collar = new THREE.Mesh(
          new THREE.CylinderGeometry(nt.r + 0.065, nt.r + 0.065, 0.14, 14),
          flangeMat
        );
        collar.position.copy(pt);
        collar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
        headAssembly.add(collar);

        if (tFrac === 0.38) {
          const ledBox = new THREE.Mesh(
            new THREE.BoxGeometry(0.22, 0.16, 0.18),
            floodHousingMat
          );
          ledBox.position.set(pt.x - 0.22, pt.y + 0.28, pt.z);
          headAssembly.add(ledBox);
        }
      }
    }

    // Pivot of the CNC Head Plates at (61.2, neckDeckY + 4.95, 0) ≈ (61.2, 13.45, 0)
    const headRoot = new THREE.Group();
    headRoot.position.set(61.2, neckDeckY + 4.85, 0);
    headAssembly.add(headRoot);

    // B. 4 Parallel Inner Longitudinal CNC Steel Plates forming the Upper Cranium, Brow & 4 Iconic Rounded Snout Scrolls!
    // Look at Image 7: 4 distinct upturned circular cloud-scroll snout lobes side-by-side at the front (+X) of the upper jaw!
    const innerSnoutShape = new THREE.Shape();
    innerSnoutShape.moveTo(-1.8, -0.55); // Rear neck socket
    innerSnoutShape.lineTo(3.2, -0.45);  // Upper palate roof
    // Upturned fangs under snout tip
    innerSnoutShape.lineTo(3.65, -0.92);
    innerSnoutShape.lineTo(4.05, -0.42);
    innerSnoutShape.lineTo(4.55, -0.82);
    innerSnoutShape.lineTo(4.95, -0.25);
    // Iconic Upturned Rounded Cloud-Scroll Nose Lobe (`cuộn mũi tròn` in Image 7!)
    innerSnoutShape.absarc(5.15, 0.48, 0.78, -Math.PI * 0.45, Math.PI * 0.88, false);
    // Stepped geometric CNC snout bridge & rectangular/flame brow crest (Image 7!)
    innerSnoutShape.lineTo(3.35, 1.05);
    innerSnoutShape.lineTo(3.55, 1.75);
    innerSnoutShape.lineTo(1.75, 1.62);
    innerSnoutShape.lineTo(2.05, 2.25);
    innerSnoutShape.lineTo(0.15, 1.92);
    // Swept-back CNC flame horn crest
    innerSnoutShape.lineTo(-1.85, 2.85);
    innerSnoutShape.lineTo(-1.35, 1.78);
    innerSnoutShape.lineTo(-2.75, 2.15);
    innerSnoutShape.lineTo(-2.05, 0.95);
    innerSnoutShape.lineTo(-2.35, 0.15);
    innerSnoutShape.closePath();

    const innerPlateGeo = new THREE.ExtrudeGeometry(innerSnoutShape, {
      depth: 0.15,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 18,
    });
    innerPlateGeo.translate(0, 0, -0.075);

    const innerZPositions = [-1.05, -0.35, 0.35, 1.05];
    for (const pz of innerZPositions) {
      const plate = new THREE.Mesh(innerPlateGeo, this.dragonHeadMat);
      plate.position.set(0, 0, pz);
      plate.castShadow = true;
      plate.receiveShadow = true;
      headRoot.add(plate);
    }

    // C. 2 Sculpted Outer Cheek, Circular-Eye, Jaw-Perforation & Flame-Beard CNC Steel Plates (Z = ±1.52m)
    // Exact silhouette from Image 3 (night close-up) and Image 6 (daytime profile)!
    const outerCheekShape = new THREE.Shape();
    // Start at front upper snout scroll
    outerCheekShape.moveTo(4.35, 0.15);
    outerCheekShape.absarc(4.65, 0.65, 0.62, -Math.PI * 0.4, Math.PI * 0.85, false);
    outerCheekShape.lineTo(2.85, 1.18);
    // High rounded brow arch over the eye (Image 3!)
    outerCheekShape.bezierCurveTo(2.35, 2.45, 0.85, 2.68, 0.05, 2.15);
    // Upper flame mane spikes
    outerCheekShape.lineTo(-1.35, 2.72);
    outerCheekShape.lineTo(-0.95, 1.92);
    outerCheekShape.lineTo(-2.25, 2.18);
    outerCheekShape.lineTo(-1.55, 1.38);
    // Signature Rounded Cloud-Scroll Ear Lobe sweeping backward (`tai mây cuộn tròn phía sau` — Image 3 & 6!)
    outerCheekShape.bezierCurveTo(-2.95, 1.48, -3.55, 0.65, -2.95, 0.08);
    outerCheekShape.bezierCurveTo(-2.55, -0.28, -1.95, -0.05, -1.65, 0.22);
    // Fan of 9 Flame-Cut Beard Spikes sweeping along the cheek & lower jaw (`râu bờm cắt răng lửa` — Image 3, 6, 7!)
    const beardSpikes: Array<[number, number, number, number]> = [
      [-2.35, -0.68, -1.45, -0.58],
      [-1.95, -1.42, -1.05, -1.05],
      [-1.35, -2.05, -0.55, -1.42],
      [-0.58, -2.48, 0.08, -1.68],
      [0.25, -2.68, 0.78, -1.78],
      [1.12, -2.65, 1.52, -1.75],
      [1.95, -2.48, 2.22, -1.62],
      [2.75, -2.18, 2.88, -1.38],
      [3.48, -1.78, 3.35, -1.05],
    ];
    for (const [tipX, tipY, valleyX, valleyY] of beardSpikes) {
      outerCheekShape.lineTo(tipX, tipY);
      outerCheekShape.lineTo(valleyX, valleyY);
    }
    // Mouth gape cutout curving back to upper jaw
    outerCheekShape.lineTo(2.45, -0.88);
    outerCheekShape.bezierCurveTo(1.55, -0.95, 1.15, -0.45, 1.65, -0.18);
    outerCheekShape.lineTo(3.45, -0.28);
    outerCheekShape.closePath();

    // Cut circular Eye Socket Hole + 8 Circular CNC Jaw/Cheek Perforations (`hàng lỗ tròn dọc hàm` — Image 3 & 7!)
    const eyeHole = new THREE.Path();
    eyeHole.absarc(1.22, 1.22, 0.42, 0, Math.PI * 2, true);
    outerCheekShape.holes.push(eyeHole);

    const jawHoleCoords: Array<[number, number, number]> = [
      [-0.75, -0.55, 0.13],
      [-0.32, -0.92, 0.14],
      [0.22, -1.18, 0.15],
      [0.82, -1.28, 0.15],
      [1.45, -1.25, 0.14],
      [2.05, -1.12, 0.13],
      [2.62, -0.92, 0.12],
    ];
    for (const [hx, hy, hr] of jawHoleCoords) {
      const hole = new THREE.Path();
      hole.absarc(hx, hy, hr, 0, Math.PI * 2, true);
      outerCheekShape.holes.push(hole);
    }

    const outerCheekGeo = new THREE.ExtrudeGeometry(outerCheekShape, {
      depth: 0.13,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 18,
    });
    outerCheekGeo.translate(0, 0, -0.065);

    for (const sideSign of [-1, 1]) {
      const outerPlate = new THREE.Mesh(outerCheekGeo, this.dragonHeadMat);
      outerPlate.position.set(0, 0, sideSign * 1.52);
      outerPlate.castShadow = true;
      headRoot.add(outerPlate);

      // Secondary intermediate cheek flare plate at Z = ±1.28 for rich 3D multi-plate layering (Image 7!)
      const midFlare = new THREE.Mesh(outerCheekGeo, this.dragonPlateEdgeMat);
      midFlare.scale.set(0.93, 0.92, 0.85);
      midFlare.position.set(-0.18, -0.06, sideSign * 1.28);
      headRoot.add(midFlare);

      // Glowing Circular Dragon Eye Orb nestled inside the CNC eye socket (Image 3 & 4!)
      const eyeOrb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), this.eyeGlowMat);
      eyeOrb.scale.set(1.0, 1.15, 0.55);
      eyeOrb.position.set(1.22, 1.22, sideSign * 1.46);
      headRoot.add(eyeOrb);
    }

    // D. Articulated CNC Layered Lower Jaw (`this.lowerJaw`) + Transverse Steel Tie-Bars + Fire/Water Cannon Nozzle
    this.lowerJaw = new THREE.Group();
    this.lowerJaw.position.set(1.15, -0.68, 0);
    this.lowerJaw.rotation.z = -0.16;

    const lowerJawShape = new THREE.Shape();
    lowerJawShape.moveTo(0, -0.35);
    lowerJawShape.lineTo(2.85, -0.25);
    lowerJawShape.lineTo(3.35, 0.22); // Upturned lower chin tip
    lowerJawShape.lineTo(2.95, 0.35);
    lowerJawShape.lineTo(2.55, 0.02);
    lowerJawShape.lineTo(2.15, 0.28);
    lowerJawShape.lineTo(1.75, -0.02);
    lowerJawShape.lineTo(0.25, 0.08);
    // Lower chin flame spikes
    lowerJawShape.lineTo(2.65, -0.88);
    lowerJawShape.lineTo(2.05, -0.58);
    lowerJawShape.lineTo(1.65, -1.05);
    lowerJawShape.lineTo(1.05, -0.68);
    lowerJawShape.lineTo(0.45, -1.08);
    lowerJawShape.closePath();

    const lowerJawGeo = new THREE.ExtrudeGeometry(lowerJawShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 1,
    });
    lowerJawGeo.translate(0, 0, -0.06);

    for (const jz of [-0.96, -0.32, 0.32, 0.96]) {
      const jPlate = new THREE.Mesh(lowerJawGeo, this.dragonHeadMat);
      jPlate.position.z = jz;
      jPlate.castShadow = true;
      this.lowerJaw.add(jPlate);
    }
    headRoot.add(this.lowerJaw);

    // Transverse cylindrical steel tie-rods & roof baffle plate connecting the CNC steel head plates (Image 7!)
    for (const [tx, ty] of [
      [-0.6, 1.35],
      [1.2, 1.55],
      [3.1, 0.75],
      [4.55, 0.45],
      [2.2, -0.42],
    ]) {
      const tieBar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 3.15, 10),
        tieRodMat
      );
      tieBar.rotation.x = Math.PI * 0.5;
      tieBar.position.set(tx, ty, 0);
      headRoot.add(tieBar);
    }

    // Industrial Fire & Water Cannon Barrel centered inside the open jaws (Image 1 & 3!)
    const cannonBarrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.28, 2.2, 14),
      tieRodMat
    );
    cannonBarrel.rotation.z = -Math.PI * 0.46;
    cannonBarrel.position.set(3.25, -0.22, 0);
    headRoot.add(cannonBarrel);

    const nozzleRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.23, 0.045, 8, 16),
      flangeMat
    );
    nozzleRing.rotation.y = Math.PI * 0.5;
    nozzleRing.position.set(4.32, -0.08, 0);
    headRoot.add(nozzleRing);

    this.mesh.add(headAssembly);
  }

  // ============================================================================
  // 7. MULTI-LAYER CNC STEEL-PLATE LOTUS FLAME TAIL AT WEST BANK (X = -53..-61m)
  // ============================================================================
  private buildCNCLotusTail() {
    const crownY = DragonBridge.CROWN_Y;
    const tailDeckY = computeBridgeDeckY(-54.2, crownY);

    const whiteConcreteMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.52,
      metalness: 0.06,
    });

    // Stepped White Concrete West Tail Median Plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.1, 2.38), whiteConcreteMat);
    plinth.position.set(-53.6, tailDeckY + 0.5, 0);
    plinth.castShadow = true;
    this.mesh.add(plinth);

    const tailGroup = new THREE.Group();
    tailGroup.position.set(-53.8, tailDeckY + 0.95, 0);

    // Stylized Lý-Dynasty / Cham Lotus-Flame CNC Steel Blades fanning Westward
    const lotusShape = new THREE.Shape();
    lotusShape.moveTo(1.2, -0.25);
    lotusShape.bezierCurveTo(-1.2, -0.15, -3.4, 0.85, -5.8, 3.45);
    lotusShape.bezierCurveTo(-4.6, 3.85, -3.2, 3.25, -2.5, 2.35);
    lotusShape.lineTo(-4.6, 4.55);
    lotusShape.bezierCurveTo(-2.8, 4.45, -1.4, 3.15, -0.8, 1.95);
    lotusShape.lineTo(-2.2, 4.85);
    lotusShape.bezierCurveTo(-0.6, 4.15, 0.6, 2.45, 1.4, 0.65);
    lotusShape.closePath();

    const lotusGeo = new THREE.ExtrudeGeometry(lotusShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 16,
    });
    lotusGeo.translate(0, 0, -0.06);

    const zLayers = [-0.88, -0.44, 0, 0.44, 0.88];
    for (let i = 0; i < zLayers.length; i++) {
      const z = zLayers[i];
      const scale = 1.0 - Math.abs(z) * 0.24;
      const blade = new THREE.Mesh(lotusGeo, this.dragonHeadMat);
      blade.scale.set(scale, scale, 1.0);
      blade.position.set(0, 0, z);
      blade.rotation.y = z * 0.16;
      blade.castShadow = true;
      tailGroup.add(blade);
    }

    this.mesh.add(tailGroup);
  }

  // ============================================================================
  // 8. VOLUMETRIC FIRE / SMOKE / SPARKS & WATER MIST SHOW ENGINE
  // ============================================================================
  private buildFireAndWaterShowSystem() {
    const crownY = DragonBridge.CROWN_Y;
    const nozzleY = computeBridgeDeckY(56.4, crownY) + 4.8;

    this.showLight = new THREE.PointLight(0xf97316, 0, 48, 1.5);
    this.showLight.position.set(67.2, nozzleY + 0.4, 0);
    this.mesh.add(this.showLight);

    const sphereGeo = new THREE.SphereGeometry(0.45, 10, 8);
    for (let i = 0; i < 48; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const pMesh = new THREE.Mesh(sphereGeo, mat);
      pMesh.visible = false;
      this.mesh.add(pMesh);

      this.plumes.push({
        mesh: pMesh,
        mat,
        phase: i / 48,
        spreadY: (Math.sin(i * 12.7) - 0.3) * 1.2,
        spreadZ: Math.cos(i * 7.3) * 1.15,
      });
    }
  }

  public triggerShow(mode: DragonShowMode, duration: number = 6.5) {
    this.activeShow = mode;
    this.showTimer = duration;
    this.autoShowCooldown = 14.0;
  }

  public update(dt: number) {
    this.animTimer += dt;

    // Dynamic Multi-Color Night RGB LED Floodlight Cycle (Gold <-> Sapphire Blue [Image 3] <-> Emerald <-> Crimson [Image 4])
    if (this.isNightActive) {
      const cycleSpeed = 0.22;
      const cyclePos = (this.animTimer * cycleSpeed) % _ledPalette.length;
      const idxA = Math.floor(cyclePos);
      const idxB = (idxA + 1) % _ledPalette.length;
      const blend = cyclePos - idxA;
      const smoothBlend = blend * blend * (3 - 2 * blend);

      _tmpLedColor.copy(_ledPalette[idxA]).lerp(_ledPalette[idxB], smoothBlend);
      this.dragonMat.emissive.copy(_tmpLedColor);
      this.dragonHeadMat.emissive.copy(_tmpLedColor);
      this.dragonMat.emissiveIntensity = 0.72 * this.nightIntensity;
      this.dragonHeadMat.emissiveIntensity = 0.82 * this.nightIntensity;
    }

    if (this.activeShow === 'none') {
      this.autoShowCooldown -= dt;
      if (this.autoShowCooldown <= 0) {
        this.activeShow = Math.sin(this.animTimer) >= 0 ? 'fire' : 'water';
        this.showTimer = 5.5;
        this.autoShowCooldown = 16.0;
      }
    } else {
      this.showTimer -= dt;
      if (this.showTimer <= 0) {
        this.activeShow = 'none';
      }
    }

    const targetJawRot = this.activeShow !== 'none' ? -0.42 : -0.14;
    if (this.lowerJaw) {
      this.lowerJaw.rotation.z = THREE.MathUtils.damp(
        this.lowerJaw.rotation.z,
        targetJawRot,
        8,
        dt
      );
    }

    if (this.activeShow === 'none') {
      this.showLight.intensity = THREE.MathUtils.damp(this.showLight.intensity, 0, 8, dt);
      for (let i = 0; i < this.plumes.length; i++) {
        this.plumes[i].mesh.visible = false;
      }
      return;
    }

    const isFire = this.activeShow === 'fire';
    this.showLight.color.setHex(isFire ? 0xf97316 : 0x38bdf8);
    const flicker = isFire ? 6.8 + Math.sin(this.animTimer * 28) * 1.6 : 3.8;
    this.showLight.intensity = THREE.MathUtils.damp(this.showLight.intensity, flicker, 10, dt);

    // Aligned directly with the CNC Dragon Head internal cannon barrel nozzle!
    const nozzleX = 65.65;
    const nozzleY = computeBridgeDeckY(56.4, DragonBridge.CROWN_Y) + 4.78;

    for (let i = 0; i < this.plumes.length; i++) {
      const p = this.plumes[i];
      p.mesh.visible = true;
      const t = (this.animTimer * (isFire ? 1.48 : 1.85) + p.phase) % 1.0;

      if (isFire) {
        if (i >= 36) {
          const smokeReach = 6.0 + t * 14.2;
          const smokeLift = 1.6 + t * 5.2 + p.spreadY * 0.8;
          p.mesh.position.set(
            nozzleX + smokeReach,
            nozzleY + smokeLift,
            p.spreadZ * (0.8 + t * 1.4)
          );
          if (i % 3 === 0) {
            p.mesh.scale.setScalar(0.18);
            p.mat.color.setHex(0xfde047);
            p.mat.opacity = (1.0 - t) * 0.95;
          } else {
            p.mesh.scale.setScalar(1.25 + t * 3.8);
            p.mat.color.setHex(t < 0.4 ? 0x7c2d12 : 0x334155);
            p.mat.opacity = Math.sin(t * Math.PI) * 0.34;
          }
        } else {
          const reach = t * 15.8;
          const lift = t * 2.3 + p.spreadY * t * 1.15;
          const lat = p.spreadZ * t * 1.35;
          p.mesh.position.set(nozzleX + reach, nozzleY + lift, lat);

          const scale = 0.45 + t * 3.15;
          p.mesh.scale.setScalar(scale);
          p.mesh.rotation.set(this.animTimer * 2.2 + i, this.animTimer * 1.5, i);

          if (t < 0.24) {
            p.mat.color.setHex(0xfef9c3);
          } else if (t < 0.62) {
            p.mat.color.setHex(0xf97316);
          } else {
            p.mat.color.setHex(0xea580c);
          }
          p.mat.opacity = Math.sin(t * Math.PI) * 0.88;
        }
      } else {
        const reach = t * 18.5;
        const arcY = t * 3.9 - t * t * 7.2 + p.spreadY * t * 0.7;
        const lat = p.spreadZ * t * 1.25;
        p.mesh.position.set(nozzleX + reach, nozzleY + arcY, lat);

        const scale = 0.35 + t * 2.35;
        p.mesh.scale.set(scale * 1.35, scale * 0.85, scale * 0.85);

        p.mat.color.setHex(t < 0.42 ? 0xf8fafc : 0x7dd3fc);
        p.mat.opacity = Math.sin(t * Math.PI) * 0.76;
      }
    }
  }

  public setNightMode(isNight: boolean, intensity: number) {
    this.isNightActive = isNight;
    this.nightIntensity = intensity;
    for (let i = 0; i < this.ledLights.length; i++) {
      this.ledLights[i].visible = isNight;
    }
    if (!isNight) {
      this.dragonMat.emissive.setHex(0xd97706);
      this.dragonHeadMat.emissive.setHex(0xd97706);
      this.dragonMat.emissiveIntensity = 0.14;
      this.dragonHeadMat.emissiveIntensity = 0.16;
    }
    this.eyeGlowMat.emissiveIntensity = isNight ? 2.6 : 1.1;
    this.pierGlowMat.emissiveIntensity = isNight ? 1.65 * intensity : 0.15;
    this.lampBulbs.emissiveIntensity = isNight ? 1.9 : 0.18;
    if (this.underpassBulbs) {
      this.underpassBulbs.emissiveIntensity = isNight ? 1.85 : 0.65;
    }
  }
}
