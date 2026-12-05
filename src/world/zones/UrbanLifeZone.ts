/**
 * UrbanLifeZone V2.0: Smart AI 6-Class Đà Nẵng Traffic & Animated Pedestrians
 * - Sculpted beveled ExtrudeGeometry vehicles across all 6 classes, including curved-front Danabus coach
 *   with individual passenger seats, framed raked windshield + wipers, window mullions, doors & wheel arches
 * - Continuous East–West bridge corridors across Cầu Rồng, Cầu Sông Hàn & Cầu Trần Thị Lý (±71m arch synced)
 * - Smart AI Traffic: obeys live 3-phase traffic signals, maintains safe following gaps, yields smoothly
 *   near player/scooter, and publishes zero-GC dynamic AABB colliders to CollisionSystem
 */
import * as THREE from 'three';
import { CityZone, ZoneBounds } from './CityZone';
import { BoxCollider, CollisionSystem } from '../CollisionSystem';
import { GraphicsQuality } from '../../types/game';
import { StreetProps } from '../props/StreetProps';
import {
  BRIDGE_SPAN_HALF_X,
  DRAGON_BRIDGE_CROWN_Y,
  HAN_BRIDGE_CROWN_Y,
  TRAN_THI_LY_CROWN_Y,
  computeBridgeDeckY,
  computeBridgeSlopeDyDx,
} from '../landmarks/BridgeInfrastructure';

type VehicleClass = 'sedan' | 'taxi' | 'bus' | 'scooter' | 'truck' | 'bicycle';

type TrafficRoute =
  | 'west_road'
  | 'east_road'
  | 'dragon_bridge'
  | 'han_bridge'
  | 'tran_thi_ly_bridge'
  | 'tran_phu_road'
  | 'coastal_road';

interface MovingVehicle {
  kind: VehicleClass;
  group: THREE.Group;
  wheels: THREE.Object3D[];
  pedalCrank?: THREE.Group;
  route: TrafficRoute;
  dir: 1 | -1;
  baseSpeed: number;
  currentSpeed: number;
  pos: number;
  laneOffset: number;
  halfLength: number;
  halfWidth: number;
  height: number;
  collider: BoxCollider;
  priorityTier: number; // 0 = always active, 1 = medium+, 2 = high+, 3 = ultra
}

interface WalkingPedestrian {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  x: number;
  minZ: number;
  maxZ: number;
  z: number;
  dir: 1 | -1;
  speed: number;
  phase: number;
  priorityTier: number;
}

const NS_SIGNAL_Z = [-155, 0, 135];

export class UrbanLifeZone implements CityZone {
  public readonly id = 'zone_urban_life';
  public readonly name = 'Giao Thông & Nhịp Sống Đô Thị Đà Nẵng';
  public readonly bounds: ZoneBounds = { minX: -210, maxX: 280, minZ: -192, maxZ: 204 };
  public readonly mesh: THREE.Group;

  private collisionSystem?: CollisionSystem;
  private vehicles: MovingVehicle[] = [];
  private activeVehicleColliders: BoxCollider[] = [];
  private pedestrians: WalkingPedestrian[] = [];

  private headlightMat: THREE.MeshStandardMaterial;
  private taillightMat: THREE.MeshStandardMaterial;
  private taxiSignMat: THREE.MeshStandardMaterial;
  private busInteriorMat: THREE.MeshStandardMaterial;

  private tireMat: THREE.MeshStandardMaterial;
  private rimMat: THREE.MeshStandardMaterial;
  private chromeMat: THREE.MeshStandardMaterial;
  private darkTrimMat: THREE.MeshStandardMaterial;
  private cabinGlassMat: THREE.MeshPhysicalMaterial;
  private sedanBodyGeo: THREE.ExtrudeGeometry;
  private busCoachGeo: THREE.ExtrudeGeometry;
  private truckCabGeo: THREE.ExtrudeGeometry;
  private scooterFairingGeo: THREE.ExtrudeGeometry;
  private busSideTex: THREE.CanvasTexture;
  private busFrontLedTex: THREE.CanvasTexture;

