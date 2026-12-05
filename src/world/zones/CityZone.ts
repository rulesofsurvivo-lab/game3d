/**
 * CityZone: Abstract interface for independent city zones in REAL WORLD
 * Enables modular expansion of districts, cities, and countries without touching core engine logic.
 */
import * as THREE from 'three';
import { BoxCollider } from '../CollisionSystem';

export interface ZoneBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CityZone {
  readonly id: string;
  readonly name: string;
  readonly bounds: ZoneBounds;
  readonly mesh: THREE.Group;

  init(): void;
  update(dt: number, focusPos?: THREE.Vector3): void;
  getColliders(): BoxCollider[];
  setNightMode(isNight: boolean, intensity: number): void;
  dispose(): void;
}
