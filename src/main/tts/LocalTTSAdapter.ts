/**
 * Local TTS Adapter - Platform-specific text-to-speech implementation
 */

import { AudioBuffer, Voice } from '../../shared/types';

/**
 * Platform types supported by the application
 */
export type Platform = 'darwin' | 'win32' | 'linux';

/**
 * Options for local TTS synthesis
 */
export interface LocalTTSOptions {
  rate: number; // 0.5 to 2.0
  pitch: number; // 0.8 to 1.2
  volume: number; // 0.0 to 1.0
}

/**
 * Base interface for local TTS adapters
 */
export interface LocalTTSAdapter {
  /**
   * Synthesize text to speech and return audio buffer
   */
  synthesize(text: string, voice: string, options: LocalTTSOptions): Promise<AudioBuffer>;

  /**
   * List available voices for this TTS engine
   */
  listVoices(): Promise<Voice[]>;

  /**
   * Check if this TTS engine is available on the current platform
   */
  isAvailable(): Promise<boolean>;
}

/**
 * Detect the current platform
 */
export function detectPlatform(): Platform {
  const platform = process.platform;
  
  if (platform === 'darwin' || platform === 'win32' || platform === 'linux') {
    return platform;
  }
  
  throw new Error(`Unsupported platform: ${platform}`);
}

/**
 * Get the appropriate LocalTTSAdapter for the current platform
 */
export async function getLocalTTSAdapter(): Promise<LocalTTSAdapter> {
  const platform = detectPlatform();
  
  switch (platform) {
    case 'darwin':
      const { MacOSTTSAdapter } = await import('./MacOSTTSAdapter');
      return new MacOSTTSAdapter();
    
    case 'linux':
      const { LinuxTTSAdapter } = await import('./LinuxTTSAdapter');
      return new LinuxTTSAdapter();
    
    case 'win32':
      const { WindowsTTSAdapter } = await import('./WindowsTTSAdapter');
      return new WindowsTTSAdapter();
    
    default:
      throw new Error(`No TTS adapter available for platform: ${platform}`);
  }
}
