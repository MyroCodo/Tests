/**
 * macOS TTS Adapter using the 'say' command
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import { readFile, unlink, mkdtemp } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';
import { AudioBuffer, Voice } from '../../shared/types';
import { LocalTTSAdapter, LocalTTSOptions } from './LocalTTSAdapter';

const execAsync = promisify(exec);

/**
 * macOS TTS implementation using the 'say' command
 */
export class MacOSTTSAdapter implements LocalTTSAdapter {
  /**
   * Check if the 'say' command is available
   */
  async isAvailable(): Promise<boolean> {
    try {
      await execAsync('which say');
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Synthesize text to speech using macOS 'say' command
   */
  async synthesize(text: string, voice: string, options: LocalTTSOptions): Promise<AudioBuffer> {
    // Create temporary directory for audio output
    const tempDir = await mkdtemp(join(tmpdir(), 'tts-'));
    const outputPath = join(tempDir, 'output.wav');

    try {
      // Map rate (0.5-2.0) to words per minute (default is ~175 wpm)
      // 1.0 = 175 wpm, 0.5 = 87.5 wpm, 2.0 = 350 wpm
      const wordsPerMinute = Math.round(175 * options.rate);

      // Build the 'say' command
      // Note: macOS 'say' doesn't support pitch adjustment directly
      const command = [
        'say',
        '-v', voice,
        '-r', wordsPerMinute.toString(),
        '-o', outputPath,
        '--data-format=LEI16@22050', // 16-bit linear PCM, 22050 Hz
        `"${text.replace(/"/g, '\\"')}"`
      ].join(' ');

      // Execute the command
      await execAsync(command);

      // Read the generated audio file
      const audioData = await readFile(outputPath);

      // Clean up temporary file
      await unlink(outputPath);

      return {
        data: audioData,
        format: 'wav',
        sampleRate: 22050,
        channels: 1,
        duration: this.estimateDuration(text, options.rate)
      };
    } catch (error) {
      throw new Error(`macOS TTS synthesis failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * List available voices on macOS
   */
  async listVoices(): Promise<Voice[]> {
    try {
      const { stdout } = await execAsync('say -v ?');
      const lines = stdout.trim().split('\n');
      
      const voices: Voice[] = [];
      
      for (const line of lines) {
        // Parse voice line format: "VoiceName    language    # Description"
        const match = line.match(/^(\S+)\s+([a-z]{2}_[A-Z]{2})/);
        if (match) {
          const [, name, locale] = match;
          voices.push({
            id: name,
            name: name,
            language: locale.replace('_', '-'),
            engine: 'local'
          });
        }
      }
      
      return voices;
    } catch (error) {
      throw new Error(`Failed to list macOS voices: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Estimate audio duration based on text length and rate
   */
  private estimateDuration(text: string, rate: number): number {
    // Average speaking rate is ~150 words per minute at normal speed
    const words = text.split(/\s+/).length;
    const baseMinutes = words / 150;
    const adjustedMinutes = baseMinutes / rate;
    return adjustedMinutes * 60; // Convert to seconds
  }
}
