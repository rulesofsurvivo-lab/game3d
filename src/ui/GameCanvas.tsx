/**
 * GameCanvas: React wrapper for Phaser 3 Game Instance
 * Mounts full-screen 2D WebGL/Canvas with automatic resize handling and lifecycle cleanup.
 */
import React, { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { CityScene } from '../game/scenes/CityScene';

interface GameCanvasProps {
  onGameReady?: () => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({ onGameReady }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Configure Phaser 3 Game instance
    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      width: window.innerWidth,
      height: window.innerHeight,
      parent: containerRef.current,
      backgroundColor: '#090d16',
      pixelArt: false, // Smooth anti-aliased rendering for high-definition 2D anime
      roundPixels: true,
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      physics: {
        default: 'arcade',
        arcade: {
          gravity: { x: 0, y: 0 },
          debug: false,
        },
      },
      scene: [CityScene],
    };

    const game = new Phaser.Game(config);
    gameRef.current = game;

    if (onGameReady) {
      onGameReady();
    }

    // Clean up Phaser game on unmount
    return () => {
      game.destroy(true);
      gameRef.current = null;
    };
  }, [onGameReady]);

  return (
    <div
      ref={containerRef}
      id="phaser-game-container"
      className="absolute inset-0 w-full h-full overflow-hidden bg-slate-950 select-none touch-none"
    />
  );
};
