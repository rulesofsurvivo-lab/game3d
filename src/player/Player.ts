/**
 * Player V2.0: Central 3D protagonist entity.
 * Boots instantly into the sculpted skeletal "Lữ Khách Trẻ Đà Nẵng (Streetwear 3D)"
 * (two-tone charcoal/grey hoodie, crossbody sling bag, cargo pants, white sneakers)
 * while supporting 1-click GLB presets (Michelle, Xbot, Soldier) and custom .GLB uploads.
 */
import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { SkinnedHumanoid } from './SkinnedHumanoid';
import { CharacterAction, CharacterAnimation } from './CharacterAnimation';

export interface CharacterPreset {
  id: string;
  name: string;
  subtitle: string;
  primaryUrl?: string;
  fallbackUrl?: string;
  locomotionPackUrl?: string;
  facingOffsetY?: number;
}

export const CHARACTER_PRESETS: CharacterPreset[] = [
  {
    id: 'skinned_danang_explorer',
    name: 'Lữ Khách Trẻ Đà Nẵng (Streetwear 3D)',
    subtitle: 'Áo hoodie xám đen, túi đeo chéo, quần cargo & giày sneaker trắng',
  },
  {
    id: 'glb_michelle_tourist',
    name: 'Du Khách Trẻ Đà Nẵng (Casual 3D GLB)',
    subtitle: 'Trang phục dạo phố năng động · Khung xương Mixamo',
    primaryUrl: 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r166/examples/models/gltf/Michelle.glb',
    fallbackUrl: 'https://threejs.org/examples/models/gltf/Michelle.glb',
    locomotionPackUrl: 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r166/examples/models/gltf/Xbot.glb',
    facingOffsetY: 0,
  },
  {
    id: 'glb_xbot_athlete',
    name: 'Vận Động Viên Đường Phố (Xbot 3D GLB)',
    subtitle: 'Mô hình khớp chuyển động thể thao mượt mà (7 clip)',
    primaryUrl: 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r166/examples/models/gltf/Xbot.glb',
    fallbackUrl: 'https://threejs.org/examples/models/gltf/Xbot.glb',
    facingOffsetY: 0,
  },
  {
    id: 'glb_soldier_human',
    name: 'Đặc Nhiệm Đô Thị (Soldier 3D GLB)',
    subtitle: 'Mô hình chiến thuật có xương Idle · Walk · Run',
    primaryUrl: 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r166/examples/models/gltf/Soldier.glb',
    fallbackUrl: 'https://threejs.org/examples/models/gltf/Soldier.glb',
    facingOffsetY: Math.PI,
  },
];

interface CachedRigBones {
  hips?: THREE.Bone;
  spine?: THREE.Bone;
  leftUpLeg?: THREE.Bone;
  leftLeg?: THREE.Bone;
  leftFoot?: THREE.Bone;
  rightUpLeg?: THREE.Bone;
  rightLeg?: THREE.Bone;
  rightFoot?: THREE.Bone;
  leftArm?: THREE.Bone;
  leftForeArm?: THREE.Bone;
  leftHand?: THREE.Bone;
  rightArm?: THREE.Bone;
  rightForeArm?: THREE.Bone;
  rightHand?: THREE.Bone;
}

export class Player {
  public mesh: THREE.Group;
  private skinnedAvatar: SkinnedHumanoid;
  private customGlbWrapper: THREE.Group | null = null;
  private animationController: CharacterAnimation;

  private activeModelType: 'skinned' | 'glb' = 'skinned';
  private activePresetId: string = 'skinned_danang_explorer';
  private modelName: string = 'Lữ Khách Trẻ Đà Nẵng (Streetwear 3D)';
  public isModelLoading: boolean = false;

  private rigBones: CachedRigBones = {};
  private glbBaseY: number = 0;

  private readonly _boneWorldPos = new THREE.Vector3();
  private readonly _childWorldPos = new THREE.Vector3();
  private readonly _currDir = new THREE.Vector3();
  private readonly _targetDir = new THREE.Vector3();
  private readonly _playerQuat = new THREE.Quaternion();
  private readonly _boneWorldQuat = new THREE.Quaternion();
  private readonly _parentWorldQuat = new THREE.Quaternion();
  private readonly _deltaQuat = new THREE.Quaternion();

  private cachedMixamoClips: THREE.AnimationClip[] | null = null;

  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.name = 'PlayerRoot';

    // Default V2.0 protagonist: Young Đà Nẵng Streetwear Explorer (instant zero-404 rigged SkinnedMesh!)
    this.skinnedAvatar = new SkinnedHumanoid();
    this.mesh.add(this.skinnedAvatar.mesh);