  constructor(collisionSystem?: CollisionSystem) {
    this.collisionSystem = collisionSystem;
    this.mesh = new THREE.Group();
    this.mesh.name = 'UrbanLifeZoneV2';

    this.headlightMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef3c7,
      emissiveIntensity: 1.5,
      roughness: 0.12,
    });
    this.taillightMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 1.45,
      roughness: 0.18,
    });
    this.taxiSignMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.25,
      roughness: 0.22,
    });
    this.busInteriorMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.38,
    });

    this.tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.86, metalness: 0.08 });
    this.rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.9 });
    this.chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.14, metalness: 0.94 });
    this.darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.2 });
    this.cabinGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.06,
      metalness: 0.85,
      clearcoat: 0.95,
    });

    // Pre-build shared beveled ExtrudeGeometries for crisp automotive silhouettes (zero boxy blocks!)
    this.sedanBodyGeo = this.createSedanProfileGeometry();
    this.busCoachGeo = this.createBusCoachProfileGeometry();
    this.truckCabGeo = this.createTruckCabProfileGeometry();
    this.scooterFairingGeo = this.createScooterProfileGeometry();
    this.busSideTex = this.createDanabusLiveryTexture();
    this.busFrontLedTex = this.createBusLedHeaderTexture();
  }

  private createSedanProfileGeometry(): THREE.ExtrudeGeometry {
    const s = new THREE.Shape();
    s.moveTo(-2.18, 0.28);
    s.lineTo(2.15, 0.26);
    s.quadraticCurveTo(2.28, 0.42, 2.18, 0.68);
    s.quadraticCurveTo(1.75, 0.82, 1.05, 0.88);
    s.lineTo(0.42, 1.36);
    s.quadraticCurveTo(-0.25, 1.42, -0.88, 1.34);
    s.lineTo(-1.58, 0.94);
    s.lineTo(-2.12, 0.88);
    s.quadraticCurveTo(-2.25, 0.62, -2.18, 0.28);
    s.closePath();

    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 1.72,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.07,
      bevelSegments: 3,
    });
    geo.rotateY(-Math.PI / 2);
    geo.computeBoundingBox();
    const bb = geo.boundingBox!;
    geo.translate(-(bb.min.x + bb.max.x) * 0.5, 0, -(bb.min.z + bb.max.z) * 0.5);
    return geo;
  }

  private createBusCoachProfileGeometry(): THREE.ExtrudeGeometry {
    // Sculpted modern transit coach side profile (raked curved nose + rounded roof crown, zero brick look!)
    const s = new THREE.Shape();
    s.moveTo(-4.52, 0.34);
    s.lineTo(4.48, 0.32); // Lower chassis skirt
    s.quadraticCurveTo(4.72, 0.52, 4.68, 1.18); // Curved front bumper & lower apron
    s.quadraticCurveTo(4.62, 1.98, 4.34, 2.68); // Aerodynamic raked panoramic front windshield
    s.quadraticCurveTo(4.12, 2.98, 3.65, 3.0);  // Rounded front destination header crown
    s.lineTo(-4.18, 3.0);                       // Continuous roof line
    s.quadraticCurveTo(-4.56, 2.96, -4.6, 2.58); // Rounded rear roof cap
    s.lineTo(-4.62, 0.58);                      // Rear engine bay panel
    s.quadraticCurveTo(-4.62, 0.36, -4.52, 0.34);
    s.closePath();

    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 2.34,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.07,
      bevelSegments: 3,
    });
    geo.rotateY(-Math.PI / 2); // Shape +X maps cleanly to +Z forward!
    geo.computeBoundingBox();
    const bb = geo.boundingBox!;
    geo.translate(-(bb.min.x + bb.max.x) * 0.5, 0, -(bb.min.z + bb.max.z) * 0.5);
    return geo;
  }

  private createTruckCabProfileGeometry(): THREE.ExtrudeGeometry {
    const s = new THREE.Shape();
    s.moveTo(-0.75, 0.35);
    s.lineTo(0.85, 0.35);
    s.lineTo(0.92, 1.05);
    s.lineTo(0.72, 2.08);
    s.quadraticCurveTo(0.55, 2.22, -0.75, 2.22);
    s.closePath();

    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 1.92,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    geo.rotateY(-Math.PI / 2);
    geo.computeBoundingBox();
    const bb = geo.boundingBox!;
    geo.translate(-(bb.min.x + bb.max.x) * 0.5, 0, -(bb.min.z + bb.max.z) * 0.5);
    return geo;
  }

  private createScooterProfileGeometry(): THREE.ExtrudeGeometry {
    const s = new THREE.Shape();
    s.moveTo(-0.66, 0.32);
    s.quadraticCurveTo(-0.18, 0.24, 0.22, 0.26);
    s.lineTo(0.48, 0.84);
    s.lineTo(0.32, 0.88);
    s.lineTo(0.08, 0.38);
    s.lineTo(-0.14, 0.68);
    s.quadraticCurveTo(-0.55, 0.74, -0.68, 0.52);
    s.closePath();

    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.36,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    geo.rotateY(-Math.PI / 2);
    geo.computeBoundingBox();
    const bb = geo.boundingBox!;
    geo.translate(-(bb.min.x + bb.max.x) * 0.5, 0, -(bb.min.z + bb.max.z) * 0.5);
    return geo;
  }

  private createDanabusLiveryTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext('2d')!;

    const grad = ctx.createLinearGradient(0, 0, 0, 160);
    grad.addColorStop(0, '#0284c7');
    grad.addColorStop(1, '#0369a1');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 160);

    // Crisp white Đà Nẵng skyline silhouette along lower bus flank
    ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
    const heights = [28, 44, 34, 58, 26, 48, 64, 38, 52, 30, 42, 24];
    heights.forEach((bh, idx) => {
      ctx.fillRect(290 + idx * 17, 156 - bh, 13, bh);
    });

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 38px sans-serif';
    ctx.fillText('Đà Nẵng City', 38, 74);
    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('City Tour · Danabus', 40, 110);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createBusLedHeaderTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 512, 96);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 36px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Đà Nẵng · Cầu Rồng', 256, 44);
    ctx.font = 'bold 26px monospace';
    ctx.fillText('Sông Hàn · Mỹ Khê', 256, 78);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  public init() {
    // 1. Đường Trần Hưng Đạo (East Bank X = 78, lanes ±3.4m around center)
    this.spawnVehicle('bus', 0x0284c7, 'east_road', -1, 75.2, 42, 6.8, 0);
    this.spawnVehicle('sedan', 0xf8fafc, 'east_road', 1, 80.8, -18, 9.4, 0);
    this.spawnVehicle('scooter', 0xb91c1c, 'east_road', -1, 73.2, 24, 8.2, 0);
    this.spawnVehicle('taxi', 0xfacc15, 'east_road', 1, 80.8, -74, 9.2, 1);
    this.spawnVehicle('truck', 0xf1f5f9, 'east_road', -1, 75.2, -56, 7.8, 1);
    this.spawnVehicle('bicycle', 0x38bdf8, 'east_road', 1, 83.2, 54, 4.4, 1);
    this.spawnVehicle('sedan', 0x1e293b, 'east_road', -1, 75.2, 118, 10.0, 2);

    // 2. Đường Bạch Đằng (West Bank X = -78)
    this.spawnVehicle('taxi', 0x10b981, 'west_road', 1, -75.2, -88, 9.2, 0);
    this.spawnVehicle('bus', 0x0284c7, 'west_road', -1, -80.8, 72, 7.2, 1);
    this.spawnVehicle('scooter', 0xef4444, 'west_road', 1, -73.0, -32, 8.4, 0);
    this.spawnVehicle('truck', 0xe2e8f0, 'west_road', -1, -80.6, -48, 7.9, 2);
    this.spawnVehicle('bicycle', 0xf97316, 'west_road', 1, -72.4, 34, 4.2, 2);

    // 3. Continuous Nguyễn Văn Linh ↔ Cầu Rồng (Z = 0) ↔ Đại Lộ Võ Văn Kiệt (-202..+242)
    this.spawnVehicle('sedan', 0xf8fafc, 'dragon_bridge', 1, 3.4, -44, 9.5, 0);
    this.spawnVehicle('scooter', 0xf59e0b, 'dragon_bridge', 1, 5.1, -10, 8.2, 0);
    this.spawnVehicle('truck', 0x0284c7, 'dragon_bridge', 1, 3.4, 132, 9.0, 1);
    this.spawnVehicle('taxi', 0x10b981, 'dragon_bridge', -1, -3.4, 48, 9.1, 0);
    this.spawnVehicle('sedan', 0x1e293b, 'dragon_bridge', -1, -3.4, 16, 9.6, 1);
    this.spawnVehicle('scooter', 0xf97316, 'dragon_bridge', -1, -5.1, 198, 9.0, 2);
    this.spawnVehicle('scooter', 0x38bdf8, 'dragon_bridge', -1, -5.1, -22, 8.4, 2);

    // 4. Continuous Cầu Quay Sông Hàn (Z = +135, -202..+238) & Cầu Trần Thị Lý (Z = -155, -144..+126)
    this.spawnVehicle('sedan', 0x38bdf8, 'han_bridge', 1, 138.0, -38, 9.2, 1);
    this.spawnVehicle('taxi', 0xfacc15, 'han_bridge', -1, 132.0, 96, 9.0, 1);
    this.spawnVehicle('scooter', 0xf43f5e, 'han_bridge', -1, 130.6, 28, 8.5, 1);
    this.spawnVehicle('truck', 0xf8fafc, 'tran_thi_ly_bridge', 1, -152.0, -45, 8.4, 1);
    this.spawnVehicle('taxi', 0xfacc15, 'tran_thi_ly_bridge', -1, -158.0, 38, 9.3, 0);
    this.spawnVehicle('scooter', 0x10b981, 'tran_thi_ly_bridge', 1, -150.4, 12, 8.6, 2);

    // 5. Đường Trần Phú (X = -152) & Đại Lộ Võ Nguyên Giáp Biển Mỹ Khê (X = 248)
    this.spawnVehicle('taxi', 0xfacc15, 'tran_phu_road', 1, -149.2, 40, 8.8, 2);
    this.spawnVehicle('bus', 0x0284c7, 'coastal_road', 1, 251.2, -85, 8.0, 1);
    this.spawnVehicle('bicycle', 0x10b981, 'coastal_road', -1, 243.5, 25, 4.6, 1);
    this.spawnVehicle('sedan', 0xe11d48, 'coastal_road', -1, 245.0, 92, 10.2, 2);

    // 6. Strolling Pedestrians on East & West Promenades, Chợ Hàn & Mỹ Khê Beachfront
    const pedConfigs = [
      { x: 52.5, minZ: 12, maxZ: 54, startZ: 26, dir: 1 as const, jacket: 0xf8fafc, nonLa: false, tier: 0 },
      { x: 56.8, minZ: 14, maxZ: 68, startZ: 34, dir: -1 as const, jacket: 0x0ea5e9, nonLa: false, tier: 0 },
      { x: 89.2, minZ: 14, maxZ: 64, startZ: 42, dir: -1 as const, jacket: 0x1e293b, nonLa: false, tier: 0 },
      { x: 42.0, minZ: -85, maxZ: -16, startZ: -46, dir: 1 as const, jacket: 0x10b981, nonLa: true, tier: 1 },
      { x: -38.4, minZ: -95, maxZ: -18, startZ: -42, dir: 1 as const, jacket: 0xf43f5e, nonLa: true, tier: 0 },
      { x: -40.2, minZ: 18, maxZ: 95, startZ: 34, dir: -1 as const, jacket: 0x3b82f6, nonLa: false, tier: 1 },
      { x: -88.2, minZ: 85, maxZ: 124, startZ: 98, dir: 1 as const, jacket: 0xf59e0b, nonLa: true, tier: 1 },
      { x: 262.5, minZ: -75, maxZ: 75, startZ: -18, dir: 1 as const, jacket: 0x38bdf8, nonLa: false, tier: 1 },
      { x: 268.0, minZ: -60, maxZ: 90, startZ: 32, dir: -1 as const, jacket: 0xf97316, nonLa: true, tier: 2 },
    ];

    pedConfigs.forEach((cfg, idx) => {
      this.spawnPedestrian(
        cfg.x,
        cfg.minZ,
        cfg.maxZ,
        cfg.startZ,
        cfg.dir,
        cfg.jacket,
        cfg.nonLa,
        idx,
        cfg.tier
      );
    });
  }

  public setTrafficDensity(quality: GraphicsQuality) {
    const maxTier =
      quality === 'low' ? 0 : quality === 'medium' ? 1 : quality === 'high' ? 2 : 3;
    for (let i = 0; i < this.vehicles.length; i++) {
      this.vehicles[i].group.visible = this.vehicles[i].priorityTier <= maxTier;
    }
    for (let i = 0; i < this.pedestrians.length; i++) {
      this.pedestrians[i].group.visible = this.pedestrians[i].priorityTier <= maxTier;
    }
  }

  private spawnVehicle(
    kind: VehicleClass,
    colorHex: number,
    route: TrafficRoute,
    dir: 1 | -1,
    laneOffset: number,
    initialPos: number,
    speed: number,
    priorityTier: number
  ) {
    let built: { group: THREE.Group; wheels: THREE.Object3D[]; pedalCrank?: THREE.Group };
    let halfLength = 2.25;
    let halfWidth = 0.94;
    let height = 1.5;

    switch (kind) {
      case 'bus':
        built = this.buildCityBus();
        halfLength = 4.65;
        halfWidth = 1.26;
        height = 3.1;
        break;
      case 'taxi':
        built = this.buildSedanOrTaxi(colorHex, true);
        halfLength = 2.25;
        halfWidth = 0.94;
        height = 1.62;
        break;
      case 'truck':
        built = this.buildDeliveryTruck(colorHex);
        halfLength = 3.0;
        halfWidth = 1.1;
        height = 2.75;
        break;
      case 'scooter':
        built = this.buildMotorbikeWithRider(colorHex);
        halfLength = 0.85;
        halfWidth = 0.38;
        height = 1.6;
        break;
      case 'bicycle':
        built = this.buildBicycleWithCyclist(colorHex);
        halfLength = 0.82;
        halfWidth = 0.34;
        height = 1.58;
        break;
      default:
        built = this.buildSedanOrTaxi(colorHex, false);
        break;
    }

    this.mesh.add(built.group);

    const v: MovingVehicle = {
      kind,
      group: built.group,
      wheels: built.wheels,
      pedalCrank: built.pedalCrank,
      route,
      dir,
      baseSpeed: speed,
      currentSpeed: speed,
      pos: initialPos,
      laneOffset,
      halfLength,
      halfWidth,
      height,
      collider: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 },
      priorityTier,
    };
    this.vehicles.push(v);
    this.applyVehicleTransform(v, 0);
  }

  private buildAutomotiveWheel(radius: number, width: number): THREE.Group {
    const wheel = new THREE.Group();
    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, width, 16),
      this.tireMat
    );
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wheel.add(tire);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.64, radius * 0.64, width + 0.015, 12),
      this.rimMat
    );
    rim.rotation.z = Math.PI / 2;
    wheel.add(rim);

    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(width + 0.025, radius * 1.15, 0.032),
        this.chromeMat
      );
      spoke.rotation.x = a;
      wheel.add(spoke);
    }
    return wheel;
  }

  private buildSedanOrTaxi(
    colorHex: number,
    isTaxi: boolean
  ): { group: THREE.Group; wheels: THREE.Object3D[] } {
    const car = new THREE.Group();
    const wheels: THREE.Object3D[] = [];

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: colorHex,
      roughness: 0.18,
      metalness: 0.62,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    });

    const body = new THREE.Mesh(this.sedanBodyGeo, bodyMat);
    body.castShadow = true;
    body.receiveShadow = true;
    car.add(body);

    const greenhouse = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.44, 2.15), this.cabinGlassMat);
    greenhouse.position.set(0, 1.13, -0.22);
    car.add(greenhouse);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.22, 0.08), this.darkTrimMat);
    grille.position.set(0, 0.54, 2.22);
    car.add(grille);

    [-0.66, 0.66].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.1), this.headlightMat);
      hl.position.set(lx, 0.64, 2.2);
      car.add(hl);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.13, 0.1), this.taillightMat);
      tl.position.set(lx, 0.72, -2.18);
      car.add(tl);

      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.12), bodyMat);
      mirror.position.set(lx > 0 ? 0.96 : -0.96, 0.96, 0.48);
      car.add(mirror);
    });

    if (isTaxi) {
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 0.22), this.taxiSignMat);
      crest.position.set(0, 1.52, -0.15);
      car.add(crest);

      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.08, 2.8),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4 })
      );
      stripe.position.set(0, 0.68, -0.1);
      car.add(stripe);
    }

    [-0.9, 0.9].forEach((wx) => {
      [-1.34, 1.36].forEach((wz) => {
        const w = this.buildAutomotiveWheel(0.33, 0.22);
        w.position.set(wx, 0.33, wz);
        car.add(w);
        wheels.push(w);
      });
    });

    return { group: car, wheels };
  }

  private buildCityBus(): { group: THREE.Group; wheels: THREE.Object3D[] } {
    const bus = new THREE.Group();
    const wheels: THREE.Object3D[] = [];

    const bluePaintMat = new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      roughness: 0.22,
      metalness: 0.44,
      clearcoat: 0.88,
      clearcoatRoughness: 0.12,
    });
    const whiteRoofMat = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.26,
      metalness: 0.15,
      clearcoat: 0.8,
    });
    const sideLiveryMat = new THREE.MeshStandardMaterial({
      map: this.busSideTex,
      roughness: 0.3,
      metalness: 0.18,
    });
    const ledRouteMat = new THREE.MeshStandardMaterial({
      map: this.busFrontLedTex,
      emissiveMap: this.busFrontLedTex,
      emissive: 0xffffff,
      emissiveIntensity: 1.15,
      roughness: 0.2,
    });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.68 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.56,
      roughness: 0.06,
      clearcoat: 0.96,
      depthWrite: false,
    });

    // 1. Sculpted Aerodynamic Transit Coach Hull (ExtrudeGeometry with curved raked front & rounded crown)
    const hull = new THREE.Mesh(this.busCoachGeo, bluePaintMat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    bus.add(hull);

    // 2. Two-tone White Upper Crown & Aerodynamic Rooftop HVAC Pods
    const roofCrown = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.32, 8.35), whiteRoofMat);
    roofCrown.position.set(0, 2.94, -0.22);
    roofCrown.castShadow = true;
    bus.add(roofCrown);

    const hvacPod = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.24, 3.65), whiteRoofMat);
    hvacPod.position.set(0, 3.2, -0.35);
    bus.add(hvacPod);

    // 3. Đà Nẵng City Skyline Side Livery Panels
    [-1.255, 1.255].forEach((sx) => {
      const liveryGeo = new THREE.PlaneGeometry(8.35, 1.04);
      liveryGeo.rotateY(sx > 0 ? Math.PI / 2 : -Math.PI / 2);
      const livery = new THREE.Mesh(liveryGeo, sideLiveryMat);
      livery.position.set(sx, 0.96, -0.05);
      bus.add(livery);
    });

    // 4. Warm Lit Passenger Cabin + 6 Pairs of Individual Upholstered Seats Visible Inside!
    const cabinCeiling = new THREE.Mesh(
      new THREE.BoxGeometry(2.05, 0.14, 7.6),
      this.busInteriorMat
    );
    cabinCeiling.position.set(0, 2.66, -0.15);
    bus.add(cabinCeiling);

    const seatGeo = new THREE.BoxGeometry(0.46, 0.56, 0.44);
    for (let row = 0; row < 6; row++) {
      const sz = -3.1 + row * 1.15;
      [-0.68, 0.68].forEach((sx) => {
        const seat = new THREE.Mesh(seatGeo, seatMat);
        seat.position.set(sx, 1.66, sz);
        bus.add(seat);
      });
    }

    // 5. Recessed Panoramic Side Windows + Crisp Vertical Matte-Black Mullions & Folding Curb Doors
    const sideGlassGeo = new THREE.BoxGeometry(2.5, 1.12, 7.85);
    const sideGlass = new THREE.Mesh(sideGlassGeo, glassMat);
    sideGlass.position.set(0, 2.08, -0.15);
    sideGlass.renderOrder = 2;
    bus.add(sideGlass);

    for (let pz = -3.6; pz <= 3.65; pz += 1.44) {
      [-1.25, 1.25].forEach((px) => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.16, 0.11), this.darkTrimMat);
        pillar.position.set(px, 2.08, pz);
        bus.add(pillar);
      });
    }

    // Double Folding Passenger Entry Doors on Right Curb Side (-X)
    [2.55, -1.65].forEach((dz) => {
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.98, 1.06), this.darkTrimMat);
      doorFrame.position.set(-1.25, 1.44, dz);
      bus.add(doorFrame);
    });

    // 6. Framed Raked Front Panoramic Windshield + Twin Wipers + Amber LED Route Header
    const frontWindshield = new THREE.Mesh(
      new THREE.PlaneGeometry(2.14, 1.28),
      this.cabinGlassMat
    );
    frontWindshield.position.set(0, 1.98, 4.61);
    frontWindshield.rotation.x = -0.2;
    bus.add(frontWindshield);

    [-0.48, 0.48].forEach((wx) => {
      const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.035, 0.03), this.darkTrimMat);
      wiper.position.set(wx, 1.44, 4.71);
      wiper.rotation.z = 0.24;
      bus.add(wiper);
    });

    const frontLed = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 0.34), ledRouteMat);
    frontLed.position.set(0, 2.75, 4.46);
    frontLed.rotation.x = -0.18;
    bus.add(frontLed);

    // Sculpted Front Grille & Rear Engine Louvers
    const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.34, 0.08), this.darkTrimMat);
    frontGrille.position.set(0, 0.72, 4.75);
    const rearGrille = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.62, 0.08), this.darkTrimMat);
    rearGrille.position.set(0, 0.92, -4.68);
    bus.add(frontGrille, rearGrille);

    // Long Coach Side Mirrors & Headlight/Taillight Clusters
    [-1.34, 1.34].forEach((mx) => {
      const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.44, 0.14), this.darkTrimMat);
      mirrorArm.position.set(mx, 2.18, 4.48);
      bus.add(mirrorArm);
    });

    [-0.94, 0.94].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.08), this.headlightMat);
      hl.position.set(lx, 0.74, 4.74);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.44, 0.08), this.taillightMat);
      tl.position.set(lx, 0.94, -4.68);
      bus.add(hl, tl);
    });

    // 7. Heavy-Duty Transit Wheels + Sculpted Dark Wheel Arch Flares
    [-1.18, 1.18].forEach((wx) => {
      [-2.85, 2.85].forEach((wz) => {
        const w = this.buildAutomotiveWheel(0.47, 0.28);
        w.position.set(wx, 0.47, wz);
        bus.add(w);
        wheels.push(w);

        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(0.53, 0.06, 8, 14, Math.PI),
          this.darkTrimMat
        );
        arch.rotation.y = Math.PI / 2;
        arch.position.set(wx > 0 ? 1.23 : -1.23, 0.47, wz);
        bus.add(arch);
      });
    });

    return { group: bus, wheels };
  }

  private buildDeliveryTruck(colorHex: number): { group: THREE.Group; wheels: THREE.Object3D[] } {
    const truck = new THREE.Group();
    const wheels: THREE.Object3D[] = [];

    const cabMat = new THREE.MeshPhysicalMaterial({
      color: colorHex,
      roughness: 0.25,
      metalness: 0.45,
      clearcoat: 0.85,
    });
    const boxMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.42,
      metalness: 0.25,
    });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.24, 5.6), this.darkTrimMat);
    chassis.position.set(0, 0.52, -0.15);
    truck.add(chassis);

    const cab = new THREE.Mesh(this.truckCabGeo, cabMat);
    cab.position.set(0, 0.18, 1.85);
    cab.castShadow = true;
    truck.add(cab);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.68, 0.14), this.cabinGlassMat);
    windshield.position.set(0, 1.72, 2.66);
    windshield.rotation.x = -0.18;
    truck.add(windshield);

    const cargoBox = new THREE.Mesh(new THREE.BoxGeometry(2.14, 2.15, 3.85), boxMat);
    cargoBox.position.set(0, 1.72, -1.05);
    cargoBox.castShadow = true;
    cargoBox.receiveShadow = true;
    truck.add(cargoBox);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.17, 0.28, 3.86),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
    );
    stripe.position.set(0, 1.55, -1.05);
    truck.add(stripe);

    [-0.75, 0.75].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.08), this.headlightMat);
      hl.position.set(lx, 0.78, 2.78);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.08), this.taillightMat);
      tl.position.set(lx, 0.68, -2.98);
      truck.add(hl, tl);
    });

    [-0.96, 0.96].forEach((wx) => {
      [-1.65, 1.78].forEach((wz) => {
        const w = this.buildAutomotiveWheel(0.38, 0.25);
        w.position.set(wx, 0.38, wz);
        truck.add(w);
        wheels.push(w);
      });
    });

    return { group: truck, wheels };
  }

  private buildMotorbikeWithRider(
    colorHex: number
  ): { group: THREE.Group; wheels: THREE.Object3D[] } {
    const bike = new THREE.Group();
    const wheels: THREE.Object3D[] = [];

    const fairingMat = new THREE.MeshPhysicalMaterial({
      color: colorHex,
      roughness: 0.2,
      metalness: 0.52,
      clearcoat: 0.9,
    });
    const riderJacketMat = new THREE.MeshStandardMaterial({
      color: colorHex === 0xb91c1c ? 0x334155 : 0x1e3a8a,
      roughness: 0.65,
    });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29e, roughness: 0.62 });

    [-0.58, 0.58].forEach((wz) => {
      const w = this.buildAutomotiveWheel(0.24, 0.09);
      w.position.set(0, 0.24, wz);
      bike.add(w);
      wheels.push(w);
    });

    const fairing = new THREE.Mesh(this.scooterFairingGeo, fairingMat);
    fairing.castShadow = true;
    bike.add(fairing);

    const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.48, 6, 10), this.darkTrimMat);
    seat.rotation.x = Math.PI / 2;
    seat.scale.set(1.1, 1.0, 0.55);
    seat.position.set(0, 0.74, -0.22);
    bike.add(seat);

    const handlebar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.64, 8),
      this.chromeMat
    );
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 0.98, 0.36);
    bike.add(handlebar);

    const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), this.headlightMat);
    headlight.position.set(0, 0.97, 0.44);
    const taillight = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.06), this.taillightMat);
    taillight.position.set(0, 0.66, -0.68);
    bike.add(headlight, taillight);

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.34, 6, 10), riderJacketMat);
    torso.position.set(0, 1.12, -0.14);
    torso.rotation.x = 0.22;
    torso.castShadow = true;
    bike.add(torso);

    [-0.14, 0.14].forEach((sx) => {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.34, 4, 6), riderJacketMat);
      arm.position.set(sx, 1.12, 0.1);
      arm.rotation.x = -1.05;
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.38, 4, 6), this.darkTrimMat);
      leg.position.set(sx * 0.9, 0.62, 0.06);
      leg.rotation.x = -0.55;
      bike.add(arm, leg);
    });

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 10), skinMat);
    head.position.set(0, 1.48, -0.05);
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.132, 10, 10, 0, Math.PI * 2, 0, Math.PI * 0.65),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.25 })
    );
    helmet.position.set(0, 1.5, -0.05);
    bike.add(head, helmet);

    return { group: bike, wheels };
  }

  private buildBicycleWithCyclist(
    frameHex: number
  ): { group: THREE.Group; wheels: THREE.Object3D[]; pedalCrank: THREE.Group } {
    const cycle = new THREE.Group();
    const wheels: THREE.Object3D[] = [];

    const frameMat = new THREE.MeshStandardMaterial({
      color: frameHex,
      metalness: 0.75,
      roughness: 0.25,
    });
    const jerseyMat = new THREE.MeshStandardMaterial({ color: frameHex, roughness: 0.58 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29e, roughness: 0.62 });

    [-0.54, 0.54].forEach((wz) => {
      const wGroup = new THREE.Group();
      wGroup.position.set(0, 0.33, wz);
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.025, 8, 20), this.tireMat);
      tire.rotation.y = Math.PI / 2;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.014, 6, 20), this.chromeMat);
      rim.rotation.y = Math.PI / 2;
      wGroup.add(tire, rim);
      for (let s = 0; s < 4; s++) {
        const spoke = new THREE.Mesh(
          new THREE.CylinderGeometry(0.004, 0.004, 0.56, 4),
          this.chromeMat
        );
        spoke.rotation.x = (s / 4) * Math.PI;
        wGroup.add(spoke);
      }
      cycle.add(wGroup);
      wheels.push(wGroup);
    });

    const frameSegments: Array<[THREE.Vector3, THREE.Vector3]> = [
      [new THREE.Vector3(0, 0.33, -0.05), new THREE.Vector3(0, 0.82, -0.18)],
      [new THREE.Vector3(0, 0.33, -0.05), new THREE.Vector3(0, 0.82, 0.38)],
      [new THREE.Vector3(0, 0.8, -0.16), new THREE.Vector3(0, 0.84, 0.36)],
      [new THREE.Vector3(0, 0.33, 0.54), new THREE.Vector3(0, 0.92, 0.36)],
      [new THREE.Vector3(0, 0.33, -0.54), new THREE.Vector3(0, 0.78, -0.16)],
    ];
    for (const [p1, p2] of frameSegments) {
      const curve = new THREE.LineCurve3(p1, p2);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 2, 0.016, 6, false), frameMat);
      cycle.add(tube);
    }

    const handlebar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.52, 8),
      this.chromeMat
    );
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 0.96, 0.36);
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.24), this.darkTrimMat);
    saddle.position.set(0, 0.86, -0.2);
    cycle.add(handlebar, saddle);

    const pedalCrank = new THREE.Group();
    pedalCrank.position.set(0, 0.34, -0.05);
    [-0.1, 0.1].forEach((px, idx) => {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.38, 4, 6), this.darkTrimMat);
      leg.position.set(px, idx === 0 ? 0.24 : 0.12, idx === 0 ? 0.1 : -0.1);
      pedalCrank.add(leg);
    });
    cycle.add(pedalCrank);

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.34, 6, 8), jerseyMat);
    torso.position.set(0, 1.14, -0.06);
    torso.rotation.x = 0.52;
    torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), skinMat);
    head.position.set(0, 1.44, 0.12);
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.125, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      frameMat
    );
    helmet.scale.set(0.95, 0.9, 1.25);
    helmet.position.set(0, 1.47, 0.11);
    cycle.add(torso, head, helmet);

    return { group: cycle, wheels, pedalCrank };
  }

  private spawnPedestrian(
    x: number,
    minZ: number,
    maxZ: number,
    startZ: number,
    dir: 1 | -1,
    shirtHex: number,
    wearsNonLa: boolean,
    idx: number,
    priorityTier: number
  ) {
    const group = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29e, roughness: 0.62 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.62 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.72 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
    const bambooHatMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.75 });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.36, 6, 10), shirtMat);
    torso.position.y = 1.16;
    torso.castShadow = true;
    group.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), skinMat);
    head.position.y = 1.56;
    head.castShadow = true;
    group.add(head);

    if (wearsNonLa) {
      const nonLaProfile = [
        new THREE.Vector2(0.01, 0.19),
        new THREE.Vector2(0.16, 0.09),
        new THREE.Vector2(0.31, 0.0),
      ];
      const nonLa = new THREE.Mesh(new THREE.LatheGeometry(nonLaProfile, 16), bambooHatMat);
      nonLa.position.y = 1.63;
      nonLa.castShadow = true;
      group.add(nonLa);
    } else {
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.122, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
        hairMat
      );
      hair.position.y = 1.58;
      hair.rotation.x = -0.15;
      group.add(hair);
    }

    const armGeo = new THREE.CapsuleGeometry(0.044, 0.34, 4, 6);
    armGeo.translate(0, -0.17, 0);
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.21, 1.36, 0);
    leftArm.add(new THREE.Mesh(armGeo, skinMat));
    group.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.21, 1.36, 0);
    rightArm.add(new THREE.Mesh(armGeo, skinMat));
    group.add(rightArm);

    const legGeo = new THREE.CapsuleGeometry(0.058, 0.4, 4, 6);
    legGeo.translate(0, -0.21, 0);
    const shoeGeo = new THREE.BoxGeometry(0.095, 0.065, 0.2);

    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.09, 0.88, 0);
    leftLeg.add(new THREE.Mesh(legGeo, pantsMat));
    const lShoe = new THREE.Mesh(shoeGeo, shoeMat);
    lShoe.position.set(0, -0.44, 0.04);
    leftLeg.add(lShoe);
    group.add(leftLeg);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.09, 0.88, 0);
    rightLeg.add(new THREE.Mesh(legGeo, pantsMat));
    const rShoe = new THREE.Mesh(shoeGeo, shoeMat);
    rShoe.position.set(0, -0.44, 0.04);
    rightLeg.add(rShoe);
    group.add(rightLeg);

    group.position.set(x, 3.16, startZ);
    group.rotation.y = dir > 0 ? 0 : Math.PI;
    this.mesh.add(group);

    this.pedestrians.push({
      group,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      x,
      minZ,
      maxZ,
      z: startZ,
      dir,
      speed: 1.32 + (idx % 3) * 0.16,
      phase: idx * 1.4,
      priorityTier,
    });
  }

  private isNorthSouthRoute(route: TrafficRoute): boolean {
    return (
      route === 'west_road' ||
      route === 'east_road' ||
      route === 'tran_phu_road' ||
      route === 'coastal_road'
    );
  }

  private applyVehicleTransform(v: MovingVehicle, dt: number) {
    const wheelSpin = v.currentSpeed * dt * 2.6;
    for (let w = 0; w < v.wheels.length; w++) {
      v.wheels[w].rotation.x += wheelSpin;
    }
    if (v.pedalCrank) {
      v.pedalCrank.rotation.x += wheelSpin * 0.65;
    }

    if (this.isNorthSouthRoute(v.route)) {
      const wx = v.laneOffset;
      const wy = 3.02;
      const wz = v.pos;
      v.group.position.set(wx, wy, wz);
      v.group.rotation.set(0, v.dir > 0 ? 0 : Math.PI, 0);

      v.collider.minX = wx - v.halfWidth;
      v.collider.maxX = wx + v.halfWidth;
      v.collider.minY = wy;
      v.collider.maxY = wy + v.height;
      v.collider.minZ = wz - v.halfLength;
      v.collider.maxZ = wz + v.halfLength;
    } else {
      // Grade-separated East–West bridge & boulevard corridors synced to ±124.0m overpass curves!
      const crownY =
        v.route === 'dragon_bridge'
          ? DRAGON_BRIDGE_CROWN_Y
          : v.route === 'han_bridge'
          ? HAN_BRIDGE_CROWN_Y
          : TRAN_THI_LY_CROWN_Y;
      const x = v.pos;
      let y = 3.0;
      let pitchAngle = 0;

      if (Math.abs(x) <= BRIDGE_SPAN_HALF_X) {
        y = computeBridgeDeckY(x, crownY);
        const slopeDyDx = computeBridgeSlopeDyDx(x, crownY);
        pitchAngle = Math.atan2(slopeDyDx * v.dir, 1);
      }

      const wy = y + 0.02;
      const wz = v.laneOffset;
      v.group.position.set(x, wy, wz);
      v.group.rotation.order = 'YXZ';
      v.group.rotation.y = v.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      v.group.rotation.x = -pitchAngle;
      v.group.rotation.z = 0;

      v.collider.minX = x - v.halfLength;
      v.collider.maxX = x + v.halfLength;
      v.collider.minY = wy;
      v.collider.maxY = wy + v.height;
      v.collider.minZ = wz - v.halfWidth;
      v.collider.maxZ = wz + v.halfWidth;
    }
  }

  public update(dt: number, focusPos?: THREE.Vector3) {
    const nsGreen = StreetProps.isSignalGreen('ns');
    const ewGreen = StreetProps.isSignalGreen('ew');
    const hanPassable = this.collisionSystem ? this.collisionSystem.isHanBridgePassable() : true;

    this.activeVehicleColliders.length = 0;

    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (!v.group.visible) continue;

      let targetSpeed = v.baseSpeed;
      let mustStop = false;
      const isNS = this.isNorthSouthRoute(v.route);

      // 1. Traffic Signals & Cầu Sông Hàn 90° Swing Safety Barrier Gating
      if (isNS && (v.route === 'east_road' || v.route === 'west_road') && !nsGreen) {
        // N-S avenues stop only at the pedestrian crosswalk (Z = 22 on East Road) when signal is red;
        // Underpasses at Z = -155, 0, +135 are grade-separated free-flow `gầm chui`!
        const crossZ = v.route === 'east_road' ? 22 : 76;
        const distToCross = (crossZ - v.pos) * v.dir;
        if (distToCross > 6.5 + v.halfLength && distToCross < 13.0 + v.halfLength) {
          mustStop = true;
        }
      } else if (!isNS) {
        // When Cầu Sông Hàn is swung open (90°), stop AI bridge vehicles safely behind the X = ±40m boom gates!
        if (v.route === 'han_bridge' && !hanPassable) {
          const barrierStopX = v.dir > 0 ? -41.5 : 41.5;
          const distToBarrier = (barrierStopX - v.pos) * v.dir;
          if (distToBarrier > v.halfLength && distToBarrier < 12.0 + v.halfLength) {
            mustStop = true;
          }
        } else if (!ewGreen) {
          // Obey inland boulevard intersections at Trần Phú (-152) and Ngô Quyền (+162)
          const crossX = v.dir > 0 ? 162 : -152;
          const distToInland = (crossX - v.pos) * v.dir;
          if (distToInland > 8.5 + v.halfLength && distToInland < 15.0 + v.halfLength) {
            mustStop = true;
          }
        }
      }

      // 2. Maintain Safe Inter-Vehicle Following Distance in the Same Lane
      if (!mustStop) {
        for (let j = 0; j < this.vehicles.length; j++) {
          if (i === j) continue;
          const other = this.vehicles[j];
          if (
            !other.group.visible ||
            other.route !== v.route ||
            other.dir !== v.dir ||
            Math.abs(other.laneOffset - v.laneOffset) > 1.75
          ) {
            continue;
          }
          const gap = (other.pos - v.pos) * v.dir;
          const minGap = v.halfLength + other.halfLength + 3.5;
          if (gap > 0 && gap < minGap) {
            if (gap < minGap * 0.72) {
              mustStop = true;
              break;
            } else {
              targetSpeed = Math.min(targetSpeed, other.currentSpeed * 0.85);
            }
          }
        }
      }

      // 3. Yield Smoothly When Player or Scooter Steps Into Vehicle Path (same elevation layer!)
      if (!mustStop && focusPos) {
        const vx = v.group.position.x;
        const vy = v.group.position.y;
        const vz = v.group.position.z;
        if (Math.abs(focusPos.y - vy) < 2.2) {
          const dx = focusPos.x - vx;
          const dz = focusPos.z - vz;
          const fwdX = isNS ? 0 : v.dir;
          const fwdZ = isNS ? v.dir : 0;
          const fwdDist = dx * fwdX + dz * fwdZ;
          const latDist = Math.abs(dx * fwdZ - dz * fwdX);
          if (
            fwdDist > v.halfLength * 0.45 &&
            fwdDist < v.halfLength + 5.8 &&
            latDist < v.halfWidth + 1.45
          ) {
            mustStop = true;
          }
        }
      }

      const desiredSpeed = mustStop ? 0 : targetSpeed;
      v.currentSpeed = THREE.MathUtils.damp(
        v.currentSpeed,
        desiredSpeed,
        mustStop ? 8.5 : 3.6,
        dt
      );

      v.pos += v.dir * v.currentSpeed * dt;

      // Continuous corridor wrapping far outside camera sightlines
      if (v.route === 'dragon_bridge') {
        if (v.dir > 0 && v.pos > 242) v.pos = -202;
        if (v.dir < 0 && v.pos < -202) v.pos = 242;
      } else if (v.route === 'han_bridge') {
        if (v.dir > 0 && v.pos > 238) v.pos = -202;
        if (v.dir < 0 && v.pos < -202) v.pos = 238;
      } else if (v.route === 'tran_thi_ly_bridge') {
        if (v.dir > 0 && v.pos > 234) v.pos = -202;
        if (v.dir < 0 && v.pos < -202) v.pos = 234;
      } else {
        if (v.dir > 0 && v.pos > 188) v.pos = -184;
        if (v.dir < 0 && v.pos < -184) v.pos = 188;
      }

      this.applyVehicleTransform(v, dt);

      if (v.kind !== 'bicycle') {
        this.activeVehicleColliders.push(v.collider);
      }
    }

    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i];
      if (!p.group.visible) continue;
      p.z += p.dir * p.speed * dt;
      if (p.z > p.maxZ) {
        p.z = p.maxZ;
        p.dir = -1;
        p.group.rotation.y = Math.PI;
      } else if (p.z < p.minZ) {
        p.z = p.minZ;
        p.dir = 1;
        p.group.rotation.y = 0;
      }

      p.phase += dt * p.speed * 4.8;
      const swing = Math.sin(p.phase) * 0.46;
      p.leftLeg.rotation.x = swing;
      p.rightLeg.rotation.x = -swing;
      p.leftArm.rotation.x = -swing * 0.68;
      p.rightArm.rotation.x = swing * 0.68;

      p.group.position.set(p.x, 3.16 + Math.abs(Math.sin(p.phase)) * 0.022, p.z);
    }
  }

  public getDynamicVehicleColliders(): BoxCollider[] {
    return this.activeVehicleColliders;
  }

  public getColliders(): BoxCollider[] {
    return [];
  }

  public setNightMode(isNight: boolean, _intensity: number) {
    this.headlightMat.emissiveIntensity = isNight ? 2.6 : 0.75;
    this.taillightMat.emissiveIntensity = isNight ? 2.2 : 0.85;
    this.taxiSignMat.emissiveIntensity = isNight ? 1.9 : 0.55;
    this.busInteriorMat.emissiveIntensity = isNight ? 1.25 : 0.55;
  }

  public dispose() {}
}
