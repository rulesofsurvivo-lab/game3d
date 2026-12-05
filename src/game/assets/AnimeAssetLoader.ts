/**
 * AnimeAssetLoader: Generates and loads high-definition 2D Anime Isometric assets
 * Inspired by Japanese Anime aesthetics, Hajime Town (image_3c9c3df3.png),
 * Modern Anime City (image_c5a58de6.png), and 8-dir Ranger Sprite (image_697ff2e5.png).
 */
import Phaser from 'phaser';
import { TILE_WIDTH, TILE_HEIGHT, HALF_WIDTH, HALF_HEIGHT } from '../../engine/IsoMath';

export class AnimeAssetLoader {
  /**
   * Preload external reference image assets and generate pixel-perfect 2D procedural textures
   */
  public static preload(scene: Phaser.Scene) {
    // 1. Preload local reference images provided by user
    scene.load.image('ref_city', '/assets/aistudio/image_c5a58de6.png');
    scene.load.image('ref_town_assets', '/assets/aistudio/image_3c9c3df3.png');
    scene.load.image('ref_character_sheet', '/assets/aistudio/image_697ff2e5.png');
    scene.load.image('ref_ui_hud', '/assets/aistudio/image_7f11e8e2.png');
  }

  /**
   * Create all 2:1 isometric diamond tiles, anime buildings, trees, and character frames
   */
  public static createProceduralTextures(scene: Phaser.Scene) {
    this.createGrassTile(scene);
    this.createPavementTile(scene);
    this.createRoadTile(scene);
    this.createRoadMarkingTile(scene);
    this.createWaterTile(scene);
    this.createCurbTile(scene);

    this.createAnimeTrees(scene);
    this.createAnimeShophouses(scene);
    this.createStreetProps(scene);
    this.createCharacterSpritesheet(scene);
  }

  /**
   * Helper: draw a 2:1 isometric diamond rhombus path on canvas
   */
  private static drawIsoDiamond(ctx: CanvasRenderingContext2D, width: number, height: number) {
    const hw = width / 2;
    const hh = height / 2;
    ctx.beginPath();
    ctx.moveTo(hw, 0); // Top vertex
    ctx.lineTo(width, hh); // Right vertex
    ctx.lineTo(hw, height); // Bottom vertex
    ctx.lineTo(0, hh); // Left vertex
    ctx.closePath();
  }

  // 1. Lush Anime Grass Tile (128x64)
  private static createGrassTile(scene: Phaser.Scene) {
    if (scene.textures.exists('tile_grass')) return;
    const canvas = document.createElement('canvas');
    canvas.width = TILE_WIDTH;
    canvas.height = TILE_HEIGHT;
    const ctx = canvas.getContext('2d')!;

    // Base emerald green diamond
    this.drawIsoDiamond(ctx, TILE_WIDTH, TILE_HEIGHT);
    const grad = ctx.createLinearGradient(0, 0, TILE_WIDTH, TILE_HEIGHT);
    grad.addColorStop(0, '#4ade80'); // Bright lime anime green
    grad.addColorStop(1, '#22c55e'); // Rich forest grass
    ctx.fillStyle = grad;
    ctx.fill();

    // Subtle edge hairline
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Little anime grass blades and flower tufts
    ctx.fillStyle = '#86efac';
    for (let i = 0; i < 6; i++) {
      const rx = 30 + (i * 14) % 70;
      const ry = 18 + (i * 7) % 28;
      ctx.fillRect(rx, ry, 2, 3);
    }
    // Tiny white/yellow anime daisy flowers
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(64, 30, 2, 0, Math.PI * 2);
    ctx.arc(48, 40, 1.5, 0, Math.PI * 2);
    ctx.fill();

    scene.textures.addCanvas('tile_grass', canvas);
  }

  // 2. Light Granite Pavement / Sidewalk Tile (128x64)
  private static createPavementTile(scene: Phaser.Scene) {
    if (scene.textures.exists('tile_pavement')) return;
    const canvas = document.createElement('canvas');
    canvas.width = TILE_WIDTH;
    canvas.height = TILE_HEIGHT;
    const ctx = canvas.getContext('2d')!;

    this.drawIsoDiamond(ctx, TILE_WIDTH, TILE_HEIGHT);
    const grad = ctx.createLinearGradient(0, 0, TILE_WIDTH, TILE_HEIGHT);
    grad.addColorStop(0, '#f1f5f9'); // Clean white-slate granite
    grad.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Paver grid lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.beginPath();
    ctx.moveTo(HALF_WIDTH, 16);
    ctx.lineTo(HALF_WIDTH + 32, 32);
    ctx.lineTo(HALF_WIDTH, 48);
    ctx.lineTo(HALF_WIDTH - 32, 32);
    ctx.closePath();
    ctx.stroke();

    scene.textures.addCanvas('tile_pavement', canvas);
  }

