/**
 * Unit tests for TTS Orchestrator
 * Requirements: 5.1, 5.2, 5.3
 */

import { TTSOrchestrator } from '../src/main/tts/TTSOrchestrator';
import { VoiceProfile, TTSConfig, AudioBuffer } from '../src/shared/types';
import { AWSPollyAdapter } from '../src/main/tts/AWSPollyAdapter';

// Mock the dependencies
jest.mock('../src/main/tts/AWSPollyAdapter');
jest.mock('../src/main/tts/LocalTTSAdapter');
jest.mock('../src/shared/audioCache');

const MockedAWSPollyAdapter = AWSPollyAdapter as jest.MockedClass<typeof AWSPollyAdapter>;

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
    cacheEnabled: true,
    maxCacheSize: 100,
    ...overrides,
  };
}

/**
 * Create a test voice profile
 */
function createTestVoiceProfile(overrides?: Partial<VoiceProfile>): VoiceProfile {
  return {
    id: 'test-voice',
    name: 'Test Voice',
    engine: 'aws',
    voiceId: 'Joanna',
    language: 'en-US',
    rate: 1.0,
    pitch: 1.0,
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

describe('TTSOrchestrator', () => {
  let mockCacheInstance: any;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Set up default cache mock
    mockCacheInstance = {
      initialize: jest.fn().mockResolvedValue(undefined),
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue(undefined),
      clear: jest.fn().mockResolvedValue(undefined),
      getStats: jest.fn().mockReturnValue({ entryCount: 0, totalSize: 0, maxSize: 100 }),
      generateCacheKey: jest.fn().mockReturnValue('test-key'),
    };
    
    jest.spyOn(require('../src/shared/audioCache'), 'getAudioCache')
      .mockReturnValue(mockCacheInstance);
  });

  describe('Engine selection logic', () => {
    test('should use AWS Polly when preferred engine is aws', async () => {
      const config = createTestConfig({ preferredEngine: 'aws' });
      const orchestrator = new TTSOrchestrator(config);

      const mockAudioBuffer = createMockAudioBuffer('test');
      const mockAWSInstance = {
        synthesize: jest.fn().mockResolvedValue(mockAudioBuffer),
        listVoices: jest.fn().mockResolvedValue([]),
        testConnection: jest.fn().mockResolvedValue(true),
      };
      MockedAWSPollyAdapter.mockImplementation(() => mockAWSInstance as any);

      // Mock local adapter
      jest.spyOn(require('../src/main/tts/LocalTTSAdapter'), 'getLocalTTSAdapter')
        .mockResolvedValue({
          synthesize: jest.fn().mockResolvedValue(mockAudioBuffer),
          listVoices: jest.fn().mockResolvedValue([]),
          isAvailable: jest.fn().mockResolvedValue(true),
        });

      await orchestrator.initialize();

      const voiceProfile = createTestVoiceProfile({ engine: 'aws' });
      await orchestrator.synthesize('test text', voiceProfile);

      expect(mockAWSInstance.synthesize).toHaveBeenCalled();
    });

    test('should use local TTS when preferred engine is local', async () => {
      const config = createTestConfig({ preferredEngine: 'local' });
      const orchestrator = new TTSOrchestrator(config);

      const mockAudioBuffer = createMockAudioBuffer('test');

      // Mock local adapter
      const mockLocalInstance = {
        synthesize: jest.fn().mockResolvedValue(mockAudioBuffer),
        listVoices: jest.fn().mockResolvedValue([]),
        isAvailable: jest.fn().mockResolvedValue(true),
      };
      jest.spyOn(require('../src/main/tts/LocalTTSAdapter'), 'getLocalTTSAdapter')
        .mockResolvedValue(mockLocalInstance);

      await orchestrator.initialize();

      const voiceProfile = createTestVoiceProfile({ engine: 'local' });
      await orchestrator.synthesize('test text', voiceProfile);

      expect(mockLocalInstance.synthesize).toHaveBeenCalled();
    });

    test('should respect voice profile engine setting', async () => {
      const config = createTestConfig({ preferredEngine: 'aws' });
      const orchestrator = new TTSOrchestrator(config);

      const mockAudioBuffer = createMockAudioBuffer('test');

      // Mock AWS adapter
      const mockAWSInstance = {
        synthesize: jest.fn().mockResolvedValue(mockAudioBuffer),
        listVoices: jest.fn().mockResolvedValue([]),
        testConnection: jest.fn().mockResolvedValue(true),
      };
      MockedAWSPollyAdapter.mockImplementation(() => mockAWSInstance as any);

      // Mock local adapter
      const mockLocalInstance = {
        synthesize: jest.fn().mockResolvedValue(mockAudioBuffer),
        listVoices: jest.fn().mockResolvedValue([]),
        isAvailable: jest.fn().mockResolvedValue(true),
      };
      jest.spyOn(require('../src/main/tts/LocalTTSAdapter'), 'getLocalTTSAdapter')
        .mockResolvedValue(mockLocalInstance);

      await orchestrator.initialize();

      // Use local voice profile even though preferred engine is AWS
      const voiceProfile = createTestVoiceProfile({ engine: 'local' });
      await orchestrator.synthesize('test text', voiceProfile);

      expect(mockLocalInstance.synthesize).toHaveBeenCalled();
      expect(mockAWSInstance.synthesize).not.toHaveBeenCalled();
    });
  });

  describe('Cache integration', () => {
    test('should return cached audio on cache hit', async () => {
      const config = createTestConfig();
      const orchestrator = new TTSOrchestrator(config);

      const mockAudioBuffer = createMockAudioBuffer('cached');
      
      // Override cache mock to return cached audio
      mockCacheInstance.get.mockResolvedValue(mockAudioBuffer);

      const mockAWSInstance = {
        synthesize: jest.fn().mockResolvedValue(createMockAudioBuffer('new')),
        listVoices: jest.fn().mockResolvedValue([]),
        testConnection: jest.fn().mockResolvedValue(true),
      };
      MockedAWSPollyAdapter.mockImplementation(() => mockAWSInstance as any);

      await orchestrator.initialize();

      const voiceProfile = createTestVoiceProfile();
      const result = await orchestrator.synthesize('test text', voiceProfile);

      // Should return cached audio
      expect(result).toBe(mockAudioBuffer);
      // Should not call AWS synthesize
      expect(mockAWSInstance.synthesize).not.toHaveBeenCalled();
    });

    test('should cache audio after synthesis', async () => {
      const config = createTestConfig();
      const orchestrator = new TTSOrchestrator(config);

      const mockAudioBuffer = createMockAudioBuffer('new');

      const mockAWSInstance = {
        synthesize: jest.fn().mockResolvedValue(mockAudioBuffer),
        listVoices: jest.fn().mockResolvedValue([]),
        testConnection: jest.fn().mockResolvedValue(true),
      };
      MockedAWSPollyAdapter.mockImplementation(() => mockAWSInstance as any);

      jest.spyOn(require('../src/main/tts/LocalTTSAdapter'), 'getLocalTTSAdapter')
        .mockResolvedValue({
          synthesize: jest.fn().mockResolvedValue(mockAudioBuffer),
          listVoices: jest.fn().mockResolvedValue([]),
          isAvailable: jest.fn().mockResolvedValue(true),
        });

      await orchestrator.initialize();

      const voiceProfile = createTestVoiceProfile();
      await orchestrator.synthesize('test text', voiceProfile);

      // Should cache the result
      expect(mockCacheInstance.set).toHaveBeenCalledWith('test text', voiceProfile, mockAudioBuffer);
    });

    test('should not use cache when caching is disabled', async () => {
      const config = createTestConfig({ cacheEnabled: false });
      const orchestrator = new TTSOrchestrator(config);

      const mockAudioBuffer = createMockAudioBuffer('new');
      
      // Mock cache
      const mockCacheInstance = {
        initialize: jest.fn().mockResolvedValue(undefined),
        get: jest.fn().mockResolvedValue(mockAudioBuffer),
        set: jest.fn().mockResolvedValue(undefined),
        clear: jest.fn().mockResolvedValue(undefined),
        getStats: jest.fn().mockReturnValue({ entryCount: 0, totalSize: 0, maxSize: 100 }),
        generateCacheKey: jest.fn().mockReturnValue('test-key'),
      };
      jest.spyOn(require('../src/shared/audioCache'), 'getAudioCache')
        .mockReturnValue(mockCacheInstance);

      const mockAWSInstance = {
        synthesize: jest.fn().mockResolvedValue(mockAudioBuffer),
        listVoices: jest.fn().mockResolvedValue([]),
        testConnection: jest.fn().mockResolvedValue(true),
      };
      MockedAWSPollyAdapter.mockImplementation(() => mockAWSInstance as any);

      jest.spyOn(require('../src/main/tts/LocalTTSAdapter'), 'getLocalTTSAdapter')
        .mockResolvedValue({
          synthesize: jest.fn().mockResolvedValue(mockAudioBuffer),
          listVoices: jest.fn().mockResolvedValue([]),
          isAvailable: jest.fn().mockResolvedValue(true),
        });

      await orchestrator.initialize();

      const voiceProfile = createTestVoiceProfile();
      await orchestrator.synthesize('test text', voiceProfile);

      // Should not check cache
      expect(mockCacheInstance.get).not.toHaveBeenCalled();
      // Should not cache result
      expect(mockCacheInstance.set).not.toHaveBeenCalled();
      // Should call AWS synthesize
      expect(mockAWSInstance.synthesize).toHaveBeenCalled();
    });
  });

  describe('Fallback behavior with mocked engine failures', () => {
    test('should fall back to local TTS when AWS fails with network error', async () => {
      const config = createTestConfig({ preferredEngine: 'aws' });
      const orchestrator = new TTSOrchestrator(config);

      const mockAudioBuffer = createMockAudioBuffer('fallback');

      // Mock AWS to fail
      const mockAWSInstance = {
        synthesize: jest.fn().mockRejectedValue(new Error('Network timeout')),
        listVoices: jest.fn().mockResolvedValue([]),
        testConnection: jest.fn().mockResolvedValue(false),
      };
      MockedAWSPollyAdapter.mockImplementation(() => mockAWSInstance as any);

      // Mock local adapter to succeed
      const mockLocalInstance = {
        synthesize: jest.fn().mockResolvedValue(mockAudioBuffer),
        listVoices: jest.fn().mockResolvedValue([]),
        isAvailable: jest.fn().mockResolvedValue(true),
      };
      jest.spyOn(require('../src/main/tts/LocalTTSAdapter'), 'getLocalTTSAdapter')
        .mockResolvedValue(mockLocalInstance);

      await orchestrator.initialize();

      const voiceProfile = createTestVoiceProfile({ engine: 'aws' });
      const result = await orchestrator.synthesize('test text', voiceProfile);

      // Should have tried AWS first
      expect(mockAWSInstance.synthesize).toHaveBeenCalled();
      // Should have fallen back to local
      expect(mockLocalInstance.synthesize).toHaveBeenCalled();
      // Should return local result
      expect(result).toEqual(mockAudioBuffer);
    });

    test('should fall back to local TTS when AWS fails with auth error', async () => {
      const config = createTestConfig({ preferredEngine: 'aws' });
      const orchestrator = new TTSOrchestrator(config);

      const mockAudioBuffer = createMockAudioBuffer('fallback');

      // Mock AWS to fail with auth error
      const mockAWSInstance = {
        synthesize: jest.fn().mockRejectedValue(new Error('Invalid credentials')),
        listVoices: jest.fn().mockResolvedValue([]),
        testConnection: jest.fn().mockResolvedValue(false),
      };
      MockedAWSPollyAdapter.mockImplementation(() => mockAWSInstance as any);

      // Mock local adapter to succeed
      const mockLocalInstance = {
        synthesize: jest.fn().mockResolvedValue(mockAudioBuffer),
        listVoices: jest.fn().mockResolvedValue([]),
        isAvailable: jest.fn().mockResolvedValue(true),
      };
      jest.spyOn(require('../src/main/tts/LocalTTSAdapter'), 'getLocalTTSAdapter')
        .mockResolvedValue(mockLocalInstance);

      await orchestrator.initialize();

      const voiceProfile = createTestVoiceProfile({ engine: 'aws' });
      const result = await orchestrator.synthesize('test text', voiceProfile);

      expect(mockAWSInstance.synthesize).toHaveBeenCalled();
      expect(mockLocalInstance.synthesize).toHaveBeenCalled();
      expect(result).toEqual(mockAudioBuffer);
    });

    test('should throw error when AWS fails and no local TTS available', async () => {
      const config = createTestConfig({ preferredEngine: 'aws' });
      const orchestrator = new TTSOrchestrator(config);

      // Mock AWS to fail
      const mockAWSInstance = {
        synthesize: jest.fn().mockRejectedValue(new Error('Network timeout')),
        listVoices: jest.fn().mockResolvedValue([]),
        testConnection: jest.fn().mockResolvedValue(false),
      };
      MockedAWSPollyAdapter.mockImplementation(() => mockAWSInstance as any);

      // Mock local adapter to not be available
      jest.spyOn(require('../src/main/tts/LocalTTSAdapter'), 'getLocalTTSAdapter')
        .mockResolvedValue(null);

      await orchestrator.initialize();

      const voiceProfile = createTestVoiceProfile({ engine: 'aws' });
      
      await expect(
        orchestrator.synthesize('test text', voiceProfile)
      ).rejects.toThrow('AWS Polly failed and no local TTS available');
    });
  });

  describe('Voice listing', () => {
    test('should aggregate voices from all available engines', async () => {
      const config = createTestConfig();
      const orchestrator = new TTSOrchestrator(config);

      const awsVoices = [
        { id: 'Joanna', name: 'Joanna', language: 'en-US', gender: 'female' as const, engine: 'aws' as const },
        { id: 'Matthew', name: 'Matthew', language: 'en-US', gender: 'male' as const, engine: 'aws' as const },
      ];

      const localVoices = [
        { id: 'Alex', name: 'Alex', language: 'en-US', gender: 'male' as const, engine: 'local' as const },
      ];

      const mockAWSInstance = {
        synthesize: jest.fn(),
        listVoices: jest.fn().mockResolvedValue(awsVoices),
        testConnection: jest.fn().mockResolvedValue(true),
      };
      MockedAWSPollyAdapter.mockImplementation(() => mockAWSInstance as any);

      const mockLocalInstance = {
        synthesize: jest.fn(),
        listVoices: jest.fn().mockResolvedValue(localVoices),
        isAvailable: jest.fn().mockResolvedValue(true),
      };
      jest.spyOn(require('../src/main/tts/LocalTTSAdapter'), 'getLocalTTSAdapter')
        .mockResolvedValue(mockLocalInstance);

      await orchestrator.initialize();

      const voices = await orchestrator.getAvailableVoices();

      expect(voices).toHaveLength(3);
      expect(voices).toEqual([...awsVoices, ...localVoices]);
    });
  });
});

