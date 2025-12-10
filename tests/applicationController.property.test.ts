/**
 * Property-based tests for Application Controller
 * Feature: emergency-tts-presenter
 */

import * as fc from 'fast-check';
import { ApplicationController, AppState } from '../src/main/ApplicationController';
import { TTSOrchestrator } from '../src/main/tts/TTSOrchestrator';
import { AudioPlayer } from '../src/main/audio/AudioPlayer';
import { ScriptManager } from '../src/main/script/ScriptManager';
import { KeyboardShortcutManager } from '../src/main/keyboard/KeyboardShortcutManager';
import { ConfigStore } from '../src/shared/config';
import { VoiceProfile, AudioBuffer, PlaybackState } from '../src/shared/types';

// Mock dependencies
jest.mock('../src/main/tts/TTSOrchestrator');
jest.mock('../src/main/audio/AudioPlayer');
jest.mock('../src/main/script/ScriptManager');
jest.mock('../src/main/keyboard/KeyboardShortcutManager');

const MockedTTSOrchestrator = TTSOrchestrator as jest.MockedClass<typeof TTSOrchestrator>;
const MockedAudioPlayer = AudioPlayer as jest.MockedClass<typeof AudioPlayer>;
const MockedScriptManager = ScriptManager as jest.MockedClass<typeof ScriptManager>;
const MockedKeyboardShortcutManager = KeyboardShortcutManager as jest.MockedClass<typeof KeyboardShortcutManager>;

/**
 * Arbitrary generator for text input (1-500 characters)
 * Excludes whitespace-only strings
 */