  // 3. Dark Asphalt Road Tile (128x64)
  private static createRoadTile(scene: Phaser.Scene) {
    if (scene.textures.exists('tile_road')) return;
    const canvas = document.createElement('canvas');
    canvas.width = TILE_WIDTH;
    canvas.height = TILE_HEIGHT;
    const ctx = canvas.getContext('2d')!;

    this.drawIsoDiamond(ctx, TILE_WIDTH, TILE_HEIGHT);
    const grad = ctx.createLinearGradient(0, 0, TILE_WIDTH, TILE_HEIGHT);
    grad.addColorStop(0, '#334155'); // Slate road asphalt
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1;
    ctx.stroke();

    scene.textures.addCanvas('tile_road', canvas);
  }

  // 4. Road Tile with White Painted Center Dash (128x64)
  private static createRoadMarkingTile(scene: Phaser.Scene) {
    if (scene.textures.exists('tile_road_dash')) return;
    const canvas = document.createElement('canvas');
    canvas.width = TILE_WIDTH;
    canvas.height = TILE_HEIGHT;
    const ctx = canvas.getContext('2d')!;

    this.drawIsoDiamond(ctx, TILE_WIDTH, TILE_HEIGHT);
    ctx.fillStyle = '#1e293b';
    ctx.fill();

    // White dashed lane divider running along isometric diagonal
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(HALF_WIDTH - 16, HALF_HEIGHT - 8);
    ctx.lineTo(HALF_WIDTH + 16, HALF_HEIGHT + 8);
    ctx.stroke();

    scene.textures.addCanvas('tile_road_dash', canvas);
  }

  // 5. Glittering Azure Han River Water Tile (128x64)
  private static createWaterTile(scene: Phaser.Scene) {
    if (scene.textures.exists('tile_water')) return;
    const canvas = document.createElement('canvas');
    canvas.width = TILE_WIDTH;
    canvas.height = TILE_HEIGHT;
    const ctx = canvas.getContext('2d')!;

    this.drawIsoDiamond(ctx, TILE_WIDTH, TILE_HEIGHT);
    const grad = ctx.createLinearGradient(0, 0, TILE_WIDTH, TILE_HEIGHT);
    grad.addColorStop(0, '#38bdf8'); // Sky cyan
    grad.addColorStop(1, '#0284c7'); // Azure deep
    ctx.fillStyle = grad;
    ctx.fill();

    // Anime wave highlights
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(54, 28, 12, 0.2, Math.PI * 0.8);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(80, 36, 10, 0.2, Math.PI * 0.8);
    ctx.stroke();

    scene.textures.addCanvas('tile_water', canvas);
  }

  // 6. Curb Border Tile (128x64)
  private static createCurbTile(scene: Phaser.Scene) {
    if (scene.textures.exists('tile_curb')) return;
    const canvas = document.createElement('canvas');
    canvas.width = TILE_WIDTH;
    canvas.height = TILE_HEIGHT;
    const ctx = canvas.getContext('2d')!;

    this.drawIsoDiamond(ctx, TILE_WIDTH, TILE_HEIGHT);
    ctx.fillStyle = '#64748b';
    ctx.fill();

    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.stroke();

    scene.textures.addCanvas('tile_curb', canvas);
  }

