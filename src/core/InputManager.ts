/**
 * InputManager: Comprehensive multi-input controller
 * Supports WASD/Arrow keys, Shift sprint, Space jump, E interact,
 * mouse drag & pointer lock for 360° camera rotation, mouse wheel zoom,
 * and mobile dual-zone touch (left zone = joystick movement, right zone = camera swipe).
 */
import { InputState } from '../types/game';

export class InputManager {
  private state: InputState = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    jump: false,
    interact: false,
    toggleVehicle: false,
    lookDeltaX: 0,
    lookDeltaY: 0,
  };

  private pendingVehicleToggle: boolean = false;
  private pendingCheckinToggle: boolean = false;
  private pendingHanBridgeSwingToggle: boolean = false;
  public onToggleMap?: () => void;
  private zoomDelta: number = 0;
  private isPointerDown: boolean = false;
  private prevPointerX: number = 0;
  private prevPointerY: number = 0;
  private activeTouchId: number | null = null;
  private canvasElement: HTMLCanvasElement | null = null;
  public isPointerLocked: boolean = false;

  constructor() {
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handleWheel = this.handleWheel.bind(this);
    this.handlePointerLockChange = this.handlePointerLockChange.bind(this);
    this.handleBlur = this.handleBlur.bind(this);

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
  }

  public bindCanvas(canvas: HTMLCanvasElement) {
    this.canvasElement = canvas;
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('wheel', this.handleWheel, { passive: false });
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
  }

  private handlePointerLockChange() {
    this.isPointerLocked = document.pointerLockElement === this.canvasElement;
  }

  public requestPointerLock() {
    if (this.canvasElement && !this.isPointerLocked) {
      this.canvasElement.requestPointerLock().catch(() => {});
    }
  }

  public exitPointerLock() {
    if (this.isPointerLocked) {
      document.exitPointerLock();
    }
  }

  private handleKeyDown(e: KeyboardEvent) {
    if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.state.forward = true;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.state.backward = true;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.state.left = true;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.state.right = true;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.state.sprint = true;
        break;
      case 'Space':
        this.state.jump = true;
        e.preventDefault();
        break;
      case 'KeyE':
        this.state.interact = true;
        break;
      case 'KeyF':
        if (!e.repeat) {
          this.state.toggleVehicle = true;
          this.pendingVehicleToggle = true;
        }
        break;
      case 'KeyC':
        if (!e.repeat) {
          this.pendingCheckinToggle = true;
        }
        break;
      case 'KeyG':
        if (!e.repeat) {
          this.pendingHanBridgeSwingToggle = true;
        }
        break;
      case 'KeyM':
        if (!e.repeat && this.onToggleMap) {
          this.onToggleMap();
        }
        break;
      case 'KeyL':
        // Toggle pointer lock for immersive mouse look
        if (this.isPointerLocked) {
          this.exitPointerLock();
        } else {
          this.requestPointerLock();
        }
        break;
    }
  }

  private handleKeyUp(e: KeyboardEvent) {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.state.forward = false;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.state.backward = false;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.state.left = false;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.state.right = false;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.state.sprint = false;
        break;
      case 'Space':
        this.state.jump = false;
        break;
      case 'KeyE':
        this.state.interact = false;
        break;
      case 'KeyF':
        this.state.toggleVehicle = false;
        break;
    }
  }

  private handleWheel(e: WheelEvent) {
    e.preventDefault();
    this.zoomDelta += Math.sign(e.deltaY) * 0.5;
  }

  private handlePointerDown(e: PointerEvent) {
    if (e.target !== this.canvasElement) return;

    this.isPointerDown = true;
    this.prevPointerX = e.clientX;
    this.prevPointerY = e.clientY;
    this.activeTouchId = e.pointerId;
  }

  private handlePointerMove(e: PointerEvent) {
    // When pointer is locked, movementX/movementY provide direct mouse look
    if (this.isPointerLocked) {
      this.state.lookDeltaX += e.movementX * 0.003;
      this.state.lookDeltaY += e.movementY * 0.003;
      return;
    }

    if (!this.isPointerDown || e.pointerId !== this.activeTouchId) return;

    const dx = e.clientX - this.prevPointerX;
    const dy = e.clientY - this.prevPointerY;
    this.prevPointerX = e.clientX;
    this.prevPointerY = e.clientY;

    this.state.lookDeltaX += dx * 0.005;
    this.state.lookDeltaY += dy * 0.005;
  }

  private handlePointerUp(e: PointerEvent) {
    if (e.pointerId === this.activeTouchId) {
      this.isPointerDown = false;
      this.activeTouchId = null;
    }
  }

  private handleBlur() {
    this.state.forward = false;
    this.state.backward = false;
    this.state.left = false;
    this.state.right = false;
    this.state.sprint = false;
    this.state.jump = false;
    this.state.interact = false;
    this.state.toggleVehicle = false;
    this.isPointerDown = false;
    this.activeTouchId = null;
  }

  // Mobile virtual joystick & button bindings
  public setVirtualMove(dirX: number, dirY: number) {
    const deadzone = 0.2;
    this.state.forward = dirY < -deadzone;
    this.state.backward = dirY > deadzone;
    this.state.left = dirX < -deadzone;
    this.state.right = dirX > deadzone;
  }

  public setVirtualAction(
    action: 'sprint' | 'jump' | 'interact' | 'toggleVehicle',
    active: boolean
  ) {
    this.state[action] = active;
    if (action === 'toggleVehicle' && active) {
      this.pendingVehicleToggle = true;
    }
  }

  public consumeVehicleToggle(): boolean {
    if (this.pendingVehicleToggle) {
      this.pendingVehicleToggle = false;
      return true;
    }
    return false;
  }

  public consumeCheckinToggle(): boolean {
    if (this.pendingCheckinToggle) {
      this.pendingCheckinToggle = false;
      return true;
    }
    return false;
  }

  public consumeHanBridgeSwingToggle(): boolean {
    if (this.pendingHanBridgeSwingToggle) {
      this.pendingHanBridgeSwingToggle = false;
      return true;
    }
    return false;
  }

  public addLookDelta(dx: number, dy: number) {
    this.state.lookDeltaX += dx;
    this.state.lookDeltaY += dy;
  }

  public getState(): Readonly<InputState> {
    return this.state;
  }

  public consumeLookDeltas(): { dx: number; dy: number; zoom: number } {
    const dx = this.state.lookDeltaX;
    const dy = this.state.lookDeltaY;
    const zoom = this.zoomDelta;
    this.state.lookDeltaX = 0;
    this.state.lookDeltaY = 0;
    this.zoomDelta = 0;
    return { dx, dy, zoom };
  }

  public destroy() {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    if (this.canvasElement) {
      this.canvasElement.removeEventListener('pointerdown', this.handlePointerDown);
      this.canvasElement.removeEventListener('wheel', this.handleWheel);
    }
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
  }
}
