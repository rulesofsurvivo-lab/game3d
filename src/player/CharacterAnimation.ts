/**
 * CharacterAnimation: Manages skeletal character animation states (idle, walk, run, jump, ride)
 * Supports THREE.AnimationMixer with smooth cross-fading and intelligent clip matching
 * (strictly filtering out static TPose / BindPose clips).
 */
import * as THREE from 'three';

export type CharacterAction = 'idle' | 'walk' | 'run' | 'jump' | 'ride';

export class CharacterAnimation {
  private mixer: THREE.AnimationMixer | null = null;
  private actions: Map<CharacterAction, THREE.AnimationAction> = new Map();
  private currentAction: CharacterAction = 'idle';
  private currentAnimationAction: THREE.AnimationAction | null = null;

  public clipNames: string[] = [];

  constructor() {}

  /**
   * Bind GLTF animations to the mixer with smart matching for idle/walk/run/jump/ride
   */
  public bindGLTFRig(root: THREE.Object3D, clips: THREE.AnimationClip[]) {
    this.dispose();

    this.mixer = new THREE.AnimationMixer(root);
    // Filter out static T-pose / bind-pose utility clips so locomotion never snaps into a T-pose
    const usableClips = clips.filter((c) => !/tpose|t-pose|bind|rest/i.test(c.name));
    const activePool = usableClips.length > 0 ? usableClips : clips;
    this.clipNames = activePool.map((c) => c.name);

    if (activePool.length === 0) return;

    const findClip = (patterns: RegExp[]): THREE.AnimationClip | undefined => {
      for (const pattern of patterns) {
        const found = activePool.find((c) => pattern.test(c.name));
        if (found) return found;
      }
      return undefined;
    };

    const idleClip = findClip([/^idle$/i, /idle/i, /stand/i, /wait/i, /breath/i]) || activePool[0];
    const walkClip =
      findClip([/^walk$/i, /walking/i, /walk/i, /jog/i, /move/i]) ||
      activePool[Math.min(1, activePool.length - 1)];
    const runClip =
      findClip([/^run$/i, /running/i, /run/i, /sprint/i, /dash/i, /fast/i]) || walkClip;
    const jumpClip = findClip([/jump/i, /leap/i, /hop/i, /air/i]);

    if (idleClip) {
      this.actions.set('idle', this.mixer.clipAction(idleClip));
      this.actions.set('ride', this.mixer.clipAction(idleClip));
    }
    if (walkClip) {
      this.actions.set('walk', this.mixer.clipAction(walkClip));
    }
    if (runClip) {
      this.actions.set('run', this.mixer.clipAction(runClip));
    }

    if (jumpClip) {
      const jumpAct = this.mixer.clipAction(jumpClip);
      jumpAct.loop = THREE.LoopOnce;
      jumpAct.clampWhenFinished = true;
      this.actions.set('jump', jumpAct);
    } else if (runClip) {
      // Athletic mid-air stride fallback when GLB has no dedicated Jump clip
      const airClip = runClip.clone();
      airClip.name = 'AirStride';
      const airAct = this.mixer.clipAction(airClip);
      airAct.timeScale = 0.35;
      this.actions.set('jump', airAct);
    }

    this.playAction('idle', 0);
  }

  /**
   * Smoothly cross-fade to a new animation action
   */
  public playAction(action: CharacterAction, duration: number = 0.22) {
    if (this.currentAction === action && this.currentAnimationAction?.isRunning()) {
      return;
    }

    const prevAction = this.currentAnimationAction;
    const nextAction = this.actions.get(action) || this.actions.get('idle');

    this.currentAction = action;
    if (!nextAction) return;

    if (prevAction === nextAction) {
      if (!nextAction.isRunning()) nextAction.play();
      return;
    }

    if (prevAction) {
      prevAction.fadeOut(duration);
    }

    nextAction.reset().fadeIn(duration).play();
    this.currentAnimationAction = nextAction;
  }

  public update(dt: number, locomotionSpeedRatio: number = 1) {
    if (this.mixer) {
      if (this.currentAction === 'walk' || this.currentAction === 'run') {
        if (this.currentAnimationAction) {
          this.currentAnimationAction.timeScale = THREE.MathUtils.clamp(locomotionSpeedRatio, 0.75, 1.35);
        }
      } else if (this.currentAction === 'idle' || this.currentAction === 'ride') {
        if (this.currentAnimationAction) {
          this.currentAnimationAction.timeScale = 1.0;
        }
      }
      this.mixer.update(dt);
    }
  }

  public getCurrentAction(): CharacterAction {
    return this.currentAction;
  }

  public hasMixer(): boolean {
    return this.mixer !== null && this.actions.size > 0;
  }

  public dispose() {
    if (this.mixer) {
      this.mixer.stopAllAction();
      this.mixer.uncacheRoot(this.mixer.getRoot());
      this.mixer = null;
    }
    this.actions.clear();
    this.currentAnimationAction = null;
    this.clipNames = [];
  }
}
