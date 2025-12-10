/**
 * Property-based tests for audio caching
 * Feature: emergency-tts-presenter
 */

import * as fc from 'fast-check';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { AudioCache } from '../src/shared/audioCache';
import { VoiceProfile, AudioBuffer, AudioFormat } from '../src/shared/types';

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
 * Arbitrary generator for AudioBuffer
 */
const arbitraryAudioBuffer = (): fc.Arbitrary<AudioBuffer> => {
  return fc.record({
    data: fc.uint8Array({ minLength: 100, maxLength: 10000 }).map(arr => Buffer.from(arr)),
    format: fc.constantFrom('mp3' as const, 'wav' as const, 'pcm' as const),
    sampleRate: fc.constantFrom(16000, 22050, 44100, 48000),
    channels: fc.constantFrom(1, 2),
    duration: fc.double({ min: 0.1, max: 60.0, noNaN: true }),
  });
};

/**
 * Arbitrary generator for text input
 */
const arbitraryText = (): fc.Arbitrary<string> => {
  return fc.string({ minLength: 1, maxLength: 500 });
};

/**
 * Create a temporary cache directory for testing
 */
function createTempCacheDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'tts-cache-test-'));
}

/**
 * Clean up temporary cache directory
 */
function cleanupTempCache(cacheDir: string): void {
  try {
    if (fs.existsSync(cacheDir)) {
      const files = fs.readdirSync(cacheDir);
      for (const file of files) {
        fs.unlinkSync(path.join(cacheDir, file));
      }
      fs.rmdirSync(cacheDir);
    }
  } catch (error) {
    // Ignore cleanup errors
  }
}

describe('Audio Cache Property Tests', () => {
  // Feature: emergency-tts-presenter, Property 14: Audio caching for repeated text
  // Validates: Requirements 5.4
  test('Property 14: Audio caching for repeated text', async () => {
    await fc.assert(
      fc.asyncProperty(
        arbitraryText(),
        arbitraryVoiceProfile(),
        arbitraryAudioBuffer(),
        async (text, voiceProfile, audioBuffer) => {
          const cacheDir = createTempCacheDir();
          
          try {
            const cache = new AudioCache(cacheDir, 100);
            await cache.initialize();

            // First synthesis - cache miss
            const firstResult = await cache.get(text, voiceProfile);
            expect(firstResult).toBeNull();

            // Store audio in cache
            await cache.set(text, voiceProfile, audioBuffer);

            // Second synthesis - cache hit
            const secondResult = await cache.get(text, voiceProfile);
            expect(secondResult).not.toBeNull();

            // The cached audio should match the original
            if (secondResult) {
              expect(secondResult.data.equals(audioBuffer.data)).toBe(true);
              expect(secondResult.format).toBe(audioBuffer.format);
            }

            // Third access - should still be cached
            const thirdResult = await cache.get(text, voiceProfile);
            expect(thirdResult).not.toBeNull();
            
            if (thirdResult) {
              expect(thirdResult.data.equals(audioBuffer.data)).toBe(true);
            }
          } finally {
            cleanupTempCache(cacheDir);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Cache key uniqueness for different voice parameters', async () => {
    await fc.assert(
      fc.asyncProperty(
        arbitraryText(),
        arbitraryVoiceProfile(),
        arbitraryVoiceProfile(),
        arbitraryAudioBuffer(),
        arbitraryAudioBuffer(),
        async (text, voiceProfile1, voiceProfile2, audioBuffer1, audioBuffer2) => {
          // Skip if voice profiles are identical
          const key1 = JSON.stringify({
            voiceId: voiceProfile1.voiceId,
            engine: voiceProfile1.engine,
            rate: voiceProfile1.rate,
            pitch: voiceProfile1.pitch,
            language: voiceProfile1.language,
          });
          const key2 = JSON.stringify({
            voiceId: voiceProfile2.voiceId,
            engine: voiceProfile2.engine,
            rate: voiceProfile2.rate,
            pitch: voiceProfile2.pitch,
            language: voiceProfile2.language,
          });
          
          fc.pre(key1 !== key2); // Only test when voice profiles differ

          const cacheDir = createTempCacheDir();
          
          try {
            const cache = new AudioCache(cacheDir, 100);
            await cache.initialize();

            // Store audio with first voice profile
            await cache.set(text, voiceProfile1, audioBuffer1);

            // Store audio with second voice profile (same text)
            await cache.set(text, voiceProfile2, audioBuffer2);

            // Retrieve with first voice profile
            const result1 = await cache.get(text, voiceProfile1);
            expect(result1).not.toBeNull();
            if (result1) {
              expect(result1.data.equals(audioBuffer1.data)).toBe(true);
            }

            // Retrieve with second voice profile
            const result2 = await cache.get(text, voiceProfile2);
            expect(result2).not.toBeNull();
            if (result2) {
              expect(result2.data.equals(audioBuffer2.data)).toBe(true);
            }
          } finally {
            cleanupTempCache(cacheDir);
          }
        }
      ),
      { numRuns: 50 }
    );
  });

  test('Property: Cache persistence across instances', async () => {
    await fc.assert(
      fc.asyncProperty(
        arbitraryText(),
        arbitraryVoiceProfile(),
        arbitraryAudioBuffer(),
        async (text, voiceProfile, audioBuffer) => {
          const cacheDir = createTempCacheDir();
          
          try {
            // First cache instance
            const cache1 = new AudioCache(cacheDir, 100);
            await cache1.initialize();
            await cache1.set(text, voiceProfile, audioBuffer);

            // Second cache instance (simulating app restart)
            const cache2 = new AudioCache(cacheDir, 100);
            await cache2.initialize();
            
            // Should retrieve cached audio from first instance
            const result = await cache2.get(text, voiceProfile);
            expect(result).not.toBeNull();
            
            if (result) {
              expect(result.data.equals(audioBuffer.data)).toBe(true);
              expect(result.format).toBe(audioBuffer.format);
            }
          } finally {
            cleanupTempCache(cacheDir);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
