/**
 * Wizard Manager - Handles quick-start wizard window and logic
 */

import { BrowserWindow, ipcMain } from 'electron';
import * as path from 'path';
import { ConfigStore } from '../shared/config';
import { getLocalTTSAdapter, detectPlatform } from './tts/LocalTTSAdapter';
import { AWSPollyAdapter } from './tts/AWSPollyAdapter';
import { Voice } from '../shared/types';
import { AudioPlayer } from './audio/AudioPlayer';

export class WizardManager {
  private wizardWindow: BrowserWindow | null = null;
  private configStore: ConfigStore;
  private audioPlayer: AudioPlayer;
  private onComplete: () => void;

  constructor(configStore: ConfigStore, onComplete: () => void) {
    this.configStore = configStore;
    this.audioPlayer = new AudioPlayer();
    this.onComplete = onComplete;
  }

  /**
   * Show the wizard window
   */
  async show(): Promise<void> {
    console.log('[DEBUG] WizardManager.show() called');
    
    if (this.wizardWindow) {
      console.log('[DEBUG] Wizard window already exists, focusing');
      this.wizardWindow.focus();
      return;
    }

    console.log('[DEBUG] Creating wizard window...');
    this.wizardWindow = new BrowserWindow({
      width: 800,
      height: 700,
      resizable: false,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        preload: path.join(__dirname, 'wizardPreload.js')
      },
      title: 'Quick Start Wizard',
      // Don't set modal: true without a parent window
    });
    console.log('[DEBUG] Wizard window created');

    // Load wizard HTML
    const wizardPath = path.join(__dirname, '../renderer/wizard.html');
    console.log('[DEBUG] Loading wizard HTML from:', wizardPath);
    await this.wizardWindow.loadFile(wizardPath);
    console.log('[DEBUG] Wizard HTML loaded');

    // Set up IPC handlers
    console.log('[DEBUG] Setting up wizard IPC handlers');
    this.setupIPCHandlers();
    console.log('[DEBUG] Wizard IPC handlers set up');

    // Handle window close
    this.wizardWindow.on('closed', () => {
      console.log('[DEBUG] Wizard window closed event');
      this.cleanup();
      this.wizardWindow = null;
    });
    
