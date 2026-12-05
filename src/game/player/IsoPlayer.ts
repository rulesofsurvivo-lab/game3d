/**
 * IsoPlayer: 8-Directional Anime RPG Character Controller
 * Implements 8-direction movement, animation states (Idle, Walk, Run),
 * foot-anchored depth sorting, stamina management, and keyboard/touch input.
 */
import Phaser from 'phaser';
import { IsoMath } from '../../engine/IsoMath';
import { EventCenter, GAME_EVENTS } from '../../engine/EventCenter';

export class IsoPlayer {
  public sprite: Phaser.GameObjects.Sprite;
  public scene: Phaser.Scene;

  // Speeds
  public walkSpeed: number = 160;
  public runSpeed: number = 270;
  public currentSpeed: number = 0;

  // Stats
  public level: number = 1;
  public xp: number = 25;
  public maxXp: number = 100;
  public stamina: number = 100;
  public maxStamina: number = 100;
  public moneyVnd: number = 50000;
  public locationName: string = 'Ngã Tư Bạch Đằng - Cầu Rồng';

  // State
  public isMoving: boolean = false;
  public isRunning: boolean = false;
  public currentDir: string = 'S';
  public currentAngleIndex: number = 2; // South

  // Input states
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private wasdKeys: Record<string, Phaser.Input.Keyboard.Key> | null = null;
  private shiftKey: Phaser.Input.Keyboard.Key | null = null;

  // Virtual touch input
  private touchDirX: number = 0;
  private touchDirY: number = 0;
  private touchSprint: boolean = false;

  constructor(scene: Phaser.Scene, startX: number, startY: number) {
    this.scene = scene;

    // Create character sprite
    this.sprite = scene.add.sprite(startX, startY, 'player_8dir', 8);
    this.sprite.setOrigin(0.5, 0.85); // Foot anchor point for depth sorting

    // Register animations
    this.createAnimations();

    // Setup keyboard listeners
    if (scene.input.keyboard) {
      this.cursors = scene.input.keyboard.createCursorKeys();
      this.wasdKeys = {
        W: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      };
      this.shiftKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    }

    // Listen for mobile virtual joystick events
    EventCenter.on(GAME_EVENTS.VIRTUAL_JOYSTICK_MOVE, (data: { dirX: number; dirY: number }) => {
      this.touchDirX = data.dirX;
      this.touchDirY = data.dirY;
    });

    EventCenter.on(GAME_EVENTS.VIRTUAL_JOYSTICK_ACTION, (data: { action: string; active: boolean }) => {
      if (data.action === 'sprint') {
        this.touchSprint = data.active;
      }
    });

    // Start with idle south
    this.playAnim('idle', this.currentAngleIndex);
  }

  private createAnimations() {
    const directions = 8;
    for (let dir = 0; dir < directions; dir++) {
      const startFrame = dir * 4;

      // Walk anim
      this.scene.anims.create({
        key: `walk_${dir}`,
        frames: this.scene.anims.generateFrameNumbers('player_8dir', {
          start: startFrame,
          end: startFrame + 3,
        }),
        frameRate: 8,
        repeat: -1,
      });

      // Run anim (faster frame rate)
      this.scene.anims.create({
        key: `run_${dir}`,
        frames: this.scene.anims.generateFrameNumbers('player_8dir', {
          start: startFrame,
          end: startFrame + 3,
        }),
        frameRate: 14,
        repeat: -1,
      });
    }
  }

  private playAnim(action: 'idle' | 'walk' | 'run', dirIndex: number) {
    if (action === 'idle') {
      this.sprite.anims.stop();
      this.sprite.setFrame(dirIndex * 4); // First frame is idle
    } else {
      const key = `${action}_${dirIndex}`;
      if (this.sprite.anims.currentAnim?.key !== key) {
        this.sprite.play(key, true);
      }
    }
  }

  public update(dt: number, collisionCheck?: (x: number, y: number) => boolean) {
    let vx = 0;
    let vy = 0;

    // 1. Check Keyboard Inputs (WASD & Arrow Keys)
    if (this.wasdKeys && this.cursors) {
      if (this.wasdKeys.A.isDown || this.cursors.left.isDown) vx -= 1;
      if (this.wasdKeys.D.isDown || this.cursors.right.isDown) vx += 1;
      if (this.wasdKeys.W.isDown || this.cursors.up.isDown) vy -= 1;
      if (this.wasdKeys.S.isDown || this.cursors.down.isDown) vy += 1;
    }

    // 2. Check Virtual Joystick Input
    if (Math.abs(this.touchDirX) > 0.1 || Math.abs(this.touchDirY) > 0.1) {
      vx = this.touchDirX;
      vy = this.touchDirY;
    }

    this.isMoving = Math.abs(vx) > 0.05 || Math.abs(vy) > 0.05;

    // 3. Sprinting & Stamina Management
    const wantSprint = (this.shiftKey?.isDown || this.touchSprint) && this.isMoving && this.stamina > 5;
    if (wantSprint) {
      this.isRunning = true;
      this.currentSpeed = this.runSpeed;
      this.stamina = Math.max(0, this.stamina - dt * 25);
    } else {
      this.isRunning = false;
      this.currentSpeed = this.isMoving ? this.walkSpeed : 0;
      this.stamina = Math.min(this.maxStamina, this.stamina + dt * 15);
    }

    // 4. Position & 8-Direction Update
    if (this.isMoving) {
      // Normalize vector
      const len = Math.hypot(vx, vy);
      const nx = (vx / len) * this.currentSpeed * dt;
      const ny = (vy / len) * this.currentSpeed * dt;

      // Determine 8-directional facing angle
      const { dir, angleIndex } = IsoMath.getDirection8(vx, vy);
      this.currentDir = dir;
      this.currentAngleIndex = angleIndex;

      // Collision Check with world collision map
      let nextX = this.sprite.x + nx;
      let nextY = this.sprite.y + ny;

      if (collisionCheck) {
        // Test X and Y independently for smooth sliding
        if (collisionCheck(nextX, this.sprite.y)) {
          nextX = this.sprite.x;
        }
        if (collisionCheck(this.sprite.x, nextY)) {
          nextY = this.sprite.y;
        }
      }

      this.sprite.x = nextX;
      this.sprite.y = nextY;

      this.playAnim(this.isRunning ? 'run' : 'walk', this.currentAngleIndex);
    } else {
      this.playAnim('idle', this.currentAngleIndex);
    }

    // 5. Update Dynamic Depth Sorting (Foot Y position)
    this.sprite.depth = this.sprite.y + 10;

    // 6. Broadcast stats periodically to React UI
    EventCenter.emit(GAME_EVENTS.STATS_UPDATED, {
      level: this.level,
      xp: this.xp,
      maxXp: this.maxXp,
      stamina: this.stamina,
      maxStamina: this.maxStamina,
      moneyVnd: this.moneyVnd,
      speed: this.currentSpeed,
      isMoving: this.isMoving,
      isRunning: this.isRunning,
      direction: this.currentDir,
      x: this.sprite.x,
      y: this.sprite.y,
      locationName: this.locationName,
    });
  }

  public getFootPosition(): { x: number; y: number } {
    return { x: this.sprite.x, y: this.sprite.y };
  }

  public destroy() {
    this.sprite.destroy();
  }
}
