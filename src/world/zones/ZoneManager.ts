/**
 * ZoneManager V2.0: Modular city zone coordinator with 4-tier distance LOD streaming
 * Registers and updates all interconnected Đà Nẵng districts across all 3 Han River bridges:
 * Cầu Quay Sông Hàn (Z=+135), Cầu Rồng (Z=0), and Cầu Trần Thị Lý (Z=-155),
 * from Phố Chợ Hàn & Trần Phú to Đại Lộ Võ Văn Kiệt & Bãi Biển Mỹ Khê.
 */
import * as THREE from 'three';
import { CityZone } from './CityZone';
import { DragonBridgeZone } from './DragonBridgeZone';
import { HanRiverBridgeZone } from './HanRiverBridgeZone';
import { TranThiLyBridgeZone } from './TranThiLyBridgeZone';
import { WestBankZone } from './WestBankZone';
import { HanMarketZone } from './HanMarketZone';
import { RiversideParkZone } from './RiversideParkZone';
import { EastBankZone } from './EastBankZone';
import { MyKheBeachZone } from './MyKheBeachZone';
import { UrbanLifeZone } from './UrbanLifeZone';
import { CollisionSystem } from '../CollisionSystem';
import { GraphicsQuality } from '../../types/game';

const CORE_SKYLINE_ZONES = new Set<string>([
  'zone_dragon_bridge',
  'zone_han_river_bridge',
  'zone_tran_thi_ly_bridge',
  'zone_riverside_park',
  'zone_west_bank',
  'zone_east_bank',
  'zone_urban_life',
]);

export class ZoneManager {
  private zones: Map<string, CityZone> = new Map();
  private scene: THREE.Scene;
  private collisionSystem: CollisionSystem;
  private activeCullRadius: number = 540;

  constructor(scene: THREE.Scene, collisionSystem: CollisionSystem) {
    this.scene = scene;
    this.collisionSystem = collisionSystem;

    // Register all interconnected Đà Nẵng City-to-Sea Open World Zones (including all 3 iconic bridges)
    this.registerZone(new DragonBridgeZone());
    this.registerZone(new HanRiverBridgeZone(this.collisionSystem));
    this.registerZone(new TranThiLyBridgeZone());
    this.registerZone(new WestBankZone());
    this.registerZone(new HanMarketZone());
    this.registerZone(new RiversideParkZone());
    this.registerZone(new EastBankZone());
    this.registerZone(new MyKheBeachZone());
    this.registerZone(new UrbanLifeZone(this.collisionSystem));
  }

  public registerZone(zone: CityZone) {
    zone.init();
    this.zones.set(zone.id, zone);
    this.scene.add(zone.mesh);

    // Register zone colliders into CollisionSystem
    const colliders = zone.getColliders();
    colliders.forEach((box) => this.collisionSystem.addObstacle(box));
  }

  public setGraphicsQuality(quality: GraphicsQuality) {
    this.activeCullRadius =
      quality === 'low'
        ? 240
        : quality === 'medium'
          ? 360
          : quality === 'high'
            ? 540
            : Infinity;

    const urbanLife = this.zones.get('zone_urban_life') as UrbanLifeZone | undefined;
    urbanLife?.setTrafficDensity(quality);
  }

  public update(dt: number, focusPos?: THREE.Vector3) {
    const cullR = this.activeCullRadius;
    this.zones.forEach((zone) => {
      if (focusPos && cullR < Infinity && !CORE_SKYLINE_ZONES.has(zone.id)) {
        const b = zone.bounds;
        const clampedX = Math.max(b.minX, Math.min(b.maxX, focusPos.x));
        const clampedZ = Math.max(b.minZ, Math.min(b.maxZ, focusPos.z));
        const dx = focusPos.x - clampedX;
        const dz = focusPos.z - clampedZ;
        zone.mesh.visible = dx * dx + dz * dz <= cullR * cullR;
      } else if (!zone.mesh.visible) {
        zone.mesh.visible = true;
      }

      if (zone.mesh.visible) {
        zone.update(dt, focusPos);
      }
    });

    const urbanLife = this.zones.get('zone_urban_life') as UrbanLifeZone | undefined;
    if (urbanLife) {
      this.collisionSystem.setDynamicObstacles(urbanLife.getDynamicVehicleColliders());
    }
  }

  public setNightMode(isNight: boolean, intensity: number) {
    this.zones.forEach((zone) => {
      zone.setNightMode(isNight, intensity);
    });
  }

  public getZone(id: string): CityZone | undefined {
    return this.zones.get(id);
  }

  public getAllZones(): CityZone[] {
    return Array.from(this.zones.values());
  }

  public dispose() {
    this.zones.forEach((zone) => {
      this.scene.remove(zone.mesh);
      zone.dispose();
    });
    this.zones.clear();
  }
}
