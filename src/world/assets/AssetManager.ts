/**
 * AssetManager: Urban Asset Coordinator
 * Provides runtime GLB loading, caching, and replacement for city buildings and props.
 * Allows replacing procedural structures with high-fidelity custom GLB files dynamically.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { AssetSlot, URBAN_ASSET_MANIFEST } from './AssetManifest';

export class AssetManager {
  private static instance: AssetManager;
  private manifest: AssetSlot[] = [];
  private loader: GLTFLoader;
  private loadedGlbCache: Map<string, THREE.Group> = new Map();
  private listeners: Set<() => void> = new Set();

  private constructor() {
    this.manifest = [...URBAN_ASSET_MANIFEST];
    this.loader = new GLTFLoader();
  }

  public static getInstance(): AssetManager {
    if (!AssetManager.instance) {
      AssetManager.instance = new AssetManager();
    }
    return AssetManager.instance;
  }

  public getManifest(): ReadonlyArray<AssetSlot> {
    return this.manifest;
  }

  public getSlot(id: string): AssetSlot | undefined {
    return this.manifest.find((s) => s.id === id);
  }

  /**
   * Load and assign a custom GLB model to an urban slot
   */
  public async loadSlotGLB(
    slotId: string,
    source: string
  ): Promise<{ success: boolean; error?: string }> {
    const slot = this.manifest.find((s) => s.id === slotId);
    if (!slot) {
      return { success: false, error: 'Không tìm thấy slot tài nguyên' };
    }

    return new Promise((resolve) => {
      this.loader.load(
        source,
        (gltf) => {
          try {
            const root = gltf.scene;
            // Enable shadows
            root.traverse((child) => {
              if (child instanceof THREE.Mesh) {
                child.castShadow = true;
                child.receiveShadow = true;
              }
            });

            this.loadedGlbCache.set(slotId, root);
            slot.status = 'glb_loaded';
            slot.customGlbSource = source;
            this.notifyListeners();
            resolve({ success: true });
          } catch (err: unknown) {
            resolve({ success: false, error: (err as Error).message });
          }
        },
        undefined,
        (err) => {
          resolve({ success: false, error: (err as ErrorEvent)?.message || 'Lỗi tải GLB' });
        }
      );
    });
  }

  public getLoadedModel(slotId: string): THREE.Group | undefined {
    const cached = this.loadedGlbCache.get(slotId);
    return cached ? cached.clone() : undefined;
  }

  public subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private notifyListeners() {
    this.listeners.forEach((cb) => cb());
  }
}
