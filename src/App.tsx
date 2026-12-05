/**
 * REAL WORLD – Đà Nẵng 3D Open World Game (V2.0 Graphics Overhaul Edition)
 * Thành phố Đà Nẵng bán chân thực: Cầu Rồng, Cầu Quay Sông Hàn, Cầu Trần Thị Lý,
 * Tượng Cá Chép Hóa Rồng, Bán Đảo Sơn Trà, Chợ Hàn & Bãi Biển Mỹ Khê.
 */
import { useEffect, useRef, useState } from 'react';
import { Game } from './core/Game';
import { TitleScreen } from './ui/TitleScreen';
import { GameOverlay } from './ui/GameOverlay';
import { VirtualJoystick } from './ui/VirtualJoystick';
import { CharacterModal } from './ui/CharacterModal';
import { CityAssetModal } from './ui/CityAssetModal';
import { WorldMapModal } from './ui/WorldMapModal';
import {
  GameScreenState,
  GraphicsQuality,
  LandmarkLocation,
  PlayerStats,
  TimeOfDay,
  WeatherCondition,
} from './types/game';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameRef = useRef<Game | null>(null);

  const [screenState, setScreenState] = useState<GameScreenState>('TITLE');
  const [selectedTime, setSelectedTime] = useState<TimeOfDay>('sunset');
  const [selectedWeather, setSelectedWeather] = useState<WeatherCondition>('clear');
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>('high');
  const [isMuted, setIsMuted] = useState(false);
  const [playerCoords, setPlayerCoords] = useState({ x: 88.2, z: 25.6, rotY: -1.86 });
  const [scooterCoords, setScooterCoords] = useState({ x: 86.5, z: 36.2 });
  const [activeDiscovery, setActiveDiscovery] = useState<LandmarkLocation | null>(null);
  const [isCharacterModalOpen, setIsCharacterModalOpen] = useState(false);
  const [isCityAssetModalOpen, setIsCityAssetModalOpen] = useState(false);
  const [isWorldMapOpen, setIsWorldMapOpen] = useState(false);
  const [activeModelName, setActiveModelName] = useState(
    'Lữ Khách Trẻ Đà Nẵng (Streetwear 3D)'
  );
  const [isPointerLocked, setIsPointerLocked] = useState(false);

  const [stats, setStats] = useState<PlayerStats>({
    level: 1,
    xp: 50,
    maxXp: 100,
    moneyVnd: 90000,
    stamina: 100,
    maxStamina: 100,
    speed: 0,
    speedKmh: 0,
    isGrounded: true,
    isSprinting: false,
    isRiding: false,
    nearScooter: true,
    currentLandmark: 'Ven Bờ Đông Sông Hàn · Trần Hưng Đạo',
  });

  useEffect(() => {
    if (!canvasRef.current) return;

    const game = new Game(canvasRef.current);
    gameRef.current = game;

    game.inputManager.onToggleMap = () => {
      if (game.gameState === 'PLAYING') {
        game.inputManager.exitPointerLock();
        setIsWorldMapOpen((prev) => !prev);
      }
    };

    game.setCallbacks(
      (newStats, px, pz, protY, sx, sz, modelName) => {
        setStats({ ...newStats });
        setPlayerCoords({ x: px, z: pz, rotY: protY });
        setScooterCoords({ x: sx, z: sz });
        setActiveModelName(modelName);
        setIsPointerLocked(game.inputManager.isPointerLocked);
      },
      (landmark) => {
        setActiveDiscovery(landmark);
      }
    );

    game.setTimeOfDay('sunset');
    game.setWeatherCondition('clear');
    game.setGraphicsQuality('high');

    return () => {
      game.destroy();
      gameRef.current = null;
    };
  }, []);

  const handleStartGame = () => {
    if (gameRef.current) {
      gameRef.current.startGame();
      setScreenState('PLAYING');
    }
  };

  const handleSelectTime = (time: TimeOfDay) => {
    setSelectedTime(time);
    if (gameRef.current) {
      gameRef.current.setTimeOfDay(time);
    }
  };

  const handleSelectWeather = (weather: WeatherCondition) => {
    setSelectedWeather(weather);
    if (gameRef.current) {
      gameRef.current.setWeatherCondition(weather);
    }
  };

  const handleSelectGraphicsQuality = (quality: GraphicsQuality) => {
    setGraphicsQuality(quality);
    if (gameRef.current) {
      gameRef.current.setGraphicsQuality(quality);
    }
  };

  const handleTriggerDragonShow = (mode: 'fire' | 'water') => {
    if (gameRef.current) {
      gameRef.current.triggerDragonShow(mode);
    }
  };

  const handleToggleHanBridge = () => {
    if (gameRef.current) {
      gameRef.current.toggleHanBridgeSwing();
    }
  };

  const handleToggleMute = () => {
    if (gameRef.current) {
      const muted = gameRef.current.audioEngine.toggleMute();
      setIsMuted(muted);
    }
  };

  const handleTogglePointerLock = () => {
    if (!gameRef.current) return;
    if (gameRef.current.inputManager.isPointerLocked) {
      gameRef.current.inputManager.exitPointerLock();
    } else {
      gameRef.current.inputManager.requestPointerLock();
    }
  };

  const handleToggleVehicle = () => {
    if (gameRef.current) {
      gameRef.current.toggleVehicle();
    }
  };

  const handleToggleCheckin = () => {
    if (gameRef.current) {
      gameRef.current.toggleCheckinView();
    }
  };

  const handleFastTravel = (x: number, z: number) => {
    if (gameRef.current) {
      gameRef.current.teleportTo(x, z);
    }
  };

  const handleVirtualMove = (dirX: number, dirY: number) => {
    if (gameRef.current) {
      gameRef.current.inputManager.setVirtualMove(dirX, dirY);
    }
  };

  const handleVirtualAction = (
    action: 'sprint' | 'jump' | 'interact' | 'toggleVehicle',
    active: boolean
  ) => {
    if (gameRef.current) {
      gameRef.current.inputManager.setVirtualAction(action, active);
    }
  };

  const handleVirtualCameraLook = (dx: number, dy: number) => {
    if (gameRef.current) {
      gameRef.current.inputManager.addLookDelta(dx, dy);
    }
  };

  const handleCharacterModelChanged = () => {
    if (gameRef.current) {
      setActiveModelName(gameRef.current.getPlayer().getActiveModelName());
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 font-sans select-none">
      {/* Isolated Full-Viewport WebGL 3D Canvas */}
      <div className="absolute inset-0 w-full h-full">
        <canvas ref={canvasRef} className="block w-full h-full outline-none" />
      </div>

      {/* Title Screen over Cinematic 3D Dragon Bridge Flyby */}
      {screenState === 'TITLE' && (
        <TitleScreen
          onStart={handleStartGame}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          selectedTime={selectedTime}
          onSelectTime={handleSelectTime}
          selectedWeather={selectedWeather}
          onSelectWeather={handleSelectWeather}
        />
      )}

      {/* Active 3D Gameplay HUD & Touch Controls */}
      {screenState === 'PLAYING' && (
        <>
          <GameOverlay
            stats={stats}
            playerX={playerCoords.x}
            playerZ={playerCoords.z}
            playerRotY={playerCoords.rotY}
            scooterX={scooterCoords.x}
            scooterZ={scooterCoords.z}
            landmarks={gameRef.current?.landmarks || []}
            selectedTime={selectedTime}
            onSelectTime={handleSelectTime}
            selectedWeather={selectedWeather}
            onSelectWeather={handleSelectWeather}
            graphicsQuality={graphicsQuality}
            onSelectGraphicsQuality={handleSelectGraphicsQuality}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            activeDiscovery={activeDiscovery}
            onDismissDiscovery={() => setActiveDiscovery(null)}
            onOpenCharacterModal={() => {
              gameRef.current?.inputManager.exitPointerLock();
              setIsCharacterModalOpen(true);
            }}
            onOpenCityAssetModal={() => {
              gameRef.current?.inputManager.exitPointerLock();
              setIsCityAssetModalOpen(true);
            }}
            onOpenWorldMap={() => {
              gameRef.current?.inputManager.exitPointerLock();
              setIsWorldMapOpen(true);
            }}
            onToggleVehicle={handleToggleVehicle}
            activeModelName={activeModelName}
            onTogglePointerLock={handleTogglePointerLock}
            isPointerLocked={isPointerLocked}
            onTriggerDragonShow={handleTriggerDragonShow}
            onToggleHanBridge={handleToggleHanBridge}
            onToggleCheckin={handleToggleCheckin}
          />

          <VirtualJoystick
            onMove={handleVirtualMove}
            onAction={handleVirtualAction}
            onCameraLook={handleVirtualCameraLook}
            isRiding={stats.isRiding}
            onOpenWorldMap={() => setIsWorldMapOpen(true)}
          />
        </>
      )}

      {/* Interactive Full-City Đà Nẵng World Map & Fast Travel Modal */}
      <WorldMapModal
        isOpen={isWorldMapOpen}
        onClose={() => setIsWorldMapOpen(false)}
        playerX={playerCoords.x}
        playerZ={playerCoords.z}
        playerRotY={playerCoords.rotY}
        scooterX={scooterCoords.x}
        scooterZ={scooterCoords.z}
        isRiding={stats.isRiding}
        landmarks={gameRef.current?.landmarks || []}
        onFastTravel={handleFastTravel}
        hanBridgeAngleDeg={stats.hanBridgeAngleDeg ?? 0}
      />

      {/* 3D Character GLB Preset & Custom Loader Modal */}
      {gameRef.current && (
        <CharacterModal
          player={gameRef.current.getPlayer()}
          isOpen={isCharacterModalOpen}
          onClose={() => setIsCharacterModalOpen(false)}
          onModelChanged={handleCharacterModelChanged}
        />
      )}

      {/* 3D Urban City Asset Manifest & GLB Replacement Modal */}
      <CityAssetModal
        isOpen={isCityAssetModalOpen}
        onClose={() => setIsCityAssetModalOpen(false)}
      />
    </div>
  );
}