  // 7. Hand-painted Anime Trees (image_3c9c3df3.png style)
  private static createAnimeTrees(scene: Phaser.Scene) {
    // Tree 1: Round Lush Foliage Tree (width: 96, height: 128)
    if (!scene.textures.exists('tree_round')) {
      const canvas = document.createElement('canvas');
      canvas.width = 96;
      canvas.height = 128;
      const ctx = canvas.getContext('2d')!;

      // Foot shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.beginPath();
      ctx.ellipse(48, 118, 30, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tree trunk
      ctx.fillStyle = '#78350f';
      ctx.fillRect(43, 76, 10, 42);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(43, 76, 4, 42); // Trunk highlight

      // Multi-layer foliage puff clusters (Anime clover/cloud shapes)
      const puffs = [
        { x: 48, y: 55, r: 34, c1: '#4ade80', c2: '#16a34a' },
        { x: 32, y: 44, r: 24, c1: '#86efac', c2: '#22c55e' },
        { x: 64, y: 44, r: 24, c1: '#4ade80', c2: '#15803d' },
        { x: 48, y: 28, r: 26, c1: '#86efac', c2: '#16a34a' },
      ];

      puffs.forEach((p) => {
        const grad = ctx.createRadialGradient(p.x - 6, p.y - 8, 4, p.x, p.y, p.r);
        grad.addColorStop(0, p.c1);
        grad.addColorStop(1, p.c2);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#14532d';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });

      // Little red fruits/flowers
      ctx.fillStyle = '#ef4444';
      [
        { x: 36, y: 40 },
        { x: 58, y: 32 },
        { x: 46, y: 54 },
        { x: 65, y: 50 },
      ].forEach((f) => {
        ctx.beginPath();
        ctx.arc(f.x, f.y, 3, 0, Math.PI * 2);
        ctx.fill();
      });

      scene.textures.addCanvas('tree_round', canvas);
    }
  }

  // 8. Hand-painted Anime Shophouses (image_3c9c3df3.png & image_c5a58de6.png style)
  private static createAnimeShophouses(scene: Phaser.Scene) {
    // Shophouse 1: Blue Townhouse with Terracotta Pitched Roof (Width: 160, Height: 200)
    if (!scene.textures.exists('house_anime_blue')) {
      const canvas = document.createElement('canvas');
      canvas.width = 160;
      canvas.height = 200;
      const ctx = canvas.getContext('2d')!;

      // Foot contact shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.beginPath();
      ctx.ellipse(80, 185, 68, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Left isometric wall (Sunlit, light cyan-white)
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.moveTo(80, 180);
      ctx.lineTo(20, 150);
      ctx.lineTo(20, 70);
      ctx.lineTo(80, 100);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Right isometric wall (Shaded, cobalt-slate blue)
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.moveTo(80, 180);
      ctx.lineTo(140, 150);
      ctx.lineTo(140, 70);
      ctx.lineTo(80, 100);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0369a1';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Pitched Red Tile Roof (Anime style)
      // Left roof slope
      ctx.fillStyle = '#f87171';
      ctx.beginPath();
      ctx.moveTo(80, 36);
      ctx.lineTo(14, 66);
      ctx.lineTo(76, 96);
      ctx.lineTo(142, 66);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#b91c1c';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Gable end / dormer window
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(80, 36);
      ctx.lineTo(142, 66);
      ctx.lineTo(142, 72);
      ctx.lineTo(80, 42);
      ctx.closePath();
      ctx.fill();

      // Ground Floor Cafe Entrance & Awning
      ctx.fillStyle = '#10b981'; // Green awning
      ctx.beginPath();
      ctx.moveTo(40, 138);
      ctx.lineTo(76, 156);
      ctx.lineTo(76, 162);
      ctx.lineTo(40, 144);
      ctx.closePath();
      ctx.fill();

      // Wooden Entrance Door
      ctx.fillStyle = '#78350f';
      ctx.fillRect(48, 146, 18, 30);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(62, 161, 2, 0, Math.PI * 2); // Door knob
      ctx.fill();

      // Second floor window with plant box
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(44, 98, 16, 20);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(44, 98, 16, 20);
      // Flowerbox
      ctx.fillStyle = '#b45309';
      ctx.fillRect(42, 118, 20, 6);
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(44, 115, 4, 4);
      ctx.fillRect(52, 115, 4, 4);

      scene.textures.addCanvas('house_anime_blue', canvas);
    }

    // Shophouse 2: Amber Cafe / Shophouse with Blue Gabled Roof (Width: 160, Height: 200)
    if (!scene.textures.exists('house_anime_amber')) {
      const canvas = document.createElement('canvas');
      canvas.width = 160;
      canvas.height = 200;
      const ctx = canvas.getContext('2d')!;

      // Foot contact shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.beginPath();
      ctx.ellipse(80, 185, 68, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Left wall (Warm cream)
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.moveTo(80, 180);
      ctx.lineTo(20, 150);
      ctx.lineTo(20, 70);
      ctx.lineTo(80, 100);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Right wall (Amber gold)
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(80, 180);
      ctx.lineTo(140, 150);
      ctx.lineTo(140, 70);
      ctx.lineTo(80, 100);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Blue gabled tile roof
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(80, 36);
      ctx.lineTo(14, 66);
      ctx.lineTo(76, 96);
      ctx.lineTo(142, 66);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Striped Awning (Orange & White)
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(40, 138);
      ctx.lineTo(76, 156);
      ctx.lineTo(76, 162);
      ctx.lineTo(40, 144);
      ctx.closePath();
      ctx.fill();

      // Store signboard: "Cà Phê Muối"
      ctx.fillStyle = '#78350f';
      ctx.fillRect(40, 126, 36, 10);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 8px sans-serif';
      ctx.fillText('CAFE', 46, 134);

      // Windows
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(44, 96, 16, 18);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1;
      ctx.strokeRect(44, 96, 16, 18);

      scene.textures.addCanvas('house_anime_amber', canvas);
    }
  }

  // 9. Street Props & Furniture (Streetlamp, Bench)
  private static createStreetProps(scene: Phaser.Scene) {
    // Classic Anime Streetlamp (width: 32, height: 80)
    if (!scene.textures.exists('prop_streetlamp')) {
      const canvas = document.createElement('canvas');
      canvas.width = 32;
      canvas.height = 80;
      const ctx = canvas.getContext('2d')!;

      // Small shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
      ctx.beginPath();
      ctx.ellipse(16, 76, 8, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cyan-green vintage metal pole
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(15, 18, 3, 58);
      ctx.fillRect(13, 72, 7, 4);

      // Lantern lantern head
      ctx.fillStyle = '#042f2e';
      ctx.beginPath();
      ctx.moveTo(11, 18);
      ctx.lineTo(21, 18);
      ctx.lineTo(19, 6);
      ctx.lineTo(13, 6);
      ctx.closePath();
      ctx.fill();

      // Glowing yellow lamp
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(13, 8, 6, 8);

      scene.textures.addCanvas('prop_streetlamp', canvas);
    }

    // Wooden Park Bench (width: 64, height: 48)
    if (!scene.textures.exists('prop_bench')) {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 48;
      const ctx = canvas.getContext('2d')!;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
      ctx.beginPath();
      ctx.ellipse(32, 42, 24, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Teak wood slats
      ctx.fillStyle = '#b45309';
      ctx.fillRect(12, 22, 40, 6);
      ctx.fillRect(12, 30, 40, 5);

      // Cast iron legs
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(14, 24, 3, 16);
      ctx.fillRect(47, 24, 3, 16);

      scene.textures.addCanvas('prop_bench', canvas);
    }
  }

  // 10. 8-Directional Anime Character Spritesheet
  // Modeled precisely after Ranger Sprite reference (image_697ff2e5.png)
  private static createCharacterSpritesheet(scene: Phaser.Scene) {
    if (scene.textures.exists('player_8dir')) return;

    const frameWidth = 64;
    const frameHeight = 64;
    const directions = 8;
    const framesPerDir = 4; // Idle, Step 1, Pass, Step 2

    const canvas = document.createElement('canvas');
    canvas.width = frameWidth * framesPerDir;
    canvas.height = frameHeight * directions;
    const ctx = canvas.getContext('2d')!;

    // Draw stylized anime character frames matching image_697ff2e5.png
    // Hair: bright teal green ponytail; Clothes: brown ranger tunic with white boots
    for (let dir = 0; dir < directions; dir++) {
      for (let f = 0; f < framesPerDir; f++) {
        const cx = f * frameWidth + frameWidth / 2;
        const cy = dir * frameHeight + frameHeight / 2;

        const walkBob = (f === 1 || f === 3) ? -2 : 0;
        const legSwing = (f === 1) ? 4 : (f === 3) ? -4 : 0;

        // Soft foot shadow
        ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 22, 12, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Legs (dark green / brown pants + boots)
        ctx.fillStyle = '#3f2e1e';
        ctx.fillRect(cx - 5 + legSwing, cy + 8, 4, 12);
        ctx.fillRect(cx + 1 - legSwing, cy + 8, 4, 12);

        // Boots
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(cx - 6 + legSwing, cy + 18, 5, 4);
        ctx.fillRect(cx + 1 - legSwing, cy + 18, 5, 4);

        // Tunic / Torso
        ctx.fillStyle = '#78350f';
        ctx.fillRect(cx - 7, cy - 6 + walkBob, 14, 15);
        ctx.fillStyle = '#a16207'; // Belt
        ctx.fillRect(cx - 7, cy + 5 + walkBob, 14, 3);

        // Head / Face (Anime peach skin)
        ctx.fillStyle = '#fed7aa';
        ctx.beginPath();
        ctx.arc(cx, cy - 14 + walkBob, 9, 0, Math.PI * 2);
        ctx.fill();

        // Big Anime Eyes
        ctx.fillStyle = '#0f766e';
        ctx.fillRect(cx - 4, cy - 15 + walkBob, 3, 4);
        ctx.fillRect(cx + 1, cy - 15 + walkBob, 3, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 3, cy - 15 + walkBob, 1, 1);
        ctx.fillRect(cx + 2, cy - 15 + walkBob, 1, 1);

        // Bright Emerald Teal Ponytail Hair (matching image_697ff2e5.png)
        ctx.fillStyle = '#14b8a6';
        ctx.beginPath();
        ctx.arc(cx, cy - 18 + walkBob, 10, Math.PI, Math.PI * 2);
        ctx.fill();
        // Ponytail puff
        const ptx = (dir >= 2 && dir <= 6) ? cx + 6 : cx - 6;
        ctx.beginPath();
        ctx.arc(ptx, cy - 20 + walkBob, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    scene.textures.addSpriteSheet('player_8dir', canvas as unknown as HTMLImageElement, {
      frameWidth: 64,
      frameHeight: 64,
    });
  }
}
