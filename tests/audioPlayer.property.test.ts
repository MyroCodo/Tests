/**
 * Property-based tests for AudioPlayer
 * Feature: emergency-tts-presenter
 */

import * as fc from 'fast-check';
import { AudioPlayer } from '../src/main/audio/AudioPlayer';
import { PlaybackState } from '../src/shared/types';

describe('AudioPlayer Property Tests', () => {
  let audioPlayer: AudioPlayer;

  beforeEach(() => {
    audioPlayer = new AudioPlayer();
  });

  afterEach(() => {
    audioPlayer.dispose();
  });

  /**
   * Feature: emergency-tts-presenter, Property 11: Stop hotkey halts playback
   * Validates: Requirements 4.2
   * 
   * For any active audio playback, when the stop hotkey is pressed,
   * the audio output should immediately transition to a stopped state.
   */
  describe('Property 11: Stop hotkey halts playback', () => {
    it('should transition to STOPPED state when stop is called during playback', () => {
      fc.assert(
        fc.property(
          fc.constant(PlaybackState.PLAYING),
          (initialState) => {
            // Simulate playback state
            // Note: We can't actually play audio in Node.js tests, so we test the state transition
            
            // Manually set the state to PLAYING (simulating active playback)
            // @ts-ignore - accessing private method for testing
            audioPlayer['playbackState'] = PlaybackState.PLAYING;
            
            // Call stop
            audioPlayer.stop();
            
            // Verify state transitioned to STOPPED or IDLE
            const finalState = audioPlayer.getPlaybackState();
            expect([PlaybackState.STOPPED, PlaybackState.IDLE]).toContain(finalState);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should emit playbackStopped event when stop is called during playback', () => {
      fc.assert(
        fc.property(
          fc.constant(true),
          () => {
            let eventEmitted = false;
            
            // Set up event listener
            audioPlayer.once('playbackStopped', () => {
              eventEmitted = true;
            });
            
            // Simulate playback state
            // @ts-ignore - accessing private field for testing
            audioPlayer['playbackState'] = PlaybackState.PLAYING;
            
            // Create a mock source to simulate active playback
            // @ts-ignore - accessing private field for testing
            audioPlayer['currentSource'] = {
              stop: () => {},
              disconnect: () => {}
            };
            
            // Call stop
            audioPlayer.stop();
            
            // Verify event was emitted
            expect(eventEmitted).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle stop gracefully when no audio is playing', () => {
      fc.assert(
        fc.property(
          fc.constant(PlaybackState.IDLE),
          (initialState) => {
            // Ensure we're in IDLE state
            // @ts-ignore - accessing private field for testing
            audioPlayer['playbackState'] = initialState;
            
            // Call stop should not throw
            expect(() => audioPlayer.stop()).not.toThrow();
            
            // State should remain IDLE
            expect(audioPlayer.getPlaybackState()).toBe(PlaybackState.IDLE);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  /**
   * Feature: emergency-tts-presenter, Property 18: Volume adjustment bounds
   * Validates: Requirements 8.2
   * 
   * For any volume adjustment value between 0% and 100%, when applied,
   * the audio output level should be set to that value and subsequent
   * playback should use the adjusted volume.
   */
  describe('Property 18: Volume adjustment bounds', () => {
    it('should accept and store any volume value between 0.0 and 1.0', () => {
      fc.assert(
        fc.property(
          fc.double({ min: 0.0, max: 1.0, noNaN: true }),
          (volume) => {
            // Apply volume
            audioPlayer.setVolume(volume);
            
            // Verify volume is stored correctly
            const storedVolume = audioPlayer.getVolume();
            expect(storedVolume).toBeCloseTo(volume, 10);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject volume values outside the valid range', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.double({ min: -1000, max: -0.001, noNaN: true }),
            fc.double({ min: 1.001, max: 1000, noNaN: true })
          ),
          (invalidVolume) => {
            // Attempt to set invalid volume should throw
            expect(() => audioPlayer.setVolume(invalidVolume)).toThrow();
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should emit volumeChanged event when volume is adjusted', () => {
      fc.assert(
        fc.property(
          fc.double({ min: 0.0, max: 1.0, noNaN: true }),
          (volume) => {
            let emittedVolume: number | null = null;
            
            audioPlayer.once('volumeChanged', (vol) => {
              emittedVolume = vol;
            });
            
            audioPlayer.setVolume(volume);
            
            expect(emittedVolume).not.toBeNull();
            expect(emittedVolume).toBeCloseTo(volume, 10);
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
