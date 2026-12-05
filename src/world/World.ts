/**
 * World V2.0: Coordinates the complete expanded 3D Đà Nẵng Open-World environment
 * Integrates ZoneManager (with 4-tier LOD streaming), CollisionSystem, Dynamic Weather + Rain + Live HDRI Reflections,
 * Wind-Swaying Tropical Foliage, and a player-following Directional Shadow Rig.
 */
import * as THREE from 'three';
import { CollisionSystem } from './CollisionSystem';
import { Weather } from './Weather';
import { ZoneManager } from './zones/ZoneManager';
import { AssetManager } from './assets/AssetManager';
import { TextureGenerator } from './textures/TextureGenerator';
import { GraphicsQuality, WeatherCondition } from '../types/game';
import { DragonBridgeZone } from './zones/DragonBridgeZone';
import { HanRiverBridgeZone } from './zones/HanRiverBridgeZone';
import { DragonShowMode } from './landmarks/DragonBridge';
import { StreetProps } from './props/StreetProps';

export class World {
  public scene: THREE.Scene;
  public collisionSystem: CollisionSystem;
  public weather: Weather;
  public zoneManager: ZoneManager;
  public assetManager: AssetManager;

  private dirLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private isSoftwareGl: boolean;

  constructor(renderer: THREE.WebGLRenderer, isSoftwareGl: boolean) {
    this.scene = new THREE.Scene();
    this.isSoftwareGl = isSoftwareGl;
    this.collisionSystem = new CollisionSystem();
    this.assetManager = AssetManager.getInstance();

    // Configure hardware max anisotropic filtering on all procedural PBR textures
    TextureGenerator.setMaxAnisotropy(renderer.capabilities.getMaxAnisotropy());

    // 1. Balanced Twilight Horizon Fog across expanded Đà Nẵng city-to-sea basin (zero orange wash!)
    this.scene.fog = new THREE.Fog(0x4f5670, 185, 680);

    // 2. Balanced 3-Point Outdoor PBR Lighting Rig (<= 3 shadow casters: 1 main sun shadow caster)
    this.hemiLight = new THREE.HemisphereLight(0x7c8eb8, 0x1e293b, 0.92);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xffae42, 2.65);
    this.dirLight.castShadow = !isSoftwareGl;
    if (this.dirLight.castShadow) {
      this.dirLight.shadow.mapSize.width = 2048;
      this.dirLight.shadow.mapSize.height = 2048;
      this.dirLight.shadow.camera.near = 8;
      this.dirLight.shadow.camera.far = 320;
      const d = 104;
      this.dirLight.shadow.camera.left = -d;
      this.dirLight.shadow.camera.right = d;
      this.dirLight.shadow.camera.top = d;
      this.dirLight.shadow.camera.bottom = -d;
      this.dirLight.shadow.bias = -0.00035;
      this.dirLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    // Subtle cool coastal rim light from East Sea direction
    this.rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.5);
    this.rimLight.position.set(160, 56, 48);
    this.scene.add(this.rimLight);

    // 3. High-Fidelity PBR Textured City Landscape Subbase (540x520m covering West Downtown to Coastal Boulevard)
    const grassSet = TextureGenerator.clonePBRSet(TextureGenerator.getLawnGrassPBRSet(), 46, 46);
    const baseGroundGeo = new THREE.PlaneGeometry(540, 520);
    baseGroundGeo.rotateX(-Math.PI / 2);
    const baseGroundMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: grassSet.map,
        normalMap: grassSet.normalMap,
        aoMap: grassSet.aoMap,
        aoMapIntensity: 0.5,
        roughness: 0.88,
      }),
      0.85,
      0.6
    );
    const baseGround = new THREE.Mesh(baseGroundGeo, baseGroundMat);
    baseGround.position.set(6, 2.95, 10);
    baseGround.receiveShadow = true;
    this.scene.add(baseGround);

    // 4. Initialize Modular Zone Architecture
    this.zoneManager = new ZoneManager(this.scene, this.collisionSystem);

    // 5. Dynamic Weather, Rain & Live Atmospheric HDRI Environment Map
    this.weather = new Weather(renderer, this.scene, this.dirLight, this.hemiLight);
    this.updateNightMode();
  }

  public setGraphicsQuality(quality: GraphicsQuality) {
    TextureGenerator.setGraphicsQuality(quality);
    this.weather.setGraphicsQuality(quality);
    this.zoneManager.setGraphicsQuality(quality);

    if (!this.isSoftwareGl) {
      this.dirLight.castShadow = quality !== 'low';
      const targetShadowSize =
        quality === 'ultra' ? 3072 : quality === 'high' ? 2048 : 1024;
      if (
        this.dirLight.castShadow &&
        this.dirLight.shadow.mapSize.width !== targetShadowSize
      ) {
        this.dirLight.shadow.mapSize.set(targetShadowSize, targetShadowSize);
        if (this.dirLight.shadow.map) {
          this.dirLight.shadow.map.dispose();
          this.dirLight.shadow.map = null;
        }
      }
    }
  }

  public setWeatherCondition(condition: WeatherCondition) {
    this.weather.setWeatherCondition(condition);
    this.updateNightMode();
  }

  public triggerDragonShow(mode: DragonShowMode) {
    const bridgeZone = this.zoneManager.getZone('zone_dragon_bridge') as DragonBridgeZone | undefined;
    bridgeZone?.triggerDragonShow(mode);
  }

  public toggleHanBridgeSwing(): boolean {
    const hanBridge = this.zoneManager.getZone('zone_han_river_bridge') as
      | HanRiverBridgeZone
      | undefined;
    return hanBridge ? hanBridge.toggleSwing() : false;
  }

  public isHanBridgeSwung(): boolean {
    const hanBridge = this.zoneManager.getZone('zone_han_river_bridge') as
      | HanRiverBridgeZone
      | undefined;
    return hanBridge ? hanBridge.isSwungOpen() : false;
  }

  public getHanBridgeAngleDeg(): number {
    const hanBridge = this.zoneManager.getZone('zone_han_river_bridge') as
      | HanRiverBridgeZone
      | undefined;
    return hanBridge ? hanBridge.getSwingAngleDeg() : 0;
  }

  public updateNightMode() {
    const settings = this.weather.getSettings();
    const isNight =
      settings.timeOfDay === 'night' ||
      settings.timeOfDay === 'sunset' ||
      settings.weatherCondition === 'rain';
    this.rimLight.intensity = settings.timeOfDay === 'night' ? 0.35 : 0.52;
    this.zoneManager.setNightMode(isNight, settings.dragonLightIntensity);
  }

  public update(dt: number, focusPos?: THREE.Vector3) {
    if (focusPos && this.dirLight.castShadow) {
      // Snap shadow camera target to 4m grid increments around player to eliminate shadow-edge swimming
      const snapX = Math.round(focusPos.x * 0.25) * 4;
      const snapZ = Math.round(focusPos.z * 0.25) * 4;
      this.dirLight.target.position.set(snapX, 3.0, snapZ);
      this.dirLight.position.set(
        snapX + this.weather.sunOffset.x,
        3.0 + this.weather.sunOffset.y,
        snapZ + this.weather.sunOffset.z
      );
      this.dirLight.target.updateMatrixWorld();
    }

    StreetProps.updateWind(dt);
    this.weather.update(dt, focusPos);
    this.zoneManager.update(dt, focusPos);
  }
}
