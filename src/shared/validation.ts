/**
 * Validation functions for voice parameters and other data
 */

import { VoiceProfile, AudioFormat } from './types';

/**
 * Voice parameter constraints
 */
export const VOICE_CONSTRAINTS = {
  RATE_MIN: 0.5,
  RATE_MAX: 2.0,
  PITCH_MIN: 0.8,
  PITCH_MAX: 1.2,
  VOLUME_MIN: 0.0,
  VOLUME_MAX: 1.0,
} as const;

/**
 * Validation result
 */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Validates speech rate parameter
 * @param rate - Speech rate value to validate
 * @returns true if rate is within valid bounds (0.5 to 2.0)
 */
export function isValidRate(rate: number): boolean {
  return (
    typeof rate === 'number' &&
    !isNaN(rate) &&
    rate >= VOICE_CONSTRAINTS.RATE_MIN &&
    rate <= VOICE_CONSTRAINTS.RATE_MAX
  );
}

/**
 * Validates pitch parameter
 * @param pitch - Pitch value to validate
 * @returns true if pitch is within valid bounds (0.8 to 1.2)
 */
export function isValidPitch(pitch: number): boolean {
  return (
    typeof pitch === 'number' &&
    !isNaN(pitch) &&
    pitch >= VOICE_CONSTRAINTS.PITCH_MIN &&
    pitch <= VOICE_CONSTRAINTS.PITCH_MAX
  );
}

/**
 * Validates volume parameter
 * @param volume - Volume value to validate
 * @returns true if volume is within valid bounds (0.0 to 1.0)
 */
export function isValidVolume(volume: number): boolean {
  return (
    typeof volume === 'number' &&
    !isNaN(volume) &&
    volume >= VOICE_CONSTRAINTS.VOLUME_MIN &&
    volume <= VOICE_CONSTRAINTS.VOLUME_MAX
  );
}

/**
 * Validates a complete voice profile
 * @param profile - Voice profile to validate
 * @returns ValidationResult with any errors found
 */
export function validateVoiceProfile(profile: VoiceProfile): ValidationResult {
  const errors: string[] = [];

  if (!profile.id || typeof profile.id !== 'string') {
    errors.push('Voice profile must have a valid id');
  }

  if (!profile.name || typeof profile.name !== 'string') {
    errors.push('Voice profile must have a valid name');
  }

  if (profile.engine !== 'aws' && profile.engine !== 'local') {
    errors.push('Voice profile engine must be either "aws" or "local"');
  }

  if (!profile.voiceId || typeof profile.voiceId !== 'string') {
    errors.push('Voice profile must have a valid voiceId');
  }

  if (!profile.language || typeof profile.language !== 'string') {
    errors.push('Voice profile must have a valid language');
  }

  if (!isValidRate(profile.rate)) {
    errors.push(
      `Voice profile rate must be between ${VOICE_CONSTRAINTS.RATE_MIN} and ${VOICE_CONSTRAINTS.RATE_MAX}`
    );
  }

  if (!isValidPitch(profile.pitch)) {
    errors.push(
      `Voice profile pitch must be between ${VOICE_CONSTRAINTS.PITCH_MIN} and ${VOICE_CONSTRAINTS.PITCH_MAX}`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validates audio format
 * @param format - Audio format to validate
 * @returns true if format is supported
 */
export function isValidAudioFormat(format: string): format is AudioFormat {
  return format === 'mp3' || format === 'wav' || format === 'pcm';
}

/**
 * Clamps a value between min and max bounds
 * @param value - Value to clamp
 * @param min - Minimum bound
 * @param max - Maximum bound
 * @returns Clamped value
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Clamps rate to valid bounds
 * @param rate - Rate value to clamp
 * @returns Rate clamped to valid range
 */
export function clampRate(rate: number): number {
  return clamp(rate, VOICE_CONSTRAINTS.RATE_MIN, VOICE_CONSTRAINTS.RATE_MAX);
}

/**
 * Clamps pitch to valid bounds
 * @param pitch - Pitch value to clamp
 * @returns Pitch clamped to valid range
 */
export function clampPitch(pitch: number): number {
  return clamp(pitch, VOICE_CONSTRAINTS.PITCH_MIN, VOICE_CONSTRAINTS.PITCH_MAX);
}

/**
 * Clamps volume to valid bounds
 * @param volume - Volume value to clamp
 * @returns Volume clamped to valid range
 */
export function clampVolume(volume: number): number {
  return clamp(volume, VOICE_CONSTRAINTS.VOLUME_MIN, VOICE_CONSTRAINTS.VOLUME_MAX);
}
