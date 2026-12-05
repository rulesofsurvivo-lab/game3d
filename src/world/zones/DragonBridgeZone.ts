/**
 * DragonBridgeZone V3.0: Expanded Grade-Separated Cầu Rồng Corridor (X = -126m..+126m, Z = -16m..+16m)
 * Includes street signs at the inland approach ramp entries & riverside spiral staircase plazas.
 */
import * as THREE from 'three';
import { CityZone, ZoneBounds } from './CityZone';
import { BoxCollider } from '../CollisionSystem';
import { DragonBridge, DragonShowMode } from '../landmarks/DragonBridge';
import { StreetProps } from '../props/StreetProps';

export class DragonBridgeZone implements CityZone {
  public readonly id = 'zone_dragon_bridge';
  public readonly name = 'Phân Vùng Cầu Rồng Đà Nẵng';
  public readonly bounds: ZoneBounds = { minX: -126, maxX: 126, minZ: -16, maxZ: 16 };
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
    const streetProps = new StreetProps();
    // Approach ramp entry signs & pedestrian spiral staircase directional signs
    streetProps.createStreetNameSign(-124.5, 3.05, 9.6, 'LÊN CẦU RỒNG - 666M', Math.PI);
    streetProps.createStreetNameSign(124.5, 3.05, -9.6, 'CẦU RỒNG - VÕ VĂN KIỆT', 0);
    streetProps.createStreetNameSign(62.2, 3.16, 13.8, 'THANG XOẮN LÊN CẦU RỒNG', -Math.PI * 0.5);
    streetProps.createStreetNameSign(-62.2, 3.16, -13.8, 'THANG XOẮN LÊN CẦU RỒNG', Math.PI * 0.5);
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
