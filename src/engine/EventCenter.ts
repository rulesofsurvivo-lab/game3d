/**
 * EventCenter: Event bus bridge between Phaser 3 and React UI
 */
import Phaser from 'phaser';

export const EventCenter = new Phaser.Events.EventEmitter();

export const GAME_EVENTS = {
  PLAYER_MOVED: 'player_moved',
  STATS_UPDATED: 'stats_updated',
  VIRTUAL_JOYSTICK_MOVE: 'virtual_joystick_move',
  VIRTUAL_JOYSTICK_ACTION: 'virtual_joystick_action',
  QUEST_UPDATED: 'quest_updated',
  ZONE_CHANGED: 'zone_changed',
  INTERACTION_AVAILABLE: 'interaction_available',
  INTERACTION_TRIGGERED: 'interaction_triggered',
  TIME_CHANGED: 'time_changed',
  LANDMARK_DISCOVERED: 'landmark_discovered',
  SCENE_READY: 'scene_ready',
} as const;
