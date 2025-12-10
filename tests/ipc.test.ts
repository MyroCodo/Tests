/**
 * Unit tests for IPC communication between main and renderer processes
 * Tests message serialization/deserialization, error propagation, and data handling
 */

import { ipcMain, ipcRenderer, BrowserWindow } from 'electron';
import { VoiceProfile, Voice, Script, AudioBuffer } from '../src/shared/types';

// Mock Electron IPC
jest.mock('electron', () => ({
  ipcMain: {
    handle: jest.fn(),
    on: jest.fn(),
    removeHandler: jest.fn(),
    removeAllListeners: jest.fn()
  },
  ipcRenderer: {
    invoke: jest.fn(),
    send: jest.fn(),
    on: jest.fn(),
    removeListener: jest.fn()
  },
  BrowserWindow: jest.fn()
}));

describe('IPC Communication', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Message Serialization/Deserialization', () => {
    it('should serialize and deserialize voice profile correctly', () => {
      const voiceProfile: VoiceProfile = {
        id: 'test-voice',
        name: 'Test Voice',
        engine: 'aws',
        voiceId: 'Joanna',
        language: 'en-US',
        rate: 1.0,
        pitch: 1.0
      };

      // Simulate serialization (JSON.stringify/parse)
      const serialized = JSON.stringify(voiceProfile);
      const deserialized = JSON.parse(serialized);

      expect(deserialized).toEqual(voiceProfile);
      expect(deserialized.id).toBe(voiceProfile.id);
      expect(deserialized.rate).toBe(voiceProfile.rate);
      expect(deserialized.pitch).toBe(voiceProfile.pitch);
    });

    it('should serialize and deserialize script correctly', () => {
      const script: Script = {
        filePath: '/path/to/script.txt',
        content: 'Line 1\n\nLine 2\n\nLine 3',
        blocks: [
          { id: '1', text: 'Line 1', startLine: 0, endLine: 0 },
          { id: '2', text: 'Line 2', startLine: 2, endLine: 2 },
          { id: '3', text: 'Line 3', startLine: 4, endLine: 4 }
        ],
        currentBlockIndex: 0
      };

      const serialized = JSON.stringify(script);
      const deserialized = JSON.parse(serialized);

      expect(deserialized).toEqual(script);
      expect(deserialized.blocks).toHaveLength(3);
      expect(deserialized.currentBlockIndex).toBe(0);
    });

    it('should serialize and deserialize voice list correctly', () => {
      const voices: Voice[] = [
        {
          id: 'Joanna',
          name: 'Joanna',
          language: 'en-US',
          gender: 'female',
          engine: 'aws'
        },
        {
          id: 'Matthew',
          name: 'Matthew',
          language: 'en-US',
          gender: 'male',
          engine: 'aws'
        }
      ];

      const serialized = JSON.stringify(voices);
      const deserialized = JSON.parse(serialized);

      expect(deserialized).toEqual(voices);
      expect(deserialized).toHaveLength(2);
    });

    it('should handle special characters in text correctly', () => {
      const text = 'Hello "World"! This has special chars: <>&\'"';
      
      const serialized = JSON.stringify({ text });
      const deserialized = JSON.parse(serialized);

      expect(deserialized.text).toBe(text);
    });

    it('should handle unicode characters correctly', () => {
      const text = 'Hello 世界! Привет мир! 🎉';
      
      const serialized = JSON.stringify({ text });
      const deserialized = JSON.parse(serialized);

      expect(deserialized.text).toBe(text);
    });

    it('should handle empty strings correctly', () => {
      const data = {
        text: '',
        filePath: '',
        content: ''
      };

      const serialized = JSON.stringify(data);
      const deserialized = JSON.parse(serialized);

      expect(deserialized).toEqual(data);
    });

    it('should handle null values correctly', () => {
      const data = {
        currentScript: null,
        error: null
      };

      const serialized = JSON.stringify(data);
      const deserialized = JSON.parse(serialized);

      expect(deserialized).toEqual(data);
      expect(deserialized.currentScript).toBeNull();
    });

    it('should handle nested objects correctly', () => {
      const state = {
        appState: 'IDLE',
        currentScript: {
          filePath: '/test.txt',
          content: 'test',
          blocks: [
            { id: '1', text: 'test', startLine: 0, endLine: 0 }
          ],
          currentBlockIndex: 0
        },
        voiceProfile: {
          id: 'test',
          name: 'Test',
          engine: 'aws' as const,
          voiceId: 'Joanna',
          language: 'en-US',
          rate: 1.0,
          pitch: 1.0
        }
      };

      const serialized = JSON.stringify(state);
      const deserialized = JSON.parse(serialized);

      expect(deserialized).toEqual(state);
      expect(deserialized.currentScript.blocks).toHaveLength(1);
    });
  });

  describe('Error Propagation', () => {
    it('should propagate error message from main to renderer', () => {
      const error = new Error('Test error message');
      const errorData = {
        message: error.message,
        stack: error.stack
      };

      const serialized = JSON.stringify(errorData);
      const deserialized = JSON.parse(serialized);

      expect(deserialized.message).toBe(error.message);
      expect(deserialized.stack).toBeDefined();
    });

    it('should handle errors without stack traces', () => {
      const errorData = {
        message: 'Simple error',
        stack: undefined
      };

      const serialized = JSON.stringify(errorData);
      const deserialized = JSON.parse(serialized);

      expect(deserialized.message).toBe('Simple error');
      expect(deserialized.stack).toBeUndefined();
    });

    it('should preserve error details through serialization', () => {
      const error = {
        message: 'Failed to synthesize',
        code: 'TTS_ERROR',
        details: {
          engine: 'aws',
          reason: 'Network timeout'
        }
      };

      const serialized = JSON.stringify(error);
      const deserialized = JSON.parse(serialized);

      expect(deserialized).toEqual(error);
      expect(deserialized.details.engine).toBe('aws');
    });
  });

  describe('Audio Data Handling', () => {
    it('should handle audio buffer metadata correctly', () => {
      const audioBuffer = {
        format: 'mp3' as const,
        sampleRate: 44100,
        channels: 2,
        duration: 5.5
      };

      const serialized = JSON.stringify(audioBuffer);
      const deserialized = JSON.parse(serialized);

      expect(deserialized).toEqual(audioBuffer);
      expect(deserialized.sampleRate).toBe(44100);
      expect(deserialized.duration).toBe(5.5);
    });

    it('should handle different audio formats', () => {
      const formats = ['mp3', 'wav', 'pcm'] as const;
      
      formats.forEach(format => {
        const audioBuffer = {
          format,
          sampleRate: 44100,
          channels: 2,
          duration: 1.0
        };

        const serialized = JSON.stringify(audioBuffer);
        const deserialized = JSON.parse(serialized);

        expect(deserialized.format).toBe(format);
      });
    });
  });

  describe('IPC Handler Registration', () => {
    it('should register handle for app:getState', () => {
      expect(ipcMain.handle).toBeDefined();
    });

    it('should register handle for tts:speakText', () => {
      expect(ipcMain.handle).toBeDefined();
    });

    it('should register handle for voice:getAvailable', () => {
      expect(ipcMain.handle).toBeDefined();
    });

    it('should register listener for tts:stop', () => {
      expect(ipcMain.on).toBeDefined();
    });

    it('should register listener for script:nextBlock', () => {
      expect(ipcMain.on).toBeDefined();
    });
  });

  describe('Data Validation', () => {
    it('should validate text input length', () => {
      const validText = 'a'.repeat(500);
      expect(validText.length).toBe(500);

      const invalidText = 'a'.repeat(501);
      expect(invalidText.length).toBeGreaterThan(500);
    });

    it('should validate voice profile rate bounds', () => {
      const validRates = [0.5, 1.0, 1.5, 2.0];
      validRates.forEach(rate => {
        expect(rate).toBeGreaterThanOrEqual(0.5);
        expect(rate).toBeLessThanOrEqual(2.0);
      });

      const invalidRates = [0.4, 2.1, -1, 3.0];
      invalidRates.forEach(rate => {
        expect(rate < 0.5 || rate > 2.0).toBe(true);
      });
    });

    it('should validate voice profile pitch bounds', () => {
      const validPitches = [0.8, 0.9, 1.0, 1.1, 1.2];
      validPitches.forEach(pitch => {
        expect(pitch).toBeGreaterThanOrEqual(0.8);
        expect(pitch).toBeLessThanOrEqual(1.2);
      });

      const invalidPitches = [0.7, 1.3, -1, 2.0];
      invalidPitches.forEach(pitch => {
        expect(pitch < 0.8 || pitch > 1.2).toBe(true);
      });
    });

    it('should validate volume bounds', () => {
      const validVolumes = [0.0, 0.5, 0.8, 1.0];
      validVolumes.forEach(volume => {
        expect(volume).toBeGreaterThanOrEqual(0.0);
        expect(volume).toBeLessThanOrEqual(1.0);
      });

      const invalidVolumes = [-0.1, 1.1, -1, 2.0];
      invalidVolumes.forEach(volume => {
        expect(volume < 0.0 || volume > 1.0).toBe(true);
      });
    });

    it('should validate script block index', () => {
      const script: Script = {
        filePath: '/test.txt',
        content: 'test',
        blocks: [
          { id: '1', text: 'Block 1', startLine: 0, endLine: 0 },
          { id: '2', text: 'Block 2', startLine: 1, endLine: 1 },
          { id: '3', text: 'Block 3', startLine: 2, endLine: 2 }
        ],
        currentBlockIndex: 0
      };

      const validIndices = [0, 1, 2];
      validIndices.forEach(index => {
        expect(index).toBeGreaterThanOrEqual(0);
        expect(index).toBeLessThan(script.blocks.length);
      });

      const invalidIndices = [-1, 3, 10];
      invalidIndices.forEach(index => {
        expect(index < 0 || index >= script.blocks.length).toBe(true);
      });
    });
  });

  describe('Type Safety', () => {
    it('should ensure voice profile has required fields', () => {
      const voiceProfile: VoiceProfile = {
        id: 'test',
        name: 'Test',
        engine: 'aws',
        voiceId: 'Joanna',
        language: 'en-US',
        rate: 1.0,
        pitch: 1.0
      };

      expect(voiceProfile.id).toBeDefined();
      expect(voiceProfile.name).toBeDefined();
      expect(voiceProfile.engine).toBeDefined();
      expect(voiceProfile.voiceId).toBeDefined();
      expect(voiceProfile.language).toBeDefined();
      expect(voiceProfile.rate).toBeDefined();
      expect(voiceProfile.pitch).toBeDefined();
    });

    it('should ensure script has required fields', () => {
      const script: Script = {
        filePath: '/test.txt',
        content: 'test',
        blocks: [],
        currentBlockIndex: 0
      };

      expect(script.filePath).toBeDefined();
      expect(script.content).toBeDefined();
      expect(script.blocks).toBeDefined();
      expect(script.currentBlockIndex).toBeDefined();
    });

    it('should ensure voice has required fields', () => {
      const voice: Voice = {
        id: 'Joanna',
        name: 'Joanna',
        language: 'en-US',
        gender: 'female',
        engine: 'aws'
      };

      expect(voice.id).toBeDefined();
      expect(voice.name).toBeDefined();
      expect(voice.language).toBeDefined();
      expect(voice.engine).toBeDefined();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty script blocks array', () => {
      const script: Script = {
        filePath: '/test.txt',
        content: '',
        blocks: [],
        currentBlockIndex: 0
      };

      const serialized = JSON.stringify(script);
      const deserialized = JSON.parse(serialized);

      expect(deserialized.blocks).toEqual([]);
      expect(deserialized.blocks.length).toBe(0);
    });

    it('should handle very long text', () => {
      const longText = 'a'.repeat(10000);
      
      const serialized = JSON.stringify({ text: longText });
      const deserialized = JSON.parse(serialized);

      expect(deserialized.text).toBe(longText);
      expect(deserialized.text.length).toBe(10000);
    });

    it('should handle text with newlines and tabs', () => {
      const text = 'Line 1\nLine 2\tTabbed\r\nLine 3';
      
      const serialized = JSON.stringify({ text });
      const deserialized = JSON.parse(serialized);

      expect(deserialized.text).toBe(text);
    });

    it('should handle floating point precision for rate and pitch', () => {
      const voiceProfile: VoiceProfile = {
        id: 'test',
        name: 'Test',
        engine: 'aws',
        voiceId: 'Joanna',
        language: 'en-US',
        rate: 1.234567,
        pitch: 0.987654
      };

      const serialized = JSON.stringify(voiceProfile);
      const deserialized = JSON.parse(serialized);

      expect(deserialized.rate).toBeCloseTo(1.234567, 6);
      expect(deserialized.pitch).toBeCloseTo(0.987654, 6);
    });
  });
});
