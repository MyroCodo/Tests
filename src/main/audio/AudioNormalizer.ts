/**
 * AudioNormalizer - Analyzes and normalizes audio buffers
 * Ensures consistent volume levels and prevents clipping
 */

import { AudioBuffer as CustomAudioBuffer } from '../../shared/types';

export class AudioNormalizer {
  // Target peak amplitude in dB (between -3dB and 0dB)
  private static readonly TARGET_DB_MIN = -3;
  private static readonly TARGET_DB_MAX = 0;
  private static readonly TARGET_AMPLITUDE = 0.95; // Slightly below 1.0 to prevent clipping

  /**
   * Normalize an audio buffer to target amplitude range
   * @param audioBuffer - The audio buffer to normalize
   * @returns Normalized audio buffer
   */
  static normalize(audioBuffer: CustomAudioBuffer): CustomAudioBuffer {
    // For MP3 format, we need to decode first (handled by AudioPlayer)
    // For WAV/PCM, we can analyze directly
    if (audioBuffer.format === 'mp3') {
      // MP3 normalization would require decoding first
      // Return as-is for now, normalization will happen during playback
      return audioBuffer;
    }

    const normalized = this.normalizeRawAudio(audioBuffer);
    return normalized;
  }

  /**
   * Normalize raw audio data (WAV/PCM)
   */
  private static normalizeRawAudio(audioBuffer: CustomAudioBuffer): CustomAudioBuffer {
    const data = audioBuffer.data;
    const samples = this.extractSamples(data, audioBuffer.format);
    
    if (samples.length === 0) {
      return audioBuffer;
    }

    // Find peak amplitude
    const peakAmplitude = this.findPeakAmplitude(samples);
    
    if (peakAmplitude === 0) {
      // Silent audio, no normalization needed
      return audioBuffer;
    }

    // Calculate gain to reach target amplitude
    const gain = this.TARGET_AMPLITUDE / peakAmplitude;
    
    // Only normalize if gain is needed (peak is too low or too high)
    if (gain > 1.1 || gain < 0.9) {
      const normalizedSamples = this.applySamples(samples, gain);
      const normalizedData = this.samplesToBuffer(normalizedSamples, audioBuffer.format);
      
      return {
        ...audioBuffer,
        data: normalizedData
      };
    }

    return audioBuffer;
  }

  /**
   * Extract samples from audio buffer based on format
   */
  private static extractSamples(data: Buffer, format: string): Float32Array {
    // For WAV format, skip header (44 bytes) and read 16-bit PCM samples
    if (format === 'wav') {
      const headerSize = 44;
      const samples = new Float32Array((data.length - headerSize) / 2);
      
      for (let i = 0; i < samples.length; i++) {
        const offset = headerSize + i * 2;
        const sample = data.readInt16LE(offset);
        samples[i] = sample / 32768.0; // Convert to -1.0 to 1.0 range
      }
      
      return samples;
    }
    
    // For PCM format, read 16-bit samples directly
    if (format === 'pcm') {
      const samples = new Float32Array(data.length / 2);
      
      for (let i = 0; i < samples.length; i++) {
        const sample = data.readInt16LE(i * 2);
        samples[i] = sample / 32768.0;
      }
      
      return samples;
    }

    return new Float32Array(0);
  }

  /**
   * Find the peak amplitude in the samples
   */
  private static findPeakAmplitude(samples: Float32Array): number {
    let peak = 0;
    
    for (let i = 0; i < samples.length; i++) {
      const abs = Math.abs(samples[i]);
      if (abs > peak) {
        peak = abs;
      }
    }
    
    return peak;
  }

  /**
   * Apply gain to samples
   */
  private static applySamples(samples: Float32Array, gain: number): Float32Array {
    const normalized = new Float32Array(samples.length);
    
    for (let i = 0; i < samples.length; i++) {
      let sample = samples[i] * gain;
      
      // Prevent clipping
      if (sample > 1.0) sample = 1.0;
      if (sample < -1.0) sample = -1.0;
      
      normalized[i] = sample;
    }
    
    return normalized;
  }

  /**
   * Convert samples back to buffer
   */
  private static samplesToBuffer(samples: Float32Array, format: string): Buffer {
    if (format === 'wav') {
      // Create new WAV buffer with header
      const headerSize = 44;
      const buffer = Buffer.alloc(headerSize + samples.length * 2);
      
      // Copy WAV header (simplified - would need proper header in production)
      // For now, just write the samples
      for (let i = 0; i < samples.length; i++) {
        const sample = Math.round(samples[i] * 32767);
        buffer.writeInt16LE(sample, headerSize + i * 2);
      }
      
      return buffer;
    }
    
    if (format === 'pcm') {
      const buffer = Buffer.alloc(samples.length * 2);
      
      for (let i = 0; i < samples.length; i++) {
        const sample = Math.round(samples[i] * 32767);
        buffer.writeInt16LE(sample, i * 2);
      }
      
      return buffer;
    }

    return Buffer.alloc(0);
  }

  /**
   * Analyze audio buffer and return peak amplitude in dB
   */
  static analyzePeakDb(audioBuffer: CustomAudioBuffer): number {
    const samples = this.extractSamples(audioBuffer.data, audioBuffer.format);
    const peak = this.findPeakAmplitude(samples);
    
    if (peak === 0) {
      return -Infinity;
    }
    
    return 20 * Math.log10(peak);
  }

  /**
   * Check if audio buffer needs normalization
   */
  static needsNormalization(audioBuffer: CustomAudioBuffer): boolean {
    const peakDb = this.analyzePeakDb(audioBuffer);
    
    if (peakDb === -Infinity) {
      return false; // Silent audio
    }
    
    return peakDb < this.TARGET_DB_MIN || peakDb > this.TARGET_DB_MAX;
  }
}
