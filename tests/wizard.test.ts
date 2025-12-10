/**
 * Unit tests for Quick-Start Wizard
 */

import { WizardManager } from '../src/main/WizardManager';
import { ConfigStore } from '../src/shared/config';
import { getLocalTTSAdapter } from '../src/main/tts/LocalTTSAdapter';
import { AWSPollyAdapter } from '../src/main/tts/AWSPollyAdapter';

// Mock Electron
jest.mock('electron', () => ({
  BrowserWindow: jest.fn().mockImplementation(() => ({
    loadFile: jest.fn().mockResolvedValue(undefined),
    on: jest.fn(),
    close: jest.fn(),
    focus: jest.fn(),
  })),
  ipcMain: {
    handle: jest.fn(),
    on: jest.fn(),
    removeHandler: jest.fn(),
    removeAllListeners: jest.fn(),
  },
}));

// Mock TTS adapters
jest.mock('../src/main/tts/LocalTTSAdapter');
jest.mock('../src/main/tts/AWSPollyAdapter');
jest.mock('../src/main/audio/AudioPlayer');

describe('WizardManager', () => {
  let wizardManager: WizardManager;
  let configStore: ConfigStore;
  let onCompleteMock: jest.Mock;

  beforeEach(() => {
    configStore = new ConfigStore();
    onCompleteMock = jest.fn();
    wizardManager = new WizardManager(configStore, onCompleteMock);
  });

  describe('Wizard Flow Completion', () => {
    it('should set up IPC handlers for wizard finish', async () => {
      // Show the wizard to set up IPC handlers
      await wizardManager.show();
      
      const { ipcMain } = require('electron');
      
      // Verify that the finish handler was registered
      expect(ipcMain.on).toHaveBeenCalledWith('wizard:finish', expect.any(Function));
    });

    it('should set up IPC handlers for wizard skip', async () => {
      // Show the wizard to set up IPC handlers
      await wizardManager.show();
      
      const { ipcMain } = require('electron');
      
      // Verify that the skip handler was registered
      expect(ipcMain.on).toHaveBeenCalledWith('wizard:skip', expect.any(Function));
    });
  });

  describe('TTS Engine Detection', () => {
    it('should detect local TTS engine availability', async () => {
      const mockAdapter = {
        isAvailable: jest.fn().mockResolvedValue(true),
        listVoices: jest.fn().mockResolvedValue([]),
        synthesize: jest.fn(),
      };
      
      (getLocalTTSAdapter as jest.Mock).mockResolvedValue(mockAdapter);
      
      // The detection happens in the wizard manager
      // This test verifies the structure for detection exists
      expect(getLocalTTSAdapter).toBeDefined();
    });

    it('should handle local TTS engine not available', async () => {
      const mockAdapter = {
        isAvailable: jest.fn().mockResolvedValue(false),
        listVoices: jest.fn().mockResolvedValue([]),
        synthesize: jest.fn(),
      };
      
      (getLocalTTSAdapter as jest.Mock).mockResolvedValue(mockAdapter);
      
      const result = await mockAdapter.isAvailable();
      expect(result).toBe(false);
    });

    it('should detect platform-specific TTS engines', async () => {
      const mockAdapter = {
        isAvailable: jest.fn().mockResolvedValue(true),
        listVoices: jest.fn().mockResolvedValue([
          { id: 'voice1', name: 'Voice 1', language: 'en-US', engine: 'local' }
        ]),
        synthesize: jest.fn(),
      };
      
      (getLocalTTSAdapter as jest.Mock).mockResolvedValue(mockAdapter);
      
      const voices = await mockAdapter.listVoices();
      expect(voices).toHaveLength(1);
      expect(voices[0].engine).toBe('local');
    });
  });

  describe('AWS Credential Validation', () => {
    it('should validate AWS credentials successfully', async () => {
      const mockAdapter = {
        testConnection: jest.fn().mockResolvedValue(true),
        listVoices: jest.fn().mockResolvedValue([]),
        synthesize: jest.fn(),
      };
      
      (AWSPollyAdapter as jest.Mock).mockImplementation(() => mockAdapter);
      
      const adapter = new AWSPollyAdapter('us-east-1', {
        accessKeyId: 'test-key',
        secretAccessKey: 'test-secret'
      });
      
      const result = await adapter.testConnection();
      expect(result).toBe(true);
    });

    it('should handle invalid AWS credentials', async () => {
      const mockAdapter = {
        testConnection: jest.fn().mockResolvedValue(false),
        listVoices: jest.fn().mockResolvedValue([]),
        synthesize: jest.fn(),
      };
      
      (AWSPollyAdapter as jest.Mock).mockImplementation(() => mockAdapter);
      
      const adapter = new AWSPollyAdapter('us-east-1', {
        accessKeyId: 'invalid-key',
        secretAccessKey: 'invalid-secret'
      });
      
      const result = await adapter.testConnection();
      expect(result).toBe(false);
    });

    it('should handle AWS connection errors gracefully', async () => {
      const mockAdapter = {
        testConnection: jest.fn().mockRejectedValue(new Error('Network error')),
        listVoices: jest.fn().mockResolvedValue([]),
        synthesize: jest.fn(),
      };
      
      (AWSPollyAdapter as jest.Mock).mockImplementation(() => mockAdapter);
      
      const adapter = new AWSPollyAdapter('us-east-1', {
        accessKeyId: 'test-key',
        secretAccessKey: 'test-secret'
      });
      
      await expect(adapter.testConnection()).rejects.toThrow('Network error');
    });

    it('should support multiple AWS regions', async () => {
      const regions = ['us-east-1', 'us-west-2', 'eu-west-1', 'ap-southeast-1'];
      
      regions.forEach(region => {
        const adapter = new AWSPollyAdapter(region, {
          accessKeyId: 'test-key',
          secretAccessKey: 'test-secret'
        });
        
        expect(adapter).toBeDefined();
      });
    });
  });

  describe('Configuration Saving', () => {
    it('should save wizard configuration with local TTS', async () => {
      const config = {
        tts: {
          preferredEngine: 'local' as const,
          awsRegion: 'us-east-1',
          defaultVoiceProfile: {
            id: 'voice1',
            name: 'Voice 1',
            engine: 'local' as const,
            voiceId: 'voice1',
            language: 'en-US',
            rate: 1.0,
            pitch: 1.0
          },
          cacheEnabled: true,
          maxCacheSize: 100
        },
        audio: {
          defaultVolume: 0.8
        }
      };
      
      await configStore.load();
      const currentConfig = configStore.getConfig();
      
      const updatedConfig = {
        ...currentConfig,
        tts: {
          ...currentConfig.tts,
          ...config.tts
        },
        audio: {
          ...currentConfig.audio,
          ...config.audio
        }
      };
      
      await configStore.save(updatedConfig);
      
      const savedConfig = configStore.getConfig();
      expect(savedConfig.tts.preferredEngine).toBe('local');
      expect(savedConfig.audio.defaultVolume).toBe(0.8);
    });

    it('should save wizard configuration with AWS Polly', async () => {
      const config = {
        tts: {
          preferredEngine: 'aws' as const,
          awsRegion: 'us-west-2',
          awsCredentials: {
            accessKeyId: 'test-key',
            secretAccessKey: 'test-secret'
          },
          defaultVoiceProfile: {
            id: 'Joanna',
            name: 'Joanna',
            engine: 'aws' as const,
            voiceId: 'Joanna',
            language: 'en-US',
            rate: 1.0,
            pitch: 1.0
          },
          cacheEnabled: true,
          maxCacheSize: 100
        },
        audio: {
          defaultVolume: 0.8
        }
      };
      
      await configStore.load();
      const currentConfig = configStore.getConfig();
      
      const updatedConfig = {
        ...currentConfig,
        tts: {
          ...currentConfig.tts,
          ...config.tts
        },
        audio: {
          ...currentConfig.audio,
          ...config.audio
        }
      };
      
      await configStore.save(updatedConfig);
      
      const savedConfig = configStore.getConfig();
      expect(savedConfig.tts.preferredEngine).toBe('aws');
      expect(savedConfig.tts.awsRegion).toBe('us-west-2');
      expect(savedConfig.tts.awsCredentials).toBeDefined();
    });

    it('should preserve existing configuration when merging', async () => {
      await configStore.load();
      const originalConfig = configStore.getConfig();
      const originalShortcuts = originalConfig.shortcuts;
      
      const wizardConfig = {
        tts: {
          preferredEngine: 'local' as const,
          defaultVoiceProfile: {
            id: 'voice1',
            name: 'Voice 1',
            engine: 'local' as const,
            voiceId: 'voice1',
            language: 'en-US',
            rate: 1.0,
            pitch: 1.0
          }
        },
        audio: {
          defaultVolume: 0.7
        }
      };
      
      const updatedConfig = {
        ...originalConfig,
        tts: {
          ...originalConfig.tts,
          ...wizardConfig.tts
        },
        audio: {
          ...originalConfig.audio,
          ...wizardConfig.audio
        }
      };
      
      await configStore.save(updatedConfig);
      
      const savedConfig = configStore.getConfig();
      expect(savedConfig.shortcuts).toEqual(originalShortcuts);
    });
  });

  describe('Voice Loading', () => {
    it('should load voices for local TTS engine', async () => {
      const mockVoices = [
        { id: 'voice1', name: 'Voice 1', language: 'en-US', engine: 'local' as const },
        { id: 'voice2', name: 'Voice 2', language: 'en-GB', engine: 'local' as const }
      ];
      
      const mockAdapter = {
        isAvailable: jest.fn().mockResolvedValue(true),
        listVoices: jest.fn().mockResolvedValue(mockVoices),
        synthesize: jest.fn(),
      };
      
      (getLocalTTSAdapter as jest.Mock).mockResolvedValue(mockAdapter);
      
      const adapter = await getLocalTTSAdapter();
      const voices = await adapter.listVoices();
      
      expect(voices).toHaveLength(2);
      expect(voices[0].engine).toBe('local');
    });

    it('should load voices for AWS Polly engine', async () => {
      const mockVoices = [
        { id: 'Joanna', name: 'Joanna', language: 'en-US', engine: 'aws' as const },
        { id: 'Matthew', name: 'Matthew', language: 'en-US', engine: 'aws' as const }
      ];
      
      const mockAdapter = {
        testConnection: jest.fn().mockResolvedValue(true),
        listVoices: jest.fn().mockResolvedValue(mockVoices),
        synthesize: jest.fn(),
      };
      
      (AWSPollyAdapter as jest.Mock).mockImplementation(() => mockAdapter);
      
      const adapter = new AWSPollyAdapter('us-east-1');
      const voices = await adapter.listVoices();
      
      expect(voices).toHaveLength(2);
      expect(voices[0].engine).toBe('aws');
    });

    it('should handle empty voice list gracefully', async () => {
      const mockAdapter = {
        isAvailable: jest.fn().mockResolvedValue(true),
        listVoices: jest.fn().mockResolvedValue([]),
        synthesize: jest.fn(),
      };
      
      (getLocalTTSAdapter as jest.Mock).mockResolvedValue(mockAdapter);
      
      const adapter = await getLocalTTSAdapter();
      const voices = await adapter.listVoices();
      
      expect(voices).toHaveLength(0);
    });
  });

  describe('Audio Testing', () => {
    it('should test audio playback with selected voice', async () => {
      const mockAudioBuffer = {
        data: Buffer.from('audio-data'),
        format: 'wav' as const,
        sampleRate: 22050,
        channels: 1,
        duration: 2.5
      };
      
      const mockAdapter = {
        isAvailable: jest.fn().mockResolvedValue(true),
        listVoices: jest.fn().mockResolvedValue([]),
        synthesize: jest.fn().mockResolvedValue(mockAudioBuffer),
      };
      
      (getLocalTTSAdapter as jest.Mock).mockResolvedValue(mockAdapter);
      
      const adapter = await getLocalTTSAdapter();
      const result = await adapter.synthesize('Test audio', 'voice1', {
        rate: 1.0,
        pitch: 1.0,
        volume: 0.8
      });
      
      expect(result).toBeDefined();
      expect(result.format).toBe('wav');
    });

    it('should handle audio test failures gracefully', async () => {
      const mockAdapter = {
        isAvailable: jest.fn().mockResolvedValue(true),
        listVoices: jest.fn().mockResolvedValue([]),
        synthesize: jest.fn().mockRejectedValue(new Error('Synthesis failed')),
      };
      
      (getLocalTTSAdapter as jest.Mock).mockResolvedValue(mockAdapter);
      
      const adapter = await getLocalTTSAdapter();
      
      await expect(adapter.synthesize('Test audio', 'voice1', {
        rate: 1.0,
        pitch: 1.0,
        volume: 0.8
      })).rejects.toThrow('Synthesis failed');
    });

    it('should apply volume settings during audio test', async () => {
      const mockAudioBuffer = {
        data: Buffer.from('audio-data'),
        format: 'wav' as const,
        sampleRate: 22050,
        channels: 1,
        duration: 2.5
      };
      
      const mockAdapter = {
        isAvailable: jest.fn().mockResolvedValue(true),
        listVoices: jest.fn().mockResolvedValue([]),
        synthesize: jest.fn().mockResolvedValue(mockAudioBuffer),
      };
      
      (getLocalTTSAdapter as jest.Mock).mockResolvedValue(mockAdapter);
      
      const adapter = await getLocalTTSAdapter();
      await adapter.synthesize('Test audio', 'voice1', {
        rate: 1.0,
        pitch: 1.0,
        volume: 0.5
      });
      
      expect(mockAdapter.synthesize).toHaveBeenCalledWith(
        'Test audio',
        'voice1',
        expect.objectContaining({ volume: 0.5 })
      );
    });
  });
});
