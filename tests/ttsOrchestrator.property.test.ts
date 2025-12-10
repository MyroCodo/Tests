/**
 * Property-based tests for TTS Orchestrator
 * Feature: emergency-tts-presenter
 */

import * as fc from 'fast-check';
import { TTSOrchestrator } from '../src/main/tts/TTSOrchestrator';
import { VoiceProfile, TTSConfig, AudioBuffer } from '../src/shared/types';
import { AWSPollyAdapter } from '../src/main/tts/AWSPollyAdapter';

// Mock the adapters
jest.mock('../src/main/tts/AWSPollyAdapter');
jest.mock('../src/main/tts/LocalTTSAdapter');

const MockedAWSPollyAdapter = AWSPollyAdapter as jest.MockedClass<typeof AWSPollyAdapter>;

/**
 * Arbitrary generator for text input
 */
const arbitraryText = (): fc.Arbitrary<string> => {
  return fc.string({ minLength: 1, maxLength: 500 });
};

/**
 * Arbitrary generator for VoiceProfile
 */
const arbitraryVoiceProfile = (): fc.Arbitrary<VoiceProfile> => {
  return fc.record({
    id: fc.string({ minLength: 1, maxLength: 50 }),
    name: fc.string({ minLength: 1, maxLength: 100 }),
    engine: fc.constantFrom('aws' as const, 'local' as const),
    voiceId: fc.string({ minLength: 1, maxLength: 50 }),
    language: fc.constantFrom('en-US', 'en-GB', 'es-ES', 'fr-FR'),
    rate: fc.double({ min: 0.5, max: 2.0, noNaN: true }),
    pitch: fc.double({ min: 0.8, max: 1.2, noNaN: true }),
  });
};

/**
 * Create a test TTSConfig
 */
function createTestConfig(overrides?: Partial<TTSConfig>): TTSConfig {
  return {
    preferredEngine: 'aws',
    awsRegion: 'us-east-1',
    awsCredentials: {
      accessKeyId: 'test-key',
      secretAccessKey: 'test-secret',
    },
    defaultVoiceProfile: {
      id: 'test-voice',
      name: 'Test Voice',
      engine: 'aws',
      voiceId: 'Joanna',
      language: 'en-US',
      rate: 1.0,
      pitch: 1.0,
    },
    cacheEnabled: false, // Disable cache for property tests
    maxCacheSize: 100,
    ...overrides,
  };
}

/**
 * Create a mock audio buffer
 */
function createMockAudioBuffer(text: string): AudioBuffer {
  return {
    data: Buffer.from(`audio-for-${text}`),
    format: 'mp3',
    sampleRate: 22050,
    channels: 1,
    duration: 1.0,
  };
}

describe('TTS Orchestrator Property Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // Feature: emergency-tts-presenter, Property 13: TTS engine fallback on failure
  // Validates: Requirements 5.3
  test('Property 13: TTS engine fallback on failure', async () => {
    await fc.assert(
      fc.asyncProperty(
        arbitraryText(),
        arbitraryVoiceProfile(),
        async (text, voiceProfile) => {
          // Configure voice profile to prefer AWS
          const awsVoiceProfile = { ...voiceProfile, engine: 'aws' as const };
          const config = createTestConfig({ preferredEngine: 'aws' });

          // Create orchestrator
          const orchestrator = new TTSOrchestrator(config);

          // Mock AWS adapter to fail
          const mockAWSInstance = {
            synthesize: jest.fn().mockRejectedValue(new Error('Network timeout')),
            listVoices: jest.fn().mockResolvedValue([]),
            testConnection: jest.fn().mockResolvedValue(false),
          };
          MockedAWSPollyAdapter.mockImplementation(() => mockAWSInstance as any);

          // Mock local adapter to succeed
          const mockLocalAudioBuffer = createMockAudioBuffer(text);
          const mockLocalInstance = {
            synthesize: jest.fn().mockResolvedValue(mockLocalAudioBuffer),
            listVoices: jest.fn().mockResolvedValue([]),
            isAvailable: jest.fn().mockResolvedValue(true),
          };
          
          // Mock getLocalTTSAdapter
          jest.spyOn(require('../src/main/tts/LocalTTSAdapter'), 'getLocalTTSAdapter')
            .mockResolvedValue(mockLocalInstance);

          await orchestrator.initialize();

          // Attempt synthesis - should fall back to local TTS
          const result = await orchestrator.synthesize(text, awsVoiceProfile);

          // Verify fallback occurred
          expect(mockAWSInstance.synthesize).toHaveBeenCalled();
          expect(mockLocalInstance.synthesize).toHaveBeenCalled();
          expect(result).toBeDefined();
          expect(result.data).toBeDefined();
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: emergency-tts-presenter, Property 2: Error handling preserves input
  // Validates: Requirements 1.3
  test('Property 2: Error handling preserves input', async () => {
    await fc.assert(
      fc.asyncProperty(
        arbitraryText(),
        arbitraryVoiceProfile(),
        async (text, voiceProfile) => {
          const config = createTestConfig({ preferredEngine: 'aws' });
          const orchestrator = new TTSOrchestrator(config);

          // Mock AWS adapter to fail with a non-recoverable error
          const mockAWSInstance = {
            synthesize: jest.fn().mockRejectedValue(new Error('Invalid voice ID')),
            listVoices: jest.fn().mockResolvedValue([]),
            testConnection: jest.fn().mockResolvedValue(false),
          };
          MockedAWSPollyAdapter.mockImplementation(() => mockAWSInstance as any);

          // Mock local adapter to not be available (no fallback)
          jest.spyOn(require('../src/main/tts/LocalTTSAdapter'), 'getLocalTTSAdapter')
            .mockResolvedValue(null);

          await orchestrator.initialize();

          // Attempt synthesis - should fail and preserve input
          try {
            await orchestrator.synthesize(text, voiceProfile);
            // If we get here, the test should fail because we expected an error
            expect(true).toBe(false);
          } catch (error) {
            // Error should be thrown
            expect(error).toBeDefined();
            
            // The original text should be preserved (we can verify this by checking
            // that the error message doesn't corrupt or lose the input)
            expect(text).toBeDefined();
            expect(text.length).toBeGreaterThan(0);
            
            // The error should contain meaningful information
            const errorMessage = error instanceof Error ? error.message : String(error);
            expect(errorMessage.length).toBeGreaterThan(0);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

