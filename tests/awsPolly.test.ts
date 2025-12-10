/**
 * Unit tests for AWS Polly adapter
 * Requirements: 5.1
 */

import { AWSPollyAdapter, PollyOptions } from '../src/main/tts/AWSPollyAdapter';
import { PollyClient, SynthesizeSpeechCommand, DescribeVoicesCommand } from '@aws-sdk/client-polly';

// Mock AWS SDK
jest.mock('@aws-sdk/client-polly');

const MockedPollyClient = PollyClient as jest.MockedClass<typeof PollyClient>;

describe('AWSPollyAdapter', () => {
  let adapter: AWSPollyAdapter;
  let mockSend: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Create mock send function
    mockSend = jest.fn();
    
    // Mock PollyClient constructor
    MockedPollyClient.mockImplementation(() => ({
      send: mockSend,
    } as any));
    
    adapter = new AWSPollyAdapter('us-east-1');
  });

  describe('Credential validation', () => {
    test('should create adapter without credentials (uses environment/IAM)', () => {
      const adapter = new AWSPollyAdapter('us-east-1');
      expect(adapter).toBeDefined();
      expect(MockedPollyClient).toHaveBeenCalledWith(
        expect.objectContaining({ region: 'us-east-1' })
      );
    });

    test('should create adapter with explicit credentials', () => {
      const credentials = {
        accessKeyId: 'test-key-id',
        secretAccessKey: 'test-secret-key',
      };
      
      const adapter = new AWSPollyAdapter('us-west-2', credentials);
      expect(adapter).toBeDefined();
      expect(MockedPollyClient).toHaveBeenCalledWith(
        expect.objectContaining({
          region: 'us-west-2',
          credentials: {
            accessKeyId: 'test-key-id',
            secretAccessKey: 'test-secret-key',
          },
        })
      );
    });

    test('should test connection successfully', async () => {
      mockSend.mockResolvedValueOnce({
        Voices: [
          { Id: 'Joanna', Name: 'Joanna', LanguageCode: 'en-US', Gender: 'Female' },
        ],
      });

      const result = await adapter.testConnection();
      expect(result).toBe(true);
      expect(mockSend).toHaveBeenCalledWith(expect.any(DescribeVoicesCommand));
    });

    test('should test connection failure', async () => {
      mockSend.mockRejectedValueOnce(new Error('Invalid credentials'));

      const result = await adapter.testConnection();
      expect(result).toBe(false);
    });
  });

  describe('SSML generation for voice parameters', () => {
    test('should call Polly with SynthesizeSpeechCommand', async () => {
      const mockAudioStream = {
        async *[Symbol.asyncIterator]() {
          yield Buffer.from('mock-audio-data');
        },
      };

      mockSend.mockResolvedValueOnce({
        AudioStream: mockAudioStream,
      });

      const options: PollyOptions = {
        engine: 'standard',
        rate: '150%',
        pitch: 'default',
        outputFormat: 'mp3',
      };

      await adapter.synthesize('Hello world', 'Joanna', options);

      expect(mockSend).toHaveBeenCalled();
      const command = mockSend.mock.calls[0][0];
      expect(command).toBeInstanceOf(SynthesizeSpeechCommand);
    });

    test('should use neural engine when specified', async () => {
      const mockAudioStream = {
        async *[Symbol.asyncIterator]() {
          yield Buffer.from('mock-audio-data');
        },
      };

      mockSend.mockResolvedValueOnce({
        AudioStream: mockAudioStream,
      });

      const options: PollyOptions = {
        engine: 'neural',
        rate: '100%',
        pitch: 'default',
        outputFormat: 'mp3',
      };

      const result = await adapter.synthesize('Test', 'Joanna', options);
      
      expect(result).toBeDefined();
      expect(mockSend).toHaveBeenCalled();
    });
  });

  describe('Error handling for network failures', () => {
    test('should handle synthesis network error', async () => {
      mockSend.mockRejectedValueOnce(new Error('Network timeout'));

      const options: PollyOptions = {
        engine: 'standard',
        rate: '100%',
        pitch: 'default',
        outputFormat: 'mp3',
      };

      await expect(
        adapter.synthesize('Test', 'Joanna', options)
      ).rejects.toThrow('AWS Polly synthesis failed: Network timeout');
    });

    test('should handle authentication error', async () => {
      mockSend.mockRejectedValueOnce(new Error('Invalid credentials'));

      const options: PollyOptions = {
        engine: 'standard',
        rate: '100%',
        pitch: 'default',
        outputFormat: 'mp3',
      };

      await expect(
        adapter.synthesize('Test', 'Joanna', options)
      ).rejects.toThrow('AWS Polly synthesis failed: Invalid credentials');
    });

    test('should handle missing audio stream', async () => {
      mockSend.mockResolvedValueOnce({
        AudioStream: null,
      });

      const options: PollyOptions = {
        engine: 'standard',
        rate: '100%',
        pitch: 'default',
        outputFormat: 'mp3',
      };

      await expect(
        adapter.synthesize('Test', 'Joanna', options)
      ).rejects.toThrow('No audio stream returned from Polly');
    });

    test('should handle listVoices error', async () => {
      mockSend.mockRejectedValueOnce(new Error('Service unavailable'));

      await expect(adapter.listVoices()).rejects.toThrow(
        'Failed to list Polly voices: Service unavailable'
      );
    });
  });

  describe('Voice listing', () => {
    test('should list available voices', async () => {
      mockSend.mockResolvedValueOnce({
        Voices: [
          { Id: 'Joanna', Name: 'Joanna', LanguageCode: 'en-US', Gender: 'Female' },
          { Id: 'Matthew', Name: 'Matthew', LanguageCode: 'en-US', Gender: 'Male' },
          { Id: 'Celine', Name: 'Celine', LanguageCode: 'fr-FR', Gender: 'Female' },
        ],
      });

      const voices = await adapter.listVoices();

      expect(voices).toHaveLength(3);
      expect(voices[0]).toEqual({
        id: 'Joanna',
        name: 'Joanna',
        language: 'en-US',
        gender: 'female',
        engine: 'aws',
      });
      expect(voices[1]).toEqual({
        id: 'Matthew',
        name: 'Matthew',
        language: 'en-US',
        gender: 'male',
        engine: 'aws',
      });
    });

    test('should handle empty voice list', async () => {
      mockSend.mockResolvedValueOnce({
        Voices: [],
      });

      const voices = await adapter.listVoices();
      expect(voices).toEqual([]);
    });

    test('should handle missing Voices field', async () => {
      mockSend.mockResolvedValueOnce({});

      const voices = await adapter.listVoices();
      expect(voices).toEqual([]);
    });
  });

  describe('Audio synthesis', () => {
    test('should synthesize text to MP3', async () => {
      const mockAudioData = Buffer.from('mock-mp3-audio-data');
      const mockAudioStream = {
        async *[Symbol.asyncIterator]() {
          yield mockAudioData;
        },
      };

      mockSend.mockResolvedValueOnce({
        AudioStream: mockAudioStream,
      });

      const options: PollyOptions = {
        engine: 'standard',
        rate: '100%',
        pitch: 'default',
        outputFormat: 'mp3',
      };

      const result = await adapter.synthesize('Hello world', 'Joanna', options);

      expect(result.data).toEqual(mockAudioData);
      expect(result.format).toBe('mp3');
      expect(result.sampleRate).toBe(22050);
      expect(result.channels).toBe(1);
      expect(result.duration).toBeGreaterThan(0);
    });

    test('should synthesize text to PCM', async () => {
      const mockAudioData = Buffer.from('mock-pcm-audio-data');
      const mockAudioStream = {
        async *[Symbol.asyncIterator]() {
          yield mockAudioData;
        },
      };

      mockSend.mockResolvedValueOnce({
        AudioStream: mockAudioStream,
      });

      const options: PollyOptions = {
        engine: 'neural',
        rate: '120%',
        pitch: '+5%',
        outputFormat: 'pcm',
      };

      const result = await adapter.synthesize('Test text', 'Matthew', options);

      expect(result.data).toEqual(mockAudioData);
      expect(result.format).toBe('pcm');
      expect(result.sampleRate).toBe(16000);
      expect(result.channels).toBe(1);
    });

    test('should handle multi-chunk audio stream', async () => {
      const chunk1 = Buffer.from('chunk1');
      const chunk2 = Buffer.from('chunk2');
      const chunk3 = Buffer.from('chunk3');
      
      const mockAudioStream = {
        async *[Symbol.asyncIterator]() {
          yield chunk1;
          yield chunk2;
          yield chunk3;
        },
      };

      mockSend.mockResolvedValueOnce({
        AudioStream: mockAudioStream,
      });

      const options: PollyOptions = {
        engine: 'standard',
        rate: '100%',
        pitch: 'default',
        outputFormat: 'mp3',
      };

      const result = await adapter.synthesize('Long text', 'Joanna', options);

      const expectedBuffer = Buffer.concat([chunk1, chunk2, chunk3]);
      expect(result.data).toEqual(expectedBuffer);
    });
  });
});
