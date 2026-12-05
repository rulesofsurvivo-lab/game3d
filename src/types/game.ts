/**
 * Types and interfaces for REAL WORLD 3D Open World Game
 */

export interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  jump: boolean;
  interact: boolean;
  toggleVehicle: boolean;
  // Mouse / Touch look deltas
  lookDeltaX: number;
  lookDeltaY: number;
}

export type TimeOfDay = 'morning' | 'noon' | 'sunset' | 'night';

export type WeatherCondition = 'clear' | 'cloudy' | 'rain';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export type TraversalMode = 'on_foot' | 'scooter';

export interface WeatherSettings {
  timeOfDay: TimeOfDay;
  weatherCondition: WeatherCondition;
  sunElevation: number; // in radians
  sunAzimuth: number;
  sunColor: string;
  sunIntensity: number;
  skyColor: string;
  groundFogColor: string;
  dragonLightIntensity: number;
  streetLightIntensity: number;
  wetness: number;
}

export type GameScreenState = 'TITLE' | 'PLAYING' | 'PAUSED';

export interface PlayerStats {
  level: number;
  xp: number;
  maxXp: number;
  moneyVnd: number;
  stamina: number;
  maxStamina: number;
  speed: number;
  speedKmh: number;
  isGrounded: boolean;
  isSprinting: boolean;
  isRiding: boolean;
  nearScooter: boolean;
  currentLandmark: string;
  nearCheckinName?: string | null;
  isCheckinCameraActive?: boolean;
  hanBridgeSwung?: boolean;
  hanBridgeAngleDeg?: number;
}

export interface CheckinViewpoint {
  id: string;
  name: string;
  subtitle: string;
  x: number;
  z: number;
  camPos: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
  triggersDragonFire?: boolean;
}

export interface LandmarkLocation {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  x: number;
  z: number;
  radius: number;
  category?: 'bridge' | 'market' | 'beach' | 'park' | 'avenue';
}

export interface MiniMapMarker {
  id: string;
  label: string;
  x: number;
  z: number;
  color: string;
  type: 'player' | 'bridge' | 'viewpoint' | 'park' | 'shop' | 'market' | 'beach' | 'scooter';
}