const arbitraryText = (): fc.Arbitrary<string> => {
  return fc.string({ minLength: 1, maxLength: 500 })
    .filter(s => s.trim().length > 0);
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
 * Create a mock audio buffer
 */
function createMockAudioBuffer(text: string): AudioBuffer {
  return {
    data: Buffer.from(`audio-for-${text}`),
    format: 'mp3',
    sampleRate: 22050,
    channels: 1,
    duration: text.length * 0.05, // Approximate duration
  };
}

/**
 * Create a test application controller with mocked dependencies
 */
function createTestController(): {
  controller: ApplicationController;
  mocks: {
    ttsOrchestrator: jest.Mocked<TTSOrchestrator>;
    audioPlayer: jest.Mocked<AudioPlayer>;
    scriptManager: jest.Mocked<ScriptManager>;
    keyboardManager: jest.Mocked<KeyboardShortcutManager>;
    configStore: ConfigStore;
  };
} {
  // Use a temporary config path for testing to avoid file system conflicts
  const tempConfigPath = `/tmp/test-config-${Date.now()}-${Math.random()}.json`;
  const configStore = new ConfigStore(tempConfigPath);
  
  const mockTTSOrchestrator = new MockedTTSOrchestrator({} as any);
  mockTTSOrchestrator.initialize = jest.fn().mockResolvedValue(undefined);
  mockTTSOrchestrator.synthesize = jest.fn();
  mockTTSOrchestrator.getAvailableVoices = jest.fn().mockResolvedValue([]);
  mockTTSOrchestrator.setPreferredEngine = jest.fn();
  mockTTSOrchestrator.clearCache = jest.fn().mockResolvedValue(undefined);

  const mockAudioPlayer = new MockedAudioPlayer();
  mockAudioPlayer.play = jest.fn().mockResolvedValue(undefined);
  mockAudioPlayer.stop = jest.fn();
  mockAudioPlayer.setVolume = jest.fn();
  mockAudioPlayer.getVolume = jest.fn().mockReturnValue(0.8);
  mockAudioPlayer.getPlaybackState = jest.fn().mockReturnValue(PlaybackState.IDLE);
  mockAudioPlayer.dispose = jest.fn();
  mockAudioPlayer.on = jest.fn();
  mockAudioPlayer.emit = jest.fn();

  const mockScriptManager = new MockedScriptManager();
  mockScriptManager.loadScript = jest.fn();
  mockScriptManager.saveScript = jest.fn();
  mockScriptManager.segmentScript = jest.fn();
  mockScriptManager.navigateToBlock = jest.fn();
  mockScriptManager.getCurrentBlock = jest.fn();

  const mockKeyboardManager = new MockedKeyboardShortcutManager();
  mockKeyboardManager.register = jest.fn();
  mockKeyboardManager.unregister = jest.fn();
  mockKeyboardManager.unregisterAll = jest.fn();

  const controller = new ApplicationController(
    mockTTSOrchestrator,
    mockAudioPlayer,
    mockScriptManager,
    mockKeyboardManager,
    configStore
  );

  return {
    controller,
    mocks: {
      ttsOrchestrator: mockTTSOrchestrator as jest.Mocked<TTSOrchestrator>,
      audioPlayer: mockAudioPlayer as jest.Mocked<AudioPlayer>,
      scriptManager: mockScriptManager as jest.Mocked<ScriptManager>,
      keyboardManager: mockKeyboardManager as jest.Mocked<KeyboardShortcutManager>,
      configStore,
    },
  };
}

describe('Application Controller Property Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // Feature: emergency-tts-presenter, Property 1: TTS synthesis produces audio output
  // Validates: Requirements 1.1
  test('Property 1: TTS synthesis produces audio output', async () => {
    await fc.assert(
      fc.asyncProperty(
        arbitraryText(),
        arbitraryVoiceProfile(),
        async (text, voiceProfile) => {
          const { controller, mocks } = createTestController();
          
          // Set up mock to return audio buffer
          const mockAudioBuffer = createMockAudioBuffer(text);
          mocks.ttsOrchestrator.synthesize.mockResolvedValue(mockAudioBuffer);

          await controller.initialize();

          // Set voice profile and text
          await controller.setVoiceProfile(voiceProfile);
          controller.setCurrentText(text);

          // Trigger synthesis
          await controller.speakCurrentText();

          // Verify TTS was called with correct parameters
          expect(mocks.ttsOrchestrator.synthesize).toHaveBeenCalledWith(text, voiceProfile);

          // Verify audio player was called to play the audio
          expect(mocks.audioPlayer.play).toHaveBeenCalledWith(mockAudioBuffer);

          // Verify audio buffer is defined and has data
          const callArgs = mocks.audioPlayer.play.mock.calls[0];
          expect(callArgs).toBeDefined();
          expect(callArgs[0]).toBeDefined();
          expect(callArgs[0].data).toBeDefined();
          expect(callArgs[0].data.length).toBeGreaterThan(0);
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: emergency-tts-presenter, Property 7: Voice selection persistence
  // Validates: Requirements 3.2
  test('Property 7: Voice selection persistence', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(arbitraryVoiceProfile(), { minLength: 1, maxLength: 10 }),
        arbitraryText(),
        async (voiceProfiles, text) => {
          const { controller, mocks } = createTestController();
          
          // Set up mock to return audio buffer
          const mockAudioBuffer = createMockAudioBuffer(text);
          mocks.ttsOrchestrator.synthesize.mockResolvedValue(mockAudioBuffer);

          await controller.initialize();
          controller.setCurrentText(text);

          // Apply each voice profile and verify it persists
          for (const voiceProfile of voiceProfiles) {
            await controller.setVoiceProfile(voiceProfile);

            // Trigger synthesis
            await controller.speakCurrentText();

            // Verify the voice profile used is the one we set
            const synthesizeCalls = mocks.ttsOrchestrator.synthesize.mock.calls;
            const lastCall = synthesizeCalls[synthesizeCalls.length - 1];
            expect(lastCall[1]).toEqual(voiceProfile);

            // Verify state reflects the current voice profile
            const state = controller.getState();
            expect(state.voiceProfile).toEqual(voiceProfile);
          }
        }
      ),
      { numRuns: 50 }
    );
  });

  // Feature: emergency-tts-presenter, Property 16: UI state synchronization
  // Validates: Requirements 1.2, 1.5, 6.4
  test('Property 16: UI state synchronization', async () => {
    await fc.assert(
      fc.asyncProperty(
        arbitraryText(),
        arbitraryVoiceProfile(),
        async (text, voiceProfile) => {
          const { controller, mocks } = createTestController();
          
          // Track state changes
          const stateChanges: any[] = [];
          controller.on('stateChange', (state) => {
            stateChanges.push({ ...state });
          });

          // Set up mock to return audio buffer with delay to simulate processing
          const mockAudioBuffer = createMockAudioBuffer(text);
          mocks.ttsOrchestrator.synthesize.mockImplementation(async () => {
            // Simulate processing delay
            await new Promise(resolve => setTimeout(resolve, 10));
            return mockAudioBuffer;
          });

          await controller.initialize();

          // Initial state should be IDLE
          const initialState = controller.getState();
          expect(initialState.appState).toBe(AppState.IDLE);

          // Set voice profile and text
          await controller.setVoiceProfile(voiceProfile);
          controller.setCurrentText(text);

          // Clear state changes from setup
          stateChanges.length = 0;

          // Trigger synthesis
          const synthesisPromise = controller.speakCurrentText();

          // State should transition to PROCESSING
          // Wait a bit for state to update
          await new Promise(resolve => setTimeout(resolve, 5));
          const processingState = controller.getState();
          expect(processingState.appState).toBe(AppState.PROCESSING);

          // Wait for synthesis to complete
          await synthesisPromise;

          // State should transition to PLAYING
          const playingState = controller.getState();
          expect(playingState.appState).toBe(AppState.PLAYING);

          // Verify state changes were emitted
          expect(stateChanges.length).toBeGreaterThan(0);

          // Verify each state change reflects current system state
          for (const state of stateChanges) {
            expect(state.appState).toBeDefined();
            expect(state.voiceProfile).toBeDefined();
            expect(state.currentText).toBeDefined();
          }
        }
      ),
      { numRuns: 50 }
    );
  });
});
