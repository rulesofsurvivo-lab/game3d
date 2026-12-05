/**
 * IsoTilemap: 2D Isometric Tilemap & City Layout for Đà Nẵng Bạch Đằng - Cầu Rồng Area
 * True 2:1 Rhombus Grid (128x64px), 9-layer architecture, depth-sorting, collision detection.
 */
import Phaser from 'phaser';
import { IsoMath, TILE_WIDTH, TILE_HEIGHT, HALF_WIDTH, HALF_HEIGHT } from '../../engine/IsoMath';
import { EventCenter, GAME_EVENTS } from '../../engine/EventCenter';

export interface LandmarkSpot {
  name: string;
  vietnameseName: string;
  description: string;
  col: number;
  row: number;
  radius: number; // in grid cells
  color: string;
  type: 'cafe' | 'viewpoint' | 'park' | 'wharf';
}

export interface MapObstacle {
  col: number;
  row: number;
  widthCols: number;
  heightRows: number;
  texture: string;
  anchorY?: number;
  footOffsetY?: number;
}

export class IsoTilemap {
  public scene: Phaser.Scene;
  public cols: number = 26;
  public rows: number = 26;

  // Collision grid: true = blocked, false = walkable
  private collisionGrid: boolean[][] = [];

  // Ground sprites container for batching
  private groundLayer: Phaser.GameObjects.Group;
  private objectLayer: Phaser.GameObjects.Group;

  // Landmarks for exploration quest triggers
  public landmarks: LandmarkSpot[] = [
    {
      name: 'Bạch Đằng Salt Coffee',
      vietnameseName: 'Quán Cà Phê Muối Bạch Đằng',
      description: 'Quán cà phê view sông phong cách anime ấm cúng, đặc sản cà phê muối Đà Nẵng.',
      col: 6,
      row: 7,
      radius: 2,
      color: '#f59e0b',
      type: 'cafe',
    },
    {
      name: 'Dragon Bridge Overlook',
      vietnameseName: 'Đài Ngắm Cảnh Cầu Rồng',
      description: 'Điểm ngắm nhìn trọn vẹn nhịp rồng uốn lượn bằng thép vàng bắc qua sông Hàn.',
      col: 19,
      row: 8,
      radius: 2.5,
      color: '#ef4444',
      type: 'viewpoint',
    },
    {
      name: 'Bạch Đằng Riverside Promenade',
      vietnameseName: 'Vỉa Hè Đi Bộ Bờ Sông Hàn',
      description: 'Tuyến đường đi bộ rợp bóng cây xanh nhìn ra dòng sông Hàn lộng gió.',
      col: 14,
      row: 14,
      radius: 2,
      color: '#06b6d4',
      type: 'park',
    },
    {
      name: 'Han River Cruise Wharf',
      vietnameseName: 'Bến Du Thuyền Sông Hàn',
      description: 'Nơi xuất phát của các chuyến du thuyền ngắm thành phố về đêm lung linh ánh đèn.',
      col: 22,
      row: 18,
      radius: 2,
      color: '#3b82f6',
      type: 'wharf',
    },
    {
      name: 'Apec Sculpture Garden',
      vietnameseName: 'Công Viên Cây Xanh Bạch Đằng',
      description: 'Vườn tượng công viên ngập tràn cây cối xanh mát, ghế gỗ thư giãn.',
      col: 4,
      row: 18,
      radius: 2.5,
      color: '#10b981',
      type: 'park',
    },
  ];

  private activeLandmark: string | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.groundLayer = scene.add.group();
    this.objectLayer = scene.add.group();

