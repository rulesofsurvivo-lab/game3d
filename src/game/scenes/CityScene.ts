/**
 * CityScene: Primary Phaser 3 Scene for REAL WORLD Isometric Anime
 * Manages rendering, player movement loop, collision checking, camera tracking, and weather effects.
 */
import Phaser from 'phaser';
import { AnimeAssetLoader } from '../assets/AnimeAssetLoader';
import { IsoTilemap } from '../isometric/IsoTilemap';
import { IsoPlayer } from '../player/IsoPlayer';
import { EventCenter, GAME_EVENTS } from '../../engine/EventCenter';

export class CityScene extends Phaser.Scene {
  public tilemap!: IsoTilemap;
  public player!: IsoPlayer;
  private petalParticles?: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor() {
    super({ key: 'CityScene' });
  }

  public preload() {
    // Preload reference assets
    AnimeAssetLoader.preload(this);
  }

  public create() {
    // 1. Generate 2D anime isometric textures and spritesheets
    AnimeAssetLoader.createProceduralTextures(this);

    // 2. Build the Isometric Tilemap
    this.tilemap = new IsoTilemap(this);

    // 3. Spawn the 8-Directional Player
    const spawnPos = this.tilemap.getSpawnPosition();
    this.player = new IsoPlayer(this, spawnPos.x, spawnPos.y);

    // 4. Configure Camera
    this.setupCamera();

    // 5. Add Gentle Anime Petals Ambient Effect
    this.setupAmbientWeather();

    // 6. Broadcast Map Ready
    EventCenter.emit(GAME_EVENTS.SCENE_READY, {
      landmarks: this.tilemap.landmarks,
      playerX: spawnPos.x,
      playerY: spawnPos.y,
    });
  }

  private setupCamera() {
    const cam = this.cameras.main;
    // Follow player with smooth lerp
    cam.startFollow(this.player.sprite, true, 0.08, 0.08);
    cam.setZoom(1.15); // Slightly zoomed-in for crisp anime details

    // Background color: deep soft navy sky / water mist
    cam.setBackgroundColor('#0f172a');

    // Calculate map bounds
    const center = this.tilemap.getCenter();
    cam.setBounds(center.x - 2000, center.y - 1200, 4000, 2400);
  }

  private setupAmbientWeather() {
    // Create petal particle texture if not exists
    if (!this.textures.exists('particle_petal')) {
      const canvas = document.createElement('canvas');
      canvas.width = 10;
      canvas.height = 10;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#fbcfe8'; // Soft pink sakura petal
      ctx.beginPath();
      ctx.ellipse(5, 5, 4, 2, Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();
      this.textures.addCanvas('particle_petal', canvas);
    }

    // Floating particles with depth over the city
    const particles = this.add.particles(0, 0, 'particle_petal', {
      x: { min: -1000, max: 2000 },
      y: { min: -600, max: 1600 },
      lifespan: 8000,
      speedX: { min: 20, max: 60 },
      speedY: { min: 15, max: 40 },
      scale: { start: 0.6, end: 0.3 },
      alpha: { start: 0.7, end: 0 },
      frequency: 200,
    });
    particles.setDepth(99999); // Top foreground layer
  }

  public update(time: number, delta: number) {
    const dt = delta / 1000;

    if (this.player) {
      // Update player with obstacle collision function
      this.player.update(dt, (nextX, nextY) => {
        return this.tilemap.isBlocked(nextX, nextY);
      });

      // Landmark trigger check
      const landmark = this.tilemap.checkLandmark(this.player.sprite.x, this.player.sprite.y);
      if (landmark) {
        this.player.locationName = landmark.vietnameseName;
      } else {
        this.player.locationName = 'Phố Bạch Đằng - Sông Hàn';
      }
    }
  }

  public destroy() {
    if (this.player) {
      this.player.destroy();
    }
  }
}
