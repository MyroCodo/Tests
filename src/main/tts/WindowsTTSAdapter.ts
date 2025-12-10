/**
 * Windows TTS Adapter using SAPI 5 via PowerShell
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import { readFile, unlink, mkdtemp, writeFile } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';
import { AudioBuffer, Voice } from '../../shared/types';
import { LocalTTSAdapter, LocalTTSOptions } from './LocalTTSAdapter';

const execAsync = promisify(exec);

/**
 * Windows TTS implementation using SAPI 5
 */
export class WindowsTTSAdapter implements LocalTTSAdapter {
  /**
   * Check if PowerShell and SAPI are available
   */
  async isAvailable(): Promise<boolean> {
    try {
      // Check if PowerShell is available
      await execAsync('powershell -Command "exit 0"');
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Synthesize text to speech using Windows SAPI 5
   */
  async synthesize(text: string, voice: string, options: LocalTTSOptions): Promise<AudioBuffer> {
    const tempDir = await mkdtemp(join(tmpdir(), 'tts-'));
    const outputPath = join(tempDir, 'output.wav');
    const scriptPath = join(tempDir, 'tts-script.ps1');

    try {
      // Map rate (0.5-2.0) to SAPI rate (-10 to 10)
      // 0.5 = -10, 1.0 = 0, 2.0 = 10
      const rate = Math.round((options.rate - 1.0) * 10);
      const clampedRate = Math.max(-10, Math.min(10, rate));

      // Map volume (0.0-1.0) to SAPI volume (0-100)
      const volume = Math.round(options.volume * 100);

      // Create PowerShell script for TTS
      const psScript = `
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer

# Set voice
try {
  $synth.SelectVoice("${voice.replace(/"/g, '`"')}")
} catch {
  Write-Host "Warning: Could not select voice ${voice}, using default"
}

# Set rate and volume
$synth.Rate = ${clampedRate}
$synth.Volume = ${volume}

# Configure output to WAV file
$synth.SetOutputToWaveFile("${outputPath.replace(/\\/g, '\\\\')}")

# Synthesize text
$text = @"
${text.replace(/"/g, '`"')}
"@
$synth.Speak($text)

# Clean up
$synth.Dispose()
`;

      // Write PowerShell script to file
      await writeFile(scriptPath, psScript, 'utf-8');

      // Execute PowerShell script
      await execAsync(`powershell -ExecutionPolicy Bypass -File "${scriptPath}"`);

      // Read the generated audio file
      const audioData = await readFile(outputPath);

      // Clean up temporary files
      await unlink(outputPath);
      await unlink(scriptPath);

      return {
        data: audioData,
        format: 'wav',
        sampleRate: 22050,
        channels: 1,
        duration: this.estimateDuration(text, options.rate)
      };
    } catch (error) {
      throw new Error(`Windows TTS synthesis failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * List available voices on Windows
   */
  async listVoices(): Promise<Voice[]> {
    try {
      const psScript = `
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$voices = $synth.GetInstalledVoices()
foreach ($voice in $voices) {
  $info = $voice.VoiceInfo
  Write-Host "$($info.Name)|$($info.Culture.Name)|$($info.Gender)"
}
$synth.Dispose()
`;

      const { stdout } = await execAsync(`powershell -Command "${psScript.replace(/"/g, '\\"')}"`);
      const lines = stdout.trim().split('\n');
      
      const voices: Voice[] = [];
      
      for (const line of lines) {
        const parts = line.trim().split('|');
        if (parts.length >= 2) {
          const [name, language, gender] = parts;
          voices.push({
            id: name,
            name: name,
            language: language,
            gender: gender?.toLowerCase() as 'male' | 'female' | 'neutral' | undefined,
            engine: 'local'
          });
        }
      }
      
      return voices;
    } catch (error) {
      throw new Error(`Failed to list Windows voices: ${error instanceof Error ? error.message : String(error)}`);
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
