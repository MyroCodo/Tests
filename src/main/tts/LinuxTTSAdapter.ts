/**
 * Linux TTS Adapter using espeak-ng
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
 * Linux TTS implementation using espeak-ng
 */
export class LinuxTTSAdapter implements LocalTTSAdapter {
  /**
   * Check if espeak-ng is available
   */
  async isAvailable(): Promise<boolean> {
    try {
      await execAsync('which espeak-ng');
      return true;
    } catch {
      // Try espeak as fallback
      try {
        await execAsync('which espeak');
        return true;
      } catch {
        return false;
      }
    }
  }

  /**
   * Get the espeak command (espeak-ng or espeak)
   */
  private async getEspeakCommand(): Promise<string> {
    try {
      await execAsync('which espeak-ng');
      return 'espeak-ng';
    } catch {
      return 'espeak';
    }
  }

  /**
   * Synthesize text to speech using espeak-ng
   */
  async synthesize(text: string, voice: string, options: LocalTTSOptions): Promise<AudioBuffer> {
    const tempDir = await mkdtemp(join(tmpdir(), 'tts-'));
    const outputPath = join(tempDir, 'output.wav');

    try {
      const espeakCmd = await this.getEspeakCommand();

      // Map rate (0.5-2.0) to espeak speed (80-450 wpm)
      // Default espeak speed is ~175 wpm
      const speed = Math.round(175 * options.rate);

      // Map pitch (0.8-1.2) to espeak pitch (0-99, default 50)
      // 0.8 = 40, 1.0 = 50, 1.2 = 60
      const pitch = Math.round(50 + (options.pitch - 1.0) * 50);

      // Map volume (0.0-1.0) to espeak amplitude (0-200, default 100)
      const amplitude = Math.round(options.volume * 100);

      // Build the espeak command
      const command = [
        espeakCmd,
        '-v', voice,
        '-s', speed.toString(),
        '-p', pitch.toString(),
        '-a', amplitude.toString(),
        '-w', outputPath,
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
      throw new Error(`Linux TTS synthesis failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * List available voices for espeak-ng
   */
  async listVoices(): Promise<Voice[]> {
    try {
      const espeakCmd = await this.getEspeakCommand();
      const { stdout } = await execAsync(`${espeakCmd} --voices`);
      const lines = stdout.trim().split('\n').slice(1); // Skip header line
      
      const voices: Voice[] = [];
      
      for (const line of lines) {
        // Parse voice line format (whitespace-separated)
        const parts = line.trim().split(/\s+/);
        if (parts.length >= 4) {
          const [pty, language, , name] = parts;
          voices.push({
            id: language,
            name: name || language,
            language: language,
            engine: 'local'
          });
        }
      }
      
      return voices;
    } catch (error) {
      throw new Error(`Failed to list Linux voices: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Estimate audio duration based on text length and rate
   */
  private estimateDuration(text: string, rate: number): number {
    const words = text.split(/\s+/).length;
    const baseMinutes = words / 150;
    const adjustedMinutes = baseMinutes / rate;
    return adjustedMinutes * 60;
  }
}
