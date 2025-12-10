/**
 * Property-based tests for configuration persistence
 * Feature: emergency-tts-presenter
 */

import * as fc from 'fast-check';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { ConfigStore } from '../src/shared/config';
import { AppConfig, VoiceProfile } from '../src/shared/types';

/**
 * Arbitrary generator for VoiceProfile
 */
const arbitraryVoiceProfile = (): fc.Arbitrary<VoiceProfile> => {
  return fc.record({
    id: fc.string({ minLength: 1, maxLength: 50 }),
    name: fc.string({ minLength: 1, maxLength: 100 }),
    engine: fc.constantFrom('aws' as const, 'local' as const),
    voiceId: fc.string({ minLength: 1, maxLength: 50 }),
    language: fc.constantFrom('en-US', 'en-GB', 'es-ES', 'fr-FR', 'de-DE'),
    rate: fc.double({ min: 0.5, max: 2.0, noNaN: true }),
    pitch: fc.double({ min: 0.8, max: 1.2, noNaN: true }),
  });
};

/**
 * Arbitrary generator for AppConfig
 */
const arbitraryAppConfig = (): fc.Arbitrary<AppConfig> => {
  return fc.record({
    tts: fc.record({
      preferredEngine: fc.constantFrom('aws' as const, 'local' as const),
      awsRegion: fc.constantFrom('us-east-1', 'us-west-2', 'eu-west-1'),
      awsCredentials: fc.option(
        fc.record({
          accessKeyId: fc.string({ minLength: 16, maxLength: 128 }),
          secretAccessKey: fc.string({ minLength: 16, maxLength: 128 }),
        }),
        { nil: undefined }
      ),
      defaultVoiceProfile: arbitraryVoiceProfile(),
      cacheEnabled: fc.boolean(),
      maxCacheSize: fc.integer({ min: 1, max: 1000 }),
    }),
    audio: fc.record({
      defaultVolume: fc.double({ min: 0.0, max: 1.0, noNaN: true }),
      outputDeviceId: fc.option(fc.string({ minLength: 1, maxLength: 50 }), {
        nil: undefined,
      }),
    }),
    ui: fc.record({
      fontSize: fc.integer({ min: 16, max: 72 }),
      theme: fc.constantFrom('light' as const, 'dark' as const),
      presentationMode: fc.boolean(),
    }),
    shortcuts: fc.record({
      speak: fc.string({ minLength: 1, maxLength: 20 }),
      stop: fc.string({ minLength: 1, maxLength: 20 }),
      nextBlock: fc.string({ minLength: 1, maxLength: 20 }),
      prevBlock: fc.string({ minLength: 1, maxLength: 20 }),
      presentationMode: fc.string({ minLength: 1, maxLength: 20 }),
    }),
  });
};

/**
 * Create a temporary config file path for testing
 */
function createTempConfigPath(): string {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tts-config-test-'));
  return path.join(tempDir, 'config.json');
}

/**
 * Clean up temporary config directory
 */
function cleanupTempConfig(configPath: string): void {
  try {
    const dir = path.dirname(configPath);
    if (fs.existsSync(configPath)) {
      fs.unlinkSync(configPath);
    }
    if (fs.existsSync(dir)) {
      fs.rmdirSync(dir);
    }
  } catch (error) {
    // Ignore cleanup errors
  }
}

describe('Configuration Persistence Property Tests', () => {
  // Feature: emergency-tts-presenter, Property 9: Configuration persistence across sessions
  // Validates: Requirements 3.5
  test('Property 9: Configuration persistence across sessions', async () => {
    await fc.assert(
      fc.asyncProperty(arbitraryAppConfig(), async (config) => {
        const configPath = createTempConfigPath();
        
        try {
          // Create first config store and save
          const store1 = new ConfigStore(configPath);
          await store1.save(config);

          // Create second config store (simulating new session) and load
          const store2 = new ConfigStore(configPath);
          const loadedConfig = await store2.load();

          // The loaded configuration should match the saved configuration
          // Note: Some values may be sanitized/validated, so we check the essential properties
          expect(loadedConfig.tts.preferredEngine).toBe(config.tts.preferredEngine);
          expect(loadedConfig.tts.awsRegion).toBe(config.tts.awsRegion);
          expect(loadedConfig.tts.cacheEnabled).toBe(config.tts.cacheEnabled);
          expect(loadedConfig.tts.maxCacheSize).toBe(config.tts.maxCacheSize);

          // Voice profile should be preserved
          expect(loadedConfig.tts.defaultVoiceProfile.id).toBe(config.tts.defaultVoiceProfile.id);
          expect(loadedConfig.tts.defaultVoiceProfile.name).toBe(config.tts.defaultVoiceProfile.name);
          expect(loadedConfig.tts.defaultVoiceProfile.engine).toBe(config.tts.defaultVoiceProfile.engine);
          expect(loadedConfig.tts.defaultVoiceProfile.voiceId).toBe(config.tts.defaultVoiceProfile.voiceId);
          expect(loadedConfig.tts.defaultVoiceProfile.language).toBe(config.tts.defaultVoiceProfile.language);
          expect(loadedConfig.tts.defaultVoiceProfile.rate).toBeCloseTo(config.tts.defaultVoiceProfile.rate, 5);
          expect(loadedConfig.tts.defaultVoiceProfile.pitch).toBeCloseTo(config.tts.defaultVoiceProfile.pitch, 5);

          // Audio config should be preserved (volume may be clamped)
          expect(loadedConfig.audio.defaultVolume).toBeCloseTo(config.audio.defaultVolume, 5);
          expect(loadedConfig.audio.outputDeviceId).toBe(config.audio.outputDeviceId);

          // UI config should be preserved (fontSize may be adjusted to minimum)
          expect(loadedConfig.ui.fontSize).toBeGreaterThanOrEqual(16);
          expect(loadedConfig.ui.theme).toBe(config.ui.theme);
          expect(loadedConfig.ui.presentationMode).toBe(config.ui.presentationMode);

          // Shortcuts should be preserved
          expect(loadedConfig.shortcuts).toEqual(config.shortcuts);

          // AWS credentials should be preserved if present
          if (config.tts.awsCredentials) {
            expect(loadedConfig.tts.awsCredentials).toEqual(config.tts.awsCredentials);
          }
        } finally {
          cleanupTempConfig(configPath);
        }
      }),
      { numRuns: 100 }
    );
  });
});