    this.animationController = new CharacterAnimation();
  }

  private loadGLTFAsync(url: string): Promise<GLTF> {
    const loader = new GLTFLoader();
    return new Promise((resolve, reject) => {
      loader.load(url, resolve, undefined, reject);
    });
  }

  private retargetMixamoClips(
    targetRoot: THREE.Object3D,
    sourceClips: THREE.AnimationClip[]
  ): THREE.AnimationClip[] {
    const boneMap = new Map<string, string>();
    targetRoot.traverse((obj) => {
      if ((obj as THREE.Bone).isBone) {
        const clean = obj.name
          .replace(/^mixamorig:?/i, '')
          .replace(/[^a-z0-9]/gi, '')
          .toLowerCase();
        boneMap.set(clean, obj.name);
      }
    });

    const retargeted: THREE.AnimationClip[] = [];
    for (const clip of sourceClips) {
      const tracks: THREE.KeyframeTrack[] = [];
      for (const track of clip.tracks) {
        if (!track.name.endsWith('.quaternion')) continue;
        const dotIdx = track.name.lastIndexOf('.');
        const rawNodeName = track.name.slice(0, dotIdx);
        const cleanKey = rawNodeName
          .replace(/^mixamorig:?/i, '')
          .replace(/[^a-z0-9]/gi, '')
          .toLowerCase();
        const mappedBoneName = boneMap.get(cleanKey);
        if (mappedBoneName) {
          const clonedTrack = track.clone();
          clonedTrack.name = `${mappedBoneName}.quaternion`;
          tracks.push(clonedTrack);
        }
      }
      if (tracks.length >= 6) {
        retargeted.push(new THREE.AnimationClip(clip.name, clip.duration, tracks));
      }
    }
    return retargeted;
  }

  public async loadPreset(
    presetId: string
  ): Promise<{ success: boolean; animationCount: number; animationNames: string[]; error?: string }> {
    const preset = CHARACTER_PRESETS.find((p) => p.id === presetId);
    if (!preset) {
      return {
        success: false,
        animationCount: 0,
        animationNames: [],
        error: 'Không tìm thấy mẫu nhân vật',
      };
    }

    if (!preset.primaryUrl) {
      this.resetToSkinned();
      return {
        success: true,
        animationCount: 5,
        animationNames: ['Idle', 'Walk', 'Run', 'Jump', 'ScooterRide'],
      };
    }

    this.isModelLoading = true;
    try {
      let gltf: GLTF;
      try {
        gltf = await this.loadGLTFAsync(preset.primaryUrl);
      } catch {
        if (preset.fallbackUrl) {
          gltf = await this.loadGLTFAsync(preset.fallbackUrl);
        } else {
          throw new Error('Không thể kết nối tải mô hình 3D GLB');
        }
      }

      let clips = gltf.animations || [];

      if (preset.locomotionPackUrl) {
        try {
          if (!this.cachedMixamoClips) {
            const pack = await this.loadGLTFAsync(preset.locomotionPackUrl);
            this.cachedMixamoClips = pack.animations;
          }
          if (this.cachedMixamoClips) {
            const retargeted = this.retargetMixamoClips(gltf.scene, this.cachedMixamoClips);
            if (retargeted.length > 0) {
              clips = [...retargeted, ...clips];
            }
          }
        } catch {
          // Keep embedded clips if locomotion pack couldn't be fetched
        }
      }

      const applied = this.applyLoadedGLTF(
        gltf.scene,
        clips,
        preset.name,
        preset.facingOffsetY ?? 0
      );
      this.activePresetId = preset.id;
      this.isModelLoading = false;
      return applied;
    } catch (err: unknown) {
      this.isModelLoading = false;
      return {
        success: false,
        animationCount: 0,
        animationNames: [],
        error: (err as Error)?.message || 'Không thể tải mô hình GLB',
      };
    }
  }

  public async loadGLB(
    source: string,
    displayName: string = 'Mô hình GLB tùy chỉnh',
    facingOffsetY: number = 0
  ): Promise<{ success: boolean; animationCount: number; animationNames: string[]; error?: string }> {
    this.isModelLoading = true;
    try {
      const gltf = await this.loadGLTFAsync(source);
      const result = this.applyLoadedGLTF(
        gltf.scene,
        gltf.animations || [],
        displayName,
        facingOffsetY
      );
      this.activePresetId = 'custom_glb';
      this.isModelLoading = false;
      return result;
    } catch (err: unknown) {
      this.isModelLoading = false;
      return {
        success: false,
        animationCount: 0,
        animationNames: [],
        error: (err as Error)?.message || 'Không thể tải tệp GLB',
      };
    }
  }

  private disposeCustomGLB() {
    if (this.customGlbWrapper) {
      this.mesh.remove(this.customGlbWrapper);
      this.customGlbWrapper.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else if (child.material) {
            child.material.dispose();
          }
        }
      });
      this.customGlbWrapper = null;
    }
    this.rigBones = {};
  }

  private applyLoadedGLTF(
    model: THREE.Group,
    clips: THREE.AnimationClip[],
    displayName: string,
    facingOffsetY: number
  ): { success: boolean; animationCount: number; animationNames: string[] } {
    this.disposeCustomGLB();

    const wrapper = new THREE.Group();
    wrapper.name = 'CustomGLBWrapper';

    model.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        child.frustumCulled = false;
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const m of mats) {
          if (m && 'envMapIntensity' in m) {
            (m as THREE.MeshStandardMaterial).envMapIntensity = 0.85;
          }
        }
      }
    });

    model.updateMatrixWorld(true);
    const bbox = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    bbox.getSize(size);

    const targetHeight = 1.78;
    const currentHeight = size.y > 0.1 ? size.y : 1.0;
    const scale = targetHeight / currentHeight;
    model.scale.setScalar(scale);
    model.rotation.y = facingOffsetY;

    model.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(model);
    const center = new THREE.Vector3();
    scaledBox.getCenter(center);
    model.position.set(-center.x, -scaledBox.min.y, -center.z);

    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 64;
    shadowCanvas.height = 64;
    const sCtx = shadowCanvas.getContext('2d')!;
    const grad = sCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, 'rgba(0,0,0,0.45)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 64, 64);
    const shadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.9),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(shadowCanvas),
        transparent: true,
        depthWrite: false,
      })
    );
    shadowMesh.name = 'GLBContactShadow';
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.025;
    wrapper.add(shadowMesh);

    wrapper.add(model);
    this.glbBaseY = 0;

    this.cacheGLBRigBones(model);

    if (clips.length > 0) {
      this.animationController.bindGLTFRig(model, clips);
    } else {
      this.animationController.dispose();
    }

    this.skinnedAvatar.mesh.visible = false;
    this.mesh.add(wrapper);
    this.customGlbWrapper = wrapper;
    this.activeModelType = 'glb';
    this.modelName = displayName;

    return {
      success: true,
      animationCount: this.animationController.clipNames.length,
      animationNames: this.animationController.clipNames,
    };
  }

  private cacheGLBRigBones(root: THREE.Object3D) {
    const bones: THREE.Bone[] = [];
    root.traverse((obj) => {
      if ((obj as THREE.Bone).isBone) {
        bones.push(obj as THREE.Bone);
      }
    });

    const pick = (include: RegExp, exclude?: RegExp) =>
      bones.find((b) => include.test(b.name) && (!exclude || !exclude.test(b.name)));

    this.rigBones = {
      hips: pick(/hips|pelvis/i),
      spine: pick(/spine1|spine/i),
      leftUpLeg: pick(/leftupleg|l_thigh|thigh_l|upleg_l/i),
      leftLeg: pick(/leftleg|l_calf|calf_l|shin_l/i, /upleg|foot|toe/i),
      leftFoot: pick(/leftfoot|l_foot|foot_l/i, /toe/i),
      rightUpLeg: pick(/rightupleg|r_thigh|thigh_r|upleg_r/i),
      rightLeg: pick(/rightleg|r_calf|calf_r|shin_r/i, /upleg|foot|toe/i),
      rightFoot: pick(/rightfoot|r_foot|foot_r/i, /toe/i),
      leftArm: pick(/leftarm|l_upperarm|upperarm_l/i, /forearm|shoulder|hand/i),
      leftForeArm: pick(/leftforearm|l_forearm|forearm_l|lowerarm_l/i, /hand/i),
      leftHand: pick(/lefthand|l_hand|hand_l/i, /thumb|index|middle|ring|pinky/i),
      rightArm: pick(/rightarm|r_upperarm|upperarm_r/i, /forearm|shoulder|hand/i),
      rightForeArm: pick(/rightforearm|r_forearm|forearm_r|lowerarm_r/i, /hand/i),
      rightHand: pick(/righthand|r_hand|hand_r/i, /thumb|index|middle|ring|pinky/i),
    };
  }

  private aimBoneInPlayerSpace(
    bone: THREE.Bone | undefined,
    childBone: THREE.Bone | undefined,
    px: number,
    py: number,
    pz: number
  ) {
    if (!bone || !childBone || !bone.parent) return;

    bone.updateWorldMatrix(true, false);
    childBone.updateWorldMatrix(false, false);

    bone.getWorldPosition(this._boneWorldPos);
    childBone.getWorldPosition(this._childWorldPos);

    this._currDir.subVectors(this._childWorldPos, this._boneWorldPos);
    if (this._currDir.lengthSq() < 1e-6) return;
    this._currDir.normalize();

    this.mesh.getWorldQuaternion(this._playerQuat);
    this._targetDir.set(px, py, pz).normalize().applyQuaternion(this._playerQuat);

    this._deltaQuat.setFromUnitVectors(this._currDir, this._targetDir);
    bone.getWorldQuaternion(this._boneWorldQuat);
    bone.parent.getWorldQuaternion(this._parentWorldQuat);

    this._boneWorldQuat.premultiply(this._deltaQuat);
    this._parentWorldQuat.invert();
    bone.quaternion.copy(this._parentWorldQuat.multiply(this._boneWorldQuat));
    bone.updateMatrixWorld(true);
  }

  private applyGLBRidingPose(steerAngle: number) {
    if (!this.customGlbWrapper) return;
    this.customGlbWrapper.position.set(0, -0.14, -0.12);
    const shadow = this.customGlbWrapper.getObjectByName('GLBContactShadow');
    if (shadow) shadow.visible = false;

    const b = this.rigBones;
    this.aimBoneInPlayerSpace(b.leftUpLeg, b.leftLeg, 0.22, -0.26, 0.94);
    this.aimBoneInPlayerSpace(b.rightUpLeg, b.rightLeg, -0.22, -0.26, 0.94);
    this.aimBoneInPlayerSpace(b.leftLeg, b.leftFoot, 0.04, -0.94, -0.18);
    this.aimBoneInPlayerSpace(b.rightLeg, b.rightFoot, -0.04, -0.94, -0.18);
    this.aimBoneInPlayerSpace(b.leftArm, b.leftForeArm, 0.04, -0.56, 0.82 - steerAngle * 0.14);
    this.aimBoneInPlayerSpace(b.leftForeArm, b.leftHand, -0.06, -0.12, 0.98);
    this.aimBoneInPlayerSpace(b.rightArm, b.rightForeArm, -0.04, -0.56, 0.82 + steerAngle * 0.14);
    this.aimBoneInPlayerSpace(b.rightForeArm, b.rightHand, 0.06, -0.12, 0.98);
  }

  public resetToSkinned() {
    this.disposeCustomGLB();
    this.animationController.dispose();
    this.skinnedAvatar.mesh.visible = true;
    this.activeModelType = 'skinned';
    this.activePresetId = 'skinned_danang_explorer';
    this.modelName = 'Lữ Khách Trẻ Đà Nẵng (Streetwear 3D)';
  }

  public resetToProcedural() {
    this.resetToSkinned();
  }

  public update(
    speed: number,
    isGrounded: boolean,
    dt: number,
    isRiding: boolean = false,
    steerOrTurnAngle: number = 0
  ) {
    let targetAction: CharacterAction = 'idle';
    if (isRiding) {
      targetAction = 'ride';
    } else if (!isGrounded) {
      targetAction = 'jump';
    } else if (speed > 5.5) {
      targetAction = 'run';
    } else if (speed > 0.22) {
      targetAction = 'walk';
    }

    if (this.activeModelType === 'glb' && this.animationController.hasMixer()) {
      if (!isRiding && this.customGlbWrapper) {
        this.customGlbWrapper.position.set(0, this.glbBaseY, 0);
        const shadow = this.customGlbWrapper.getObjectByName('GLBContactShadow');
        if (shadow) shadow.visible = true;
      }

      const cadence =
        targetAction === 'run' ? speed / 7.5 : targetAction === 'walk' ? speed / 4.0 : 1.0;
      this.animationController.playAction(targetAction);
      this.animationController.update(dt, cadence);

      if (isRiding) {
        this.applyGLBRidingPose(steerOrTurnAngle);
      }
    } else {
      this.skinnedAvatar.updateAnimation(targetAction, speed, isGrounded, dt, steerOrTurnAngle);
    }
  }

  public getPosition(): THREE.Vector3 {
    return this.mesh.position;
  }

  public getActiveModelName(): string {
    return this.modelName;
  }

  public getActivePresetId(): string {
    return this.activePresetId;
  }

  public getActiveModelType(): 'skinned' | 'glb' {
    return this.activeModelType;
  }

  public getAvailableAnimations(): string[] {
    if (this.activeModelType === 'skinned') {
      return ['Idle', 'Walk', 'Run', 'Jump', 'ScooterRide'];
    }
    return this.animationController.clipNames;
  }

  public getCurrentAction(): CharacterAction {
    return this.animationController.getCurrentAction();
  }
}
