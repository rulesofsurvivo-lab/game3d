/**
 * IsoMath: Mathematical transformations for true 2:1 Isometric Projection
 * Tile width: 128px, Tile height: 64px (2:1 diamond isometric ratio)
 */

export const TILE_WIDTH = 128;
export const TILE_HEIGHT = 64;
export const HALF_WIDTH = TILE_WIDTH / 2; // 64
export const HALF_HEIGHT = TILE_HEIGHT / 2; // 32

export interface GridCoord {
  col: number;
  row: number;
}

export interface WorldCoord {
  x: number;
  y: number;
}

export class IsoMath {
  /**
   * Convert grid coordinates (col, row) to world screen position (x, y)
   * @param col Column index in isometric grid
   * @param row Row index in isometric grid
   * @param elevation Vertical elevation offset (pixels up)
   */
  public static gridToWorld(col: number, row: number, elevation: number = 0): WorldCoord {
    return {
      x: (col - row) * HALF_WIDTH,
      y: (col + row) * HALF_HEIGHT - elevation,
    };
  }

  /**
   * Convert world screen position (x, y) to grid coordinates (col, row)
   * @param worldX World screen X
   * @param worldY World screen Y
   */
  public static worldToGrid(worldX: number, worldY: number): GridCoord {
    const normX = worldX / HALF_WIDTH;
    const normY = worldY / HALF_HEIGHT;

    const col = (normX + normY) / 2;
    const row = (normY - normX) / 2;

    return {
      col: Math.floor(col),
      row: Math.floor(row),
    };
  }

  /**
   * Calculate precise 2D depth for sorting
   * Objects lower on screen (larger Y) must render in front of objects higher on screen.
   * @param footY The Y-coordinate of the contact foot/base anchor
   * @param layerOffset Layer index priority (0 for ground, 1 for objects, 2 for foreground)
   */
  public static calculateDepth(footY: number, layerOffset: number = 0): number {
    return footY + layerOffset * 10000;
  }

  /**
   * Determine isometric movement angle (8 directions)
   * Returns angle in degrees and direction name
   */
  public static getDirection8(vx: number, vy: number): {
    dir: 'S' | 'SE' | 'E' | 'NE' | 'N' | 'NW' | 'W' | 'SW';
    angleDeg: number;
    angleIndex: number; // 0 to 7 matching 8-dir sprite sheet rows
  } {
    if (Math.abs(vx) < 0.001 && Math.abs(vy) < 0.001) {
      return { dir: 'S', angleDeg: 90, angleIndex: 4 }; // Default facing south
    }

    let angle = (Math.atan2(vy, vx) * 180) / Math.PI; // -180 to 180
    if (angle < 0) angle += 360; // 0 to 360

    // In sprite sheet reference (image_697ff2e5.png):
    // 0° = East (Right)
    // 45° = South-East (Down-Right)
    // 90° = South (Down)
    // 135° = South-West (Down-Left)
    // 180° = West (Left)
    // 225° = North-West (Up-Left)
    // 270° = North (Up)
    // 315° = North-East (Up-Right)

    const octant = Math.round(angle / 45) % 8;

    const dirMap: Record<number, { dir: 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW' | 'N' | 'NE'; angleIndex: number }> = {
      0: { dir: 'E', angleIndex: 0 },
      1: { dir: 'SE', angleIndex: 1 },
      2: { dir: 'S', angleIndex: 2 },
      3: { dir: 'SW', angleIndex: 3 },
      4: { dir: 'W', angleIndex: 4 },
      5: { dir: 'NW', angleIndex: 5 },
      6: { dir: 'N', angleIndex: 6 },
      7: { dir: 'NE', angleIndex: 7 },
    };

    return {
      dir: dirMap[octant].dir,
      angleDeg: angle,
      angleIndex: dirMap[octant].angleIndex,
    };
  }
}