    // Show the window
    console.log('[DEBUG] Showing wizard window');
    this.wizardWindow.show();
    console.log('[DEBUG] Wizard window shown');
  }

  /**
   * Close the wizard window
   */
  close(): void {
    if (this.wizardWindow) {
      this.wizardWindow.close();
      this.wizardWindow = null;
    }
  }

  /**
   * Set up IPC handlers for wizard
   */
  private setupIPCHandlers(): void {
    // Detect local TTS
    ipcMain.handle('wizard:detectLocalTTS', async () => {
      return await this.detectLocalTTS();
    });

    // Test AWS connection
    ipcMain.handle('wizard:testAWSConnection', async (_event, region: string, accessKeyId: string, secretAccessKey: string) => {
      return await this.testAWSConnection(region, accessKeyId, secretAccessKey);
    });

    // Get available voices
    ipcMain.handle('wizard:getAvailableVoices', async (_event, engine: 'aws' | 'local') => {
      return await this.getAvailableVoices(engine);
    });

    // Test audio
    ipcMain.handle('wizard:testAudio', async (_event, text: string, voiceId: string, engine: 'aws' | 'local', volume: number) => {
      return await this.testAudio(text, voiceId, engine, volume);
    });

    // Stop audio
    ipcMain.on('wizard:stopAudio', () => {
      this.audioPlayer.stop();
    });

    // Save configuration
    ipcMain.handle('wizard:saveConfig', async (_event, config: any) => {
      return await this.saveConfiguration(config);
    });

    // Skip wizard
    ipcMain.on('wizard:skip', () => {
      this.close();
      this.onComplete();
    });

    // Finish wizard
    ipcMain.on('wizard:finish', () => {
      this.close();
      this.onComplete();
    });
  }

  /**
   * Detect local TTS availability
   */
  private async detectLocalTTS(): Promise<{ available: boolean; engine: string }> {
    try {
      const platform = detectPlatform();
      const adapter = await getLocalTTSAdapter();
      const available = await adapter.isAvailable();

      let engineName = 'Local TTS';
      switch (platform) {
        case 'darwin':
          engineName = 'macOS Speech';
          break;
        case 'win32':
          engineName = 'Windows SAPI';
          break;
        case 'linux':
          engineName = 'eSpeak-ng';
          break;
      }

      return { available, engine: engineName };
    } catch (error) {
      console.error('Failed to detect local TTS:', error);
      return { available: false, engine: 'Unknown' };
    }
  }

  /**
   * Test AWS connection
   */
  private async testAWSConnection(region: string, accessKeyId: string, secretAccessKey: string): Promise<boolean> {
    try {
      const adapter = new AWSPollyAdapter(region, { accessKeyId, secretAccessKey });
      return await adapter.testConnection();
    } catch (error) {
      console.error('AWS connection test failed:', error);
      return false;
    }
  }

  /**
   * Get available voices for engine
   */
  private async getAvailableVoices(engine: 'aws' | 'local'): Promise<Voice[]> {
    try {
      if (engine === 'local') {
        const adapter = await getLocalTTSAdapter();
        return await adapter.listVoices();
      } else {
        // For AWS, we need credentials from config or use default region
        const config = this.configStore.getConfig();
        const adapter = new AWSPollyAdapter(
          config.tts.awsRegion,
          config.tts.awsCredentials
        );
        return await adapter.listVoices();
      }
    } catch (error) {
      console.error('Failed to get available voices:', error);
      return [];
    }
  }

  /**
   * Test audio playback
   */
  private async testAudio(text: string, voiceId: string, engine: 'aws' | 'local', volume: number): Promise<void> {
    try {
      // Set volume
      this.audioPlayer.setVolume(volume);

      // Synthesize audio
      let audioBuffer;
      
      if (engine === 'local') {
        const adapter = await getLocalTTSAdapter();
        audioBuffer = await adapter.synthesize(text, voiceId, {
          rate: 1.0,
          pitch: 1.0,
          volume: volume
        });
      } else {
        const config = this.configStore.getConfig();
        const adapter = new AWSPollyAdapter(
          config.tts.awsRegion,
          config.tts.awsCredentials
        );
        audioBuffer = await adapter.synthesize(text, voiceId, {
          engine: 'standard',
          rate: '100%',
          pitch: 'default',
          outputFormat: 'mp3'
        });
      }

      // Play audio
      await this.audioPlayer.play(audioBuffer);
    } catch (error) {
      console.error('Audio test failed:', error);
      throw error;
    }
  }

  /**
   * Save wizard configuration
   */
  private async saveConfiguration(config: any): Promise<void> {
    try {
      // Merge with existing config
      const currentConfig = this.configStore.getConfig();
      const updatedConfig = {
        ...currentConfig,
        tts: {
          ...currentConfig.tts,
          ...config.tts
        },
        audio: {
          ...currentConfig.audio,
          ...config.audio
        }
      };

      // Save configuration
      await this.configStore.save(updatedConfig);
    } catch (error) {
      console.error('Failed to save wizard configuration:', error);
      throw error;
    }
  }

  /**
   * Cleanup resources
   */
  private cleanup(): void {
    // Remove IPC handlers
    ipcMain.removeHandler('wizard:detectLocalTTS');
    ipcMain.removeHandler('wizard:testAWSConnection');
    ipcMain.removeHandler('wizard:getAvailableVoices');
    ipcMain.removeHandler('wizard:testAudio');
    ipcMain.removeAllListeners('wizard:stopAudio');
    ipcMain.removeHandler('wizard:saveConfig');
    ipcMain.removeAllListeners('wizard:skip');
    ipcMain.removeAllListeners('wizard:finish');

    // Stop any playing audio
    this.audioPlayer.stop();
  }
}
