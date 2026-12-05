/**
 * RiversideParkZone: Han River Waterfront & Non Nuoc Sculpture Park
 * Features water body, embankments, marble statues, palm groves, promenade, and cruise boats.
 */
import * as THREE from 'three';
import { CityZone, ZoneBounds } from './CityZone';
import { BoxCollider } from '../CollisionSystem';
import { HanRiver } from '../landmarks/HanRiver';
import { RiversidePark } from '../landmarks/RiversidePark';

export class RiversideParkZone implements CityZone {
  public readonly id = 'zone_riverside_park';
  public readonly name = 'Phân Vùng Công Viên Ven Sông Hàn';
  public readonly bounds: ZoneBounds = { minX: -65, maxX: 35, minZ: -130, maxZ: 130 };
  public readonly mesh: THREE.Group;

  private hanRiver: HanRiver;
  private riversidePark: RiversidePark;
  private colliders: BoxCollider[] = [];

  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.name = 'RiversideParkZone';
    this.hanRiver = new HanRiver();
    this.riversidePark = new RiversidePark();
    this.mesh.add(this.hanRiver.mesh);
    this.mesh.add(this.riversidePark.mesh);
  }

  public init() {
    // Non Nuoc Sculpture Pedestals as solid obstacles
    this.colliders.push({
      minX: -50,
      maxX: -46,
      minZ: 28,
      maxZ: 32,
      minY: 3.0,
      maxY: 7.0,
      name: 'SculpturePedestal_North',
    });
    this.colliders.push({
      minX: -50,
      maxX: -46,
      minZ: -32,
      maxZ: -28,
      minY: 3.0,
      maxY: 7.0,
      name: 'SculpturePedestal_South',
    });
  }

  public update(dt: number) {
    this.hanRiver.update(dt);
  }

  public getColliders(): BoxCollider[] {
    return this.colliders;
  }

  public setNightMode(isNight: boolean, intensity: number) {
    this.hanRiver.setNightMode(isNight, intensity);
  }

  public dispose() {}
}
