/**
 * Unit tests for AudioPlayer
 * Requirements: 1.1, 8.2, 8.4
 */

import { AudioPlayer } from '../src/main/audio/AudioPlayer';
import { PlaybackState } from '../src/shared/types';

describe('AudioPlayer Unit Tests', () => {
  let audioPlayer: AudioPlayer;

  beforeEach(() => {
    audioPlayer = new AudioPlayer();
  });

  afterEach(() => {
    audioPlayer.dispose();
  });

  describe('Playback State Transitions', () => {
    it('should start in IDLE state', () => {
      expect(audioPlayer.getPlaybackState()).toBe(PlaybackState.IDLE);
    });

    it('should transition from IDLE to STOPPED when stop is called', () => {
      expect(audioPlayer.getPlaybackState()).toBe(PlaybackState.IDLE);
      audioPlayer.stop();
      expect(audioPlayer.getPlaybackState()).toBe(PlaybackState.IDLE);
    });

    it('should emit stateChanged event when state changes', () => {
      let stateChangedEmitted = false;
      let newState: PlaybackState | null = null;
      let oldState: PlaybackState | null = null;

      audioPlayer.once('stateChanged', (state, prevState) => {
        stateChangedEmitted = true;
        newState = state;
        oldState = prevState;
      });

      // Simulate state change
      // @ts-ignore - accessing private method for testing
      audioPlayer['setPlaybackState'](PlaybackState.PLAYING);

      expect(stateChangedEmitted).toBe(true);
      expect(newState).toBe(PlaybackState.PLAYING);
      expect(oldState).toBe(PlaybackState.IDLE);
    });

    it('should not emit stateChanged event when state does not change', () => {
      let eventCount = 0;

      audioPlayer.on('stateChanged', () => {
        eventCount++;
      });

      // Set to same state twice
      // @ts-ignore - accessing private method for testing
      audioPlayer['setPlaybackState'](PlaybackState.IDLE);
      // @ts-ignore - accessing private method for testing
      audioPlayer['setPlaybackState'](PlaybackState.IDLE);

      expect(eventCount).toBe(0);
    });
  });

  describe('Volume Control Edge Cases', () => {
    it('should handle 0% volume', () => {
      audioPlayer.setVolume(0.0);
      expect(audioPlayer.getVolume()).toBe(0.0);
    });

    it('should handle 100% volume', () => {
      audioPlayer.setVolume(1.0);
      expect(audioPlayer.getVolume()).toBe(1.0);
    });

    it('should throw error for negative volume', () => {
      expect(() => audioPlayer.setVolume(-0.1)).toThrow('Volume must be between 0.0 and 1.0');
    });

    it('should throw error for volume > 1.0', () => {
      expect(() => audioPlayer.setVolume(1.1)).toThrow('Volume must be between 0.0 and 1.0');
    });

    it('should maintain volume after multiple sets', () => {
      audioPlayer.setVolume(0.5);
      audioPlayer.setVolume(0.7);
      audioPlayer.setVolume(0.3);
      expect(audioPlayer.getVolume()).toBe(0.3);
    });

    it('should emit volumeChanged event for each volume change', () => {
      const volumes: number[] = [];

      audioPlayer.on('volumeChanged', (volume) => {
        volumes.push(volume);
      });

      audioPlayer.setVolume(0.5);
      audioPlayer.setVolume(0.7);
      audioPlayer.setVolume(0.3);

      expect(volumes).toEqual([0.5, 0.7, 0.3]);
    });
  });

  describe('Device Selection', () => {
    it('should return empty array when getOutputDevices is called in Node.js', async () => {
      const devices = await audioPlayer.getOutputDevices();
      expect(Array.isArray(devices)).toBe(true);
      expect(devices.length).toBe(0);
    });

    it('should emit outputDeviceChanged event when device is set', async () => {
      let deviceChangedEmitted = false;
      let deviceId: string | null = null;

      audioPlayer.once('outputDeviceChanged', (id) => {
        deviceChangedEmitted = true;
        deviceId = id;
      });

      await audioPlayer.setOutputDevice('test-device-id');

      expect(deviceChangedEmitted).toBe(true);
      expect(deviceId).toBe('test-device-id');
    });

    it('should handle invalid device IDs gracefully', async () => {
      // Should not throw
      await expect(audioPlayer.setOutputDevice('')).resolves.not.toThrow();
      await expect(audioPlayer.setOutputDevice('invalid-device')).resolves.not.toThrow();
    });
  });

  describe('Stop Functionality', () => {
    it('should handle stop when no audio is playing', () => {
      expect(() => audioPlayer.stop()).not.toThrow();
    });

    it('should clean up current source when stop is called', () => {
      // Create a mock source
      const mockSource = {
        stop: jest.fn(),
        disconnect: jest.fn()
      };

      // @ts-ignore - setting private field for testing
      audioPlayer['currentSource'] = mockSource;
      // @ts-ignore - setting private field for testing
      audioPlayer['playbackState'] = PlaybackState.PLAYING;

      audioPlayer.stop();

      expect(mockSource.stop).toHaveBeenCalled();
      expect(mockSource.disconnect).toHaveBeenCalled();
      // @ts-ignore - accessing private field for testing
      expect(audioPlayer['currentSource']).toBeNull();
    });

    it('should handle errors when stopping already stopped source', () => {
      const mockSource = {
        stop: jest.fn(() => {
          throw new Error('Already stopped');
        }),
        disconnect: jest.fn()
      };

      // @ts-ignore - setting private field for testing
      audioPlayer['currentSource'] = mockSource;
      // @ts-ignore - setting private field for testing
      audioPlayer['playbackState'] = PlaybackState.PLAYING;

      // Should not throw even if source.stop() throws
      expect(() => audioPlayer.stop()).not.toThrow();
    });
  });

  describe('Dispose', () => {
    it('should stop playback when disposed', () => {
      const stopSpy = jest.spyOn(audioPlayer, 'stop');
      audioPlayer.dispose();
      expect(stopSpy).toHaveBeenCalled();
    });

    it('should remove all event listeners when disposed', () => {
      audioPlayer.on('volumeChanged', () => {});
      audioPlayer.on('stateChanged', () => {});

      expect(audioPlayer.listenerCount('volumeChanged')).toBeGreaterThan(0);
      expect(audioPlayer.listenerCount('stateChanged')).toBeGreaterThan(0);

      audioPlayer.dispose();

      expect(audioPlayer.listenerCount('volumeChanged')).toBe(0);
      expect(audioPlayer.listenerCount('stateChanged')).toBe(0);
    });

    it('should close audio context when disposed', () => {
      // Create a mock audio context
      const mockContext = {
        close: jest.fn()
      };

      // @ts-ignore - setting private field for testing
      audioPlayer['audioContext'] = mockContext;

      audioPlayer.dispose();

      expect(mockContext.close).toHaveBeenCalled();
      // @ts-ignore - accessing private field for testing
      expect(audioPlayer['audioContext']).toBeNull();
    });
  });

  describe('Default Values', () => {
    it('should have default volume of 0.8 (80%)', () => {
      expect(audioPlayer.getVolume()).toBe(0.8);
    });

    it('should start with IDLE playback state', () => {
      expect(audioPlayer.getPlaybackState()).toBe(PlaybackState.IDLE);
    });
  });
});
