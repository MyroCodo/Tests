/**
 * Unit tests for Application Controller
 */

import { ApplicationController, AppState } from '../src/main/ApplicationController';
import { TTSOrchestrator } from '../src/main/tts/TTSOrchestrator';
import { AudioPlayer } from '../src/main/audio/AudioPlayer';
import { ScriptManager } from '../src/main/script/ScriptManager';
import { KeyboardShortcutManager } from '../src/main/keyboard/KeyboardShortcutManager';
import { ConfigStore } from '../src/shared/config';
import { VoiceProfile, AudioBuffer, PlaybackState, Script } from '../src/shared/types';

// Mock dependencies
jest.mock('../src/main/tts/TTSOrchestrator');
jest.mock('../src/main/audio/AudioPlayer');
jest.mock('../src/main/script/ScriptManager');
jest.mock('../src/main/keyboard/KeyboardShortcutManager');

const MockedTTSOrchestrator = TTSOrchestrator as jest.MockedClass<typeof TTSOrchestrator>;
const MockedAudioPlayer = AudioPlayer as jest.MockedClass<typeof AudioPlayer>;
const MockedScriptManager = ScriptManager as jest.MockedClass<typeof ScriptManager>;
const MockedKeyboardShortcutManager = KeyboardShortcutManager as jest.MockedClass<typeof KeyboardShortcutManager>;