    this.initCollisionGrid();
    this.buildMap();
  }

  private initCollisionGrid() {
    this.collisionGrid = [];
    for (let c = 0; c < this.cols; c++) {
      this.collisionGrid[c] = [];
      for (let r = 0; r < this.rows; r++) {
        this.collisionGrid[c][r] = false;
      }
    }
  }

  /**
   * Build the entire 2:1 isometric Đà Nẵng Bạch Đằng district
   */
  private buildMap() {
    // 1. Generate Ground and Road Tile Grid
    // Col 0 - 6: Park / Buildings Zone
    // Col 7 - 10: Pedestrian Walkway / Sidewalk
    // Col 11 - 16: Bach Dang 2-Way Asphalt Road
    // Col 17 - 20: Riverside Boardwalk & Railing
    // Col 21 - 25: Han River Waters
    for (let c = 0; c < this.cols; c++) {
      for (let r = 0; r < this.rows; r++) {
        const { x, y } = IsoMath.gridToWorld(c, r);

        let tileKey = 'tile_grass';

        if (c >= 21) {
          // River
          tileKey = 'tile_water';
          this.collisionGrid[c][r] = true; // River is impassable
        } else if (c >= 17 && c <= 20) {
          // Riverside Boardwalk
          tileKey = 'tile_pavement';
        } else if (c === 16) {
          // Road curb / divider
          tileKey = 'tile_curb';
        } else if (c >= 12 && c <= 15) {
          // Asphalt road lanes
          if (c === 13 || c === 14) {
            tileKey = (r % 3 === 0) ? 'tile_road_dash' : 'tile_road';
          } else {
            tileKey = 'tile_road';
          }
        } else if (c >= 7 && c <= 11) {
          // Sidewalk & Cafe Terrace
          tileKey = 'tile_pavement';
        } else {
          // West Park & Grass
          tileKey = (r % 4 === 1 && c < 5) ? 'tile_pavement' : 'tile_grass';
        }

        // Add ground tile sprite
        const tile = this.scene.add.image(x, y, tileKey);
        tile.setOrigin(0.5, 0.5);
        // Ground is strictly sorted below any entities (depth 0 to 50)
        tile.setDepth(y * 0.001);
        this.groundLayer.add(tile);
      }
    }

    // 2. Place Buildings along the West Avenue (Col 2 to 5)
    const buildings: MapObstacle[] = [
      { col: 3, row: 4, widthCols: 3, heightRows: 3, texture: 'house_anime_amber', anchorY: 0.88 },
      { col: 3, row: 9, widthCols: 3, heightRows: 3, texture: 'house_anime_blue', anchorY: 0.88 },
      { col: 3, row: 14, widthCols: 3, heightRows: 3, texture: 'house_anime_amber', anchorY: 0.88 },
      { col: 3, row: 20, widthCols: 3, heightRows: 3, texture: 'house_anime_blue', anchorY: 0.88 },
    ];

    buildings.forEach((b) => {
      this.placeBuilding(b);
    });

    // 3. Place Anime Trees (Lush hand-painted clover foliage)
    const treePositions = [
      // Along riverside promenade
      { col: 17, row: 3 },
      { col: 17, row: 7 },
      { col: 17, row: 11 },
      { col: 17, row: 15 },
      { col: 17, row: 19 },
      { col: 17, row: 23 },
      // West Park area
      { col: 1, row: 2 },
      { col: 1, row: 7 },
      { col: 1, row: 13 },
      { col: 1, row: 18 },
      { col: 1, row: 23 },
      { col: 4, row: 1 },
      { col: 4, row: 24 },
      // Sidewalk ornamental planter trees
      { col: 9, row: 2 },
      { col: 9, row: 12 },
      { col: 9, row: 22 },
    ];

    treePositions.forEach((pos) => {
      this.placeTree(pos.col, pos.row);
    });

    // 4. Place Vintage Teal Streetlamps
    const streetLamps = [
      { col: 11, row: 4 },
      { col: 11, row: 9 },
      { col: 11, row: 14 },
      { col: 11, row: 19 },
      { col: 11, row: 24 },
      { col: 18, row: 5 },
      { col: 18, row: 10 },
      { col: 18, row: 16 },
      { col: 18, row: 21 },
    ];

    streetLamps.forEach((lamp) => {
      this.placeProp(lamp.col, lamp.row, 'prop_streetlamp', 0.5, 0.92, true);
    });

    // 5. Place Park Benches
    const benches = [
      { col: 18, row: 8 },
      { col: 18, row: 13 },
      { col: 18, row: 18 },
      { col: 5, row: 16 },
      { col: 5, row: 19 },
    ];

    benches.forEach((bench) => {
      this.placeProp(bench.col, bench.row, 'prop_bench', 0.5, 0.85, true);
    });

    // 6. Visual Landmark Indicators (floating anime rings on ground)
    this.createLandmarkRings();
  }

  private placeBuilding(b: MapObstacle) {
    // World position centered at bottom of building
    const centerCol = b.col + b.widthCols / 2;
    const centerRow = b.row + b.heightRows / 2;
    const { x, y } = IsoMath.gridToWorld(centerCol, centerRow);

    const buildingSprite = this.scene.add.image(x, y, b.texture);
    buildingSprite.setOrigin(0.5, b.anchorY || 0.88);

    // Foot anchor depth: foot is at base of the building
    const footY = y;
    buildingSprite.setDepth(IsoMath.calculateDepth(footY));
    this.objectLayer.add(buildingSprite);

    // Mark collision footprint
    for (let c = b.col; c < b.col + b.widthCols; c++) {
      for (let r = b.row; r < b.row + b.heightRows; r++) {
        if (c >= 0 && c < this.cols && r >= 0 && r < this.rows) {
          this.collisionGrid[c][r] = true;
        }
      }
    }
  }

  private placeTree(col: number, row: number) {
    const { x, y } = IsoMath.gridToWorld(col, row);
    const treeSprite = this.scene.add.image(x, y, 'tree_round');
    treeSprite.setOrigin(0.5, 0.92); // Base of tree trunk

    // Dynamic depth sorting: character walking behind tree is covered by foliage;
    // character walking in front of trunk renders in front
    const footY = y;
    treeSprite.setDepth(IsoMath.calculateDepth(footY));
    this.objectLayer.add(treeSprite);

    // Tree trunk is solid obstacle
    if (col >= 0 && col < this.cols && row >= 0 && row < this.rows) {
      this.collisionGrid[col][row] = true;
    }
  }

  private placeProp(col: number, row: number, texture: string, originX: number, originY: number, solid: boolean) {
    const { x, y } = IsoMath.gridToWorld(col, row);
    const propSprite = this.scene.add.image(x, y, texture);
    propSprite.setOrigin(originX, originY);

    const footY = y;
    propSprite.setDepth(IsoMath.calculateDepth(footY));
    this.objectLayer.add(propSprite);

    if (solid && col >= 0 && col < this.cols && row >= 0 && row < this.rows) {
      this.collisionGrid[col][row] = true;
    }
  }

  private createLandmarkRings() {
    this.landmarks.forEach((lm) => {
      const { x, y } = IsoMath.gridToWorld(lm.col, lm.row);

      // Ground glow ring
      const ring = this.scene.add.graphics();
      ring.lineStyle(2, Phaser.Display.Color.HexStringToColor(lm.color).color, 0.8);
      ring.strokeCircle(x, y, 28);

      ring.fillStyle(Phaser.Display.Color.HexStringToColor(lm.color).color, 0.15);
      ring.fillCircle(x, y, 28);
      ring.setDepth(y * 0.001 + 0.1);

      // Gentle floating pulsing tween
      this.scene.tweens.add({
        targets: ring,
        scaleX: 1.15,
        scaleY: 1.15,
        alpha: 0.4,
        yoyo: true,
        repeat: -1,
        duration: 1800,
        ease: 'Sine.easeInOut',
      });
    });
  }

  /**
   * Collision check: converts world coordinates to grid coordinates and checks impassability
   */
  public isBlocked(worldX: number, worldY: number): boolean {
    const { col, row } = IsoMath.worldToGrid(worldX, worldY);

    // Check boundary
    if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) {
      return true;
    }

    // Check collision grid
    return this.collisionGrid[col][row] === true;
  }

  /**
   * Check if player is standing inside a landmark zone
   */
  public checkLandmark(worldX: number, worldY: number): LandmarkSpot | null {
    const { col, row } = IsoMath.worldToGrid(worldX, worldY);

    for (const lm of this.landmarks) {
      const dist = Math.hypot(col - lm.col, row - lm.row);
      if (dist <= lm.radius) {
        if (this.activeLandmark !== lm.name) {
          this.activeLandmark = lm.name;
          EventCenter.emit(GAME_EVENTS.LANDMARK_DISCOVERED, lm);
        }
        return lm;
      }
    }

    if (this.activeLandmark !== null) {
      this.activeLandmark = null;
    }
    return null;
  }

  /**
   * Get center world position of map
   */
  public getCenter(): { x: number; y: number } {
    return IsoMath.gridToWorld(Math.floor(this.cols / 2), Math.floor(this.rows / 2));
  }

  /**
   * Get world coordinates for player spawn
   */
  public getSpawnPosition(): { x: number; y: number } {
    // Spawn player in safe promenade area (Col 10, Row 10)
    return IsoMath.gridToWorld(10, 10);
  }
}
