/**
 * DragonBridgeZone: The iconic Cầu Rồng (Dragon Bridge) of Da Nang
 * Spanning the Han River with parabolic roadway, undulating golden dragon spine,
 * sculpted dragon head, lotus tail, concrete river piers, and night LED strips.
 */
import * as THREE from 'three';
import { CityZone, ZoneBounds } from './CityZone';
import { BoxCollider } from '../CollisionSystem';
import { DragonBridge, DragonShowMode } from '../landmarks/DragonBridge';
import { StreetProps } from '../props/StreetProps';

export class DragonBridgeZone implements CityZone {
  public readonly id = 'zone_dragon_bridge';
  public readonly name = 'Phân Vùng Cầu Rồng Đà Nẵng';
  public readonly bounds: ZoneBounds = { minX: -72, maxX: 72, minZ: -14, maxZ: 14 };
  public readonly mesh: THREE.Group;

  private bridgeModel: DragonBridge;
  private colliders: BoxCollider[] = [];

  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.name = 'DragonBridgeZone';
    this.bridgeModel = new DragonBridge();
    this.mesh.add(this.bridgeModel.mesh);
  }

  public init() {
    // Street Signs placed cleanly on sidewalk corners outside Bạch Đằng & Trần Hưng Đạo roadways
    const streetProps = new StreetProps();
    streetProps.createStreetNameSign(-70.2, 3.16, 9.4, 'CẦU RỒNG - 666M', Math.PI);
    streetProps.createStreetNameSign(70.2, 3.16, -9.4, 'CẦU RỒNG ĐÀ NẴNG', 0);
    this.mesh.add(streetProps.mesh);
  }

  public triggerDragonShow(mode: DragonShowMode) {
    this.bridgeModel.triggerShow(mode, 6.5);
  }

  public update(dt: number) {
    this.bridgeModel.update(dt);
  }

  public getColliders(): BoxCollider[] {
    return this.colliders;
  }

  public setNightMode(isNight: boolean, intensity: number) {
    this.bridgeModel.setNightMode(isNight, intensity);
  }

  public dispose() {}
}