describe('ApplicationController', () => {
  let controller: ApplicationController;
  let mockTTSOrchestrator: jest.Mocked<TTSOrchestrator>;
  let mockAudioPlayer: jest.Mocked<AudioPlayer>;
  let mockScriptManager: jest.Mocked<ScriptManager>;
  let mockKeyboardManager: jest.Mocked<KeyboardShortcutManager>;
  let configStore: ConfigStore;

  const createMockAudioBuffer = (text: string): AudioBuffer => ({
    data: Buffer.from(`audio-for-${text}`),
    format: 'mp3',
    sampleRate: 22050,
    channels: 1,
    duration: 1.0,
  });

  const testVoiceProfile: VoiceProfile = {
    id: 'test-voice',
    name: 'Test Voice',
    engine: 'local',
    voiceId: 'test',
    language: 'en-US',
    rate: 1.0,
    pitch: 1.0,
  };

  beforeEach(() => {
    jest.clearAllMocks();

    configStore = new ConfigStore();

    mockTTSOrchestrator = {
      initialize: jest.fn().mockResolvedValue(undefined),
      synthesize: jest.fn(),
      getAvailableVoices: jest.fn().mockResolvedValue([]),
      setPreferredEngine: jest.fn(),
      clearCache: jest.fn().mockResolvedValue(undefined),
    } as any;

    mockAudioPlayer = {
      play: jest.fn().mockResolvedValue(undefined),
      stop: jest.fn(),
      setVolume: jest.fn(),
      getVolume: jest.fn().mockReturnValue(0.8),
      getPlaybackState: jest.fn().mockReturnValue(PlaybackState.IDLE),
      dispose: jest.fn(),
      on: jest.fn(),
      emit: jest.fn(),
      removeAllListeners: jest.fn(),
    } as any;

    mockScriptManager = {
      loadScript: jest.fn(),
      saveScript: jest.fn(),
      segmentScript: jest.fn(),
      navigateToBlock: jest.fn(),
      getCurrentBlock: jest.fn(),
      nextBlock: jest.fn(),
      previousBlock: jest.fn(),
    } as any;

    mockKeyboardManager = {
      register: jest.fn(),
      unregister: jest.fn(),
      unregisterAll: jest.fn(),
    } as any;

    controller = new ApplicationController(
      mockTTSOrchestrator,
      mockAudioPlayer,
      mockScriptManager,
      mockKeyboardManager,
      configStore
    );
  });

  describe('State Transitions', () => {
    test('should start in IDLE state', () => {
      const state = controller.getState();
      expect(state.appState).toBe(AppState.IDLE);
    });

    test('should transition to PROCESSING when synthesis starts', async () => {
      const mockAudioBuffer = createMockAudioBuffer('test');
      
      // Add delay to synthesis to capture PROCESSING state
      mockTTSOrchestrator.synthesize.mockImplementation(async () => {
        await new Promise(resolve => setTimeout(resolve, 20));
        return mockAudioBuffer;
      });

      controller.setCurrentText('test');
      const synthesisPromise = controller.speakCurrentText();

      // Check state during processing
      await new Promise(resolve => setTimeout(resolve, 5));
      const state = controller.getState();
      expect(state.appState).toBe(AppState.PROCESSING);

      await synthesisPromise;
    });

    test('should transition to PLAYING when audio starts', async () => {
      const mockAudioBuffer = createMockAudioBuffer('test');
      mockTTSOrchestrator.synthesize.mockResolvedValue(mockAudioBuffer);

      controller.setCurrentText('test');
      await controller.speakCurrentText();

      const state = controller.getState();
      expect(state.appState).toBe(AppState.PLAYING);
    });

    test('should transition to IDLE when stopped', async () => {
      const mockAudioBuffer = createMockAudioBuffer('test');
      mockTTSOrchestrator.synthesize.mockResolvedValue(mockAudioBuffer);

      controller.setCurrentText('test');
      await controller.speakCurrentText();

      controller.stop();

      const state = controller.getState();
      expect(state.appState).toBe(AppState.IDLE);
    });

    test('should transition to ERROR on synthesis failure', async () => {
      // Add error listener to prevent unhandled error
      controller.on('error', () => {});
      
      mockTTSOrchestrator.synthesize.mockRejectedValue(new Error('Synthesis failed'));

      controller.setCurrentText('test');
      await controller.speakCurrentText();

      const state = controller.getState();
      expect(state.appState).toBe(AppState.ERROR);
      expect(state.error).toBeDefined();
    });

    test('should clear error when transitioning away from ERROR state', async () => {
      // Add error listener to prevent unhandled error
      controller.on('error', () => {});
      
      // First, cause an error
      mockTTSOrchestrator.synthesize.mockRejectedValueOnce(new Error('Synthesis failed'));
      controller.setCurrentText('test');
      await controller.speakCurrentText();

      let state = controller.getState();
      expect(state.appState).toBe(AppState.ERROR);
      expect(state.error).toBeDefined();

      // Now succeed
      const mockAudioBuffer = createMockAudioBuffer('test');
      mockTTSOrchestrator.synthesize.mockResolvedValue(mockAudioBuffer);
      await controller.speakCurrentText();

      state = controller.getState();
      expect(state.error).toBeNull();
    });
  });

  describe('Event Emission', () => {
    test('should emit stateChange event when state changes', async () => {
      const stateChanges: any[] = [];
      controller.on('stateChange', (state) => {
        stateChanges.push(state);
      });

      controller.setCurrentText('test');

      expect(stateChanges.length).toBeGreaterThan(0);
      expect(stateChanges[stateChanges.length - 1].currentText).toBe('test');
    });

    test('should emit error event on synthesis failure', async () => {
      const errors: Error[] = [];
      controller.on('error', (error) => {
        errors.push(error);
      });

      mockTTSOrchestrator.synthesize.mockRejectedValue(new Error('Synthesis failed'));
      controller.setCurrentText('test');
      await controller.speakCurrentText();

      expect(errors.length).toBe(1);
      expect(errors[0].message).toBe('Synthesis failed');
    });
  });

  describe('Error Handling', () => {
    test('should handle TTS synthesis errors gracefully', async () => {
      // Add error listener to prevent unhandled error
      controller.on('error', () => {});
      
      mockTTSOrchestrator.synthesize.mockRejectedValue(new Error('Network error'));

      controller.setCurrentText('test');
      await controller.speakCurrentText();

      const state = controller.getState();
      expect(state.appState).toBe(AppState.ERROR);
      expect(state.error?.message).toBe('Network error');
    });

    test('should handle audio playback errors gracefully', async () => {
      // Add error listener to prevent unhandled error
      controller.on('error', () => {});
      
      const mockAudioBuffer = createMockAudioBuffer('test');
      mockTTSOrchestrator.synthesize.mockResolvedValue(mockAudioBuffer);
      mockAudioPlayer.play.mockRejectedValue(new Error('Playback error'));

      controller.setCurrentText('test');
      await controller.speakCurrentText();

      const state = controller.getState();
      expect(state.appState).toBe(AppState.ERROR);
      expect(state.error?.message).toBe('Playback error');
    });

    test('should handle script loading errors', async () => {
      // Add error listener to prevent unhandled error
      controller.on('error', () => {});
      
      mockScriptManager.loadScript.mockRejectedValue(new Error('File not found'));

      await expect(controller.loadScript('/nonexistent/file.txt')).rejects.toThrow('File not found');

      const state = controller.getState();
      expect(state.appState).toBe(AppState.ERROR);
      expect(state.error?.message).toBe('File not found');
    });
  });

  describe('Voice Profile Management', () => {
    test('should update voice profile', async () => {
      await controller.setVoiceProfile(testVoiceProfile);

      const state = controller.getState();
      expect(state.voiceProfile).toEqual(testVoiceProfile);
    });

    test('should persist voice profile to configuration', async () => {
      await controller.setVoiceProfile(testVoiceProfile);

      const config = configStore.getConfig();
      expect(config.tts.defaultVoiceProfile).toEqual(testVoiceProfile);
    });

    test('should use updated voice profile for synthesis', async () => {
      const mockAudioBuffer = createMockAudioBuffer('test');
      mockTTSOrchestrator.synthesize.mockResolvedValue(mockAudioBuffer);

      await controller.setVoiceProfile(testVoiceProfile);
      controller.setCurrentText('test');
      await controller.speakCurrentText();

      expect(mockTTSOrchestrator.synthesize).toHaveBeenCalledWith('test', testVoiceProfile);
    });
  });

  describe('Volume Control', () => {
    test('should set volume', () => {
      controller.setVolume(0.5);

      expect(mockAudioPlayer.setVolume).toHaveBeenCalledWith(0.5);
      const state = controller.getState();
      expect(state.volume).toBe(0.5);
    });

    test('should reject invalid volume values', () => {
      expect(() => controller.setVolume(-0.1)).toThrow();
      expect(() => controller.setVolume(1.1)).toThrow();
    });
  });

  describe('Script Management', () => {
    const mockScript: Script = {
      filePath: '/test/script.txt',
      content: 'Block 1\n\nBlock 2',
      blocks: [
        { id: '1', text: 'Block 1', startLine: 0, endLine: 0 },
        { id: '2', text: 'Block 2', startLine: 2, endLine: 2 },
      ],
      currentBlockIndex: 0,
    };

    test('should load script', async () => {
      mockScriptManager.loadScript.mockResolvedValue(mockScript);

      await controller.loadScript('/test/script.txt');

      const state = controller.getState();
      expect(state.currentScript).toEqual(mockScript);
    });

    test('should save script', async () => {
      controller.setCurrentScript(mockScript);

      await controller.saveScript('/test/output.txt');

      expect(mockScriptManager.saveScript).toHaveBeenCalledWith(mockScript, '/test/output.txt');
    });

    test('should throw error when saving without a script', async () => {
      await expect(controller.saveScript('/test/output.txt')).rejects.toThrow('No script to save');
    });

    test('should speak current block', async () => {
      const mockAudioBuffer = createMockAudioBuffer('Block 1');
      mockTTSOrchestrator.synthesize.mockResolvedValue(mockAudioBuffer);
      mockScriptManager.getCurrentBlock.mockReturnValue(mockScript.blocks[0]);

      controller.setCurrentScript(mockScript);
      await controller.speakCurrentBlock();

      expect(mockTTSOrchestrator.synthesize).toHaveBeenCalledWith(
        'Block 1',
        expect.any(Object)
      );
    });

    test('should navigate to next block', () => {
      controller.setCurrentScript(mockScript);
      mockScriptManager.nextBlock.mockReturnValue(mockScript.blocks[1]);

      controller.nextBlock();

      expect(mockScriptManager.nextBlock).toHaveBeenCalledWith(mockScript);
    });

    test('should navigate to previous block', () => {
      controller.setCurrentScript(mockScript);
      mockScriptManager.previousBlock.mockReturnValue(mockScript.blocks[0]);

      controller.previousBlock();

      expect(mockScriptManager.previousBlock).toHaveBeenCalledWith(mockScript);
    });
  });

  describe('Initialization', () => {
    test('should initialize TTS orchestrator', async () => {
      await controller.initialize();

      expect(mockTTSOrchestrator.initialize).toHaveBeenCalled();
    });

    test('should set initial volume', async () => {
      await controller.initialize();

      expect(mockAudioPlayer.setVolume).toHaveBeenCalled();
    });

    test('should register keyboard shortcuts', async () => {
      await controller.initialize();

      expect(mockKeyboardManager.register).toHaveBeenCalledTimes(4);
      expect(mockKeyboardManager.register).toHaveBeenCalledWith(
        'speak',
        expect.any(String),
        expect.any(Function)
      );
      expect(mockKeyboardManager.register).toHaveBeenCalledWith(
        'stop',
        expect.any(String),
        expect.any(Function)
      );
      expect(mockKeyboardManager.register).toHaveBeenCalledWith(
        'next',
        expect.any(String),
        expect.any(Function)
      );
      expect(mockKeyboardManager.register).toHaveBeenCalledWith(
        'previous',
        expect.any(String),
        expect.any(Function)
      );
    });
  });

  describe('Cleanup', () => {
    test('should dispose resources', () => {
      controller.dispose();

      expect(mockKeyboardManager.unregisterAll).toHaveBeenCalled();
      expect(mockAudioPlayer.dispose).toHaveBeenCalled();
    });
  });
});
