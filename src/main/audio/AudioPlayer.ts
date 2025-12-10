/**
 * AudioPlayer - Manages audio playback with volume control and device selection
 * Uses Web Audio API for cross-platform audio playback
 */

import { AudioBuffer as CustomAudioBuffer, PlaybackState } from '../../shared/types';
import { EventEmitter } from 'events';
import { AudioNormalizer } from './AudioNormalizer';
import { getErrorLogger, ErrorLogger } from '../../shared/errorLogger';

export interface AudioDevice {
  deviceId: string;
  label: string;
  kind: string;
}

// Type definitions for Web Audio API (available in browser/Electron renderer)
type AudioContext = any;
type GainNode = any;
type AudioBufferSourceNode = any;
type WebAudioBuffer = any;

// Global declarations for browser APIs
declare const window: any;
declare const navigator: any;

export class AudioPlayer extends EventEmitter {
  private audioContext: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private currentSource: AudioBufferSourceNode | null = null;
  private playbackState: PlaybackState = PlaybackState.IDLE;
  private volume: number = 0.8; // Default 80%
  private outputDeviceId: string | null = null;
  private errorLogger: ErrorLogger;

  constructor() {
    super();
    this.errorLogger = getErrorLogger();
  }

  /**
   * Initialize the audio context and gain node
   */
  private initializeAudioContext(): void {
    if (!this.audioContext) {
      // Check if we're in a browser/Electron renderer environment
      if (typeof window !== 'undefined') {
        // @ts-ignore - AudioContext is available in Electron renderer
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        this.audioContext = new AudioContextClass();
        this.gainNode = this.audioContext.createGain();
        this.gainNode.gain.value = this.volume;
        this.gainNode.connect(this.audioContext.destination);
      }
    }
  }

  /**
   * Play an audio buffer
   * @param audioBuffer - The audio buffer to play
   */
  async play(audioBuffer: CustomAudioBuffer): Promise<void> {
    try {
      this.errorLogger.info('AudioPlayer', 'Starting audio playback');
      
      this.initializeAudioContext();

      if (!this.audioContext || !this.gainNode) {
        const error = new Error('Audio context not initialized. Audio playback may not be available in this environment.');
        this.errorLogger.error('AudioPlayer', 'Audio context initialization failed', error);
        throw error;
      }

      // Stop any currently playing audio
      this.stop();

      // Normalize audio before playback
      const normalizedBuffer = AudioNormalizer.normalize(audioBuffer);

      // Decode the audio data
      const decodedBuffer = await this.decodeAudioData(normalizedBuffer);

      // Create a buffer source
      this.currentSource = this.audioContext.createBufferSource();
      this.currentSource.buffer = decodedBuffer;
      this.currentSource.connect(this.gainNode);

      // Set up event handlers
      this.currentSource.onended = () => {
        this.setPlaybackState(PlaybackState.IDLE);
        this.emit('playbackEnded');
        this.errorLogger.info('AudioPlayer', 'Playback ended normally');
      };

      // Start playback
      this.currentSource.start(0);
      this.setPlaybackState(PlaybackState.PLAYING);
      this.emit('playbackStarted');
      this.errorLogger.info('AudioPlayer', 'Playback started successfully');
    } catch (error) {
      this.errorLogger.error('AudioPlayer', 'Audio playback failed', error as Error, {
        format: audioBuffer.format,
        duration: audioBuffer.duration
      });
      this.setPlaybackState(PlaybackState.ERROR);
      this.emit('playbackError', error);
      throw error;
    }
  }

  /**
   * Stop playback immediately
   */
  stop(): void {
    if (this.currentSource) {
      try {
        this.currentSource.stop();
        this.currentSource.disconnect();
      } catch (error) {
        // Source may already be stopped
      }
      this.currentSource = null;
    }
    
    if (this.playbackState === PlaybackState.PLAYING) {
      this.setPlaybackState(PlaybackState.STOPPED);
      this.emit('playbackStopped');
    }
  }

  /**
   * Set the volume level
   * @param level - Volume level between 0.0 and 1.0
   */
  setVolume(level: number): void {
    if (isNaN(level) || level < 0 || level > 1) {
      throw new Error('Volume must be between 0.0 and 1.0');
    }

    this.volume = level;

    if (this.gainNode) {
      this.gainNode.gain.value = level;
    }

    this.emit('volumeChanged', level);
  }

  /**
   * Get the current volume level
   */
  getVolume(): number {
    return this.volume;
  }

  /**
   * Get the current playback state
   */
  getPlaybackState(): PlaybackState {
    return this.playbackState;
  }

  /**
   * Set the output device for audio playback
   * @param deviceId - The device ID to use for output
   */
  async setOutputDevice(deviceId: string): Promise<void> {
    this.outputDeviceId = deviceId;
    
    // Note: Web Audio API doesn't directly support device selection
    // This would require using HTMLMediaElement with setSinkId()
    // For now, we store the preference for future implementation
    this.emit('outputDeviceChanged', deviceId);
  }

  /**
   * Get available audio output devices
   */
  async getOutputDevices(): Promise<AudioDevice[]> {
    try {
      // Check if we're in a browser/Electron renderer environment
      if (typeof navigator === 'undefined' || !navigator.mediaDevices) {
        this.errorLogger.warn('AudioPlayer', 'Media devices API not available');
        return [];
      }

      // Request permission to enumerate devices
      await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const devices = await navigator.mediaDevices.enumerateDevices();
      const audioOutputs = devices
        .filter((device: any) => device.kind === 'audiooutput')
        .map((device: any) => ({
          deviceId: device.deviceId,
          label: device.label || `Audio Output ${device.deviceId.slice(0, 8)}`,
          kind: device.kind
        }));

      this.errorLogger.info('AudioPlayer', 'Enumerated audio devices', { count: audioOutputs.length });
      return audioOutputs;
    } catch (error) {
      this.errorLogger.error('AudioPlayer', 'Failed to enumerate audio devices', error as Error);
      console.error('Failed to enumerate audio devices:', error);
      return [];
    }
  }

  /**
   * Decode audio data from buffer
   */
  private async decodeAudioData(audioBuffer: CustomAudioBuffer): Promise<WebAudioBuffer> {
    if (!this.audioContext) {
      throw new Error('Audio context not initialized');
    }

    // Convert Node.js Buffer to ArrayBuffer
    const arrayBuffer = audioBuffer.data.buffer.slice(
      audioBuffer.data.byteOffset,
      audioBuffer.data.byteOffset + audioBuffer.data.byteLength
    );

    return await this.audioContext.decodeAudioData(arrayBuffer);
  }

  /**
   * Set the playback state and emit event
   */
  private setPlaybackState(state: PlaybackState): void {
    const previousState = this.playbackState;
    this.playbackState = state;
    
    if (previousState !== state) {
      this.emit('stateChanged', state, previousState);
    }
  }

  /**
   * Clean up resources
   */
  dispose(): void {
    this.stop();
    
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
    
    this.gainNode = null;
    this.removeAllListeners();
  }
}
