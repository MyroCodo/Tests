/**
 * Application Controller
 * Central state management and coordination for the Emergency TTS Presenter
 */

import { EventEmitter } from 'events';
import { 
  Script, 
  VoiceProfile, 
  PlaybackState, 
  AppConfig,
  AudioBuffer 
} from '../shared/types';
import { TTSOrchestrator } from './tts/TTSOrchestrator';
import { AudioPlayer } from './audio/AudioPlayer';
import { ScriptManager } from './script/ScriptManager';
import { KeyboardShortcutManager, ShortcutAction } from './keyboard/KeyboardShortcutManager';
import { ConfigStore } from '../shared/config';
import { getErrorLogger, ErrorLogger } from '../shared/errorLogger';

/**
 * Application state enumeration
 */
export enum AppState {
  IDLE = 'IDLE',
  PROCESSING = 'PROCESSING',
  PLAYING = 'PLAYING',
  ERROR = 'ERROR'
}

/**
 * Application state interface
 */
export interface ApplicationState {
  appState: AppState;
  currentScript: Script | null;
  currentText: string;
  voiceProfile: VoiceProfile;
  playbackState: PlaybackState;
  volume: number;
  error: Error | null;
}

/**
 * Application Controller
 * Manages central state and coordinates between components
 */
export class ApplicationController extends EventEmitter {
  private state: ApplicationState;
  private ttsOrchestrator: TTSOrchestrator;
  private audioPlayer: AudioPlayer;
  private scriptManager: ScriptManager;
  private keyboardManager: KeyboardShortcutManager;
  private configStore: ConfigStore;
  private errorLogger: ErrorLogger;

  constructor(
    ttsOrchestrator: TTSOrchestrator,
    audioPlayer: AudioPlayer,
    scriptManager: ScriptManager,
    keyboardManager: KeyboardShortcutManager,
    configStore: ConfigStore
  ) {
    super();
    
    this.ttsOrchestrator = ttsOrchestrator;
    this.audioPlayer = audioPlayer;
    this.scriptManager = scriptManager;
    this.keyboardManager = keyboardManager;
    this.configStore = configStore;
    this.errorLogger = getErrorLogger();

    // Initialize state
    const config = configStore.getConfig();
    this.state = {
      appState: AppState.IDLE,
      currentScript: null,
      currentText: '',
      voiceProfile: config.tts.defaultVoiceProfile,
      playbackState: PlaybackState.IDLE,
      volume: config.audio.defaultVolume,
      error: null
    };

    // Set up audio player event listeners
    this.setupAudioPlayerListeners();
    
    // Clear old logs on startup
    this.errorLogger.clearOldLogs(7);
  }

  /**
   * Initialize the application controller
   */
  async initialize(): Promise<void> {
    try {
      this.errorLogger.info('Application', 'Initializing application controller');
      
      // Initialize TTS orchestrator
      await this.ttsOrchestrator.initialize();

      // Set initial volume
      this.audioPlayer.setVolume(this.state.volume);

      // Register keyboard shortcuts
      this.registerKeyboardShortcuts();

      // Emit initial state
      this.emitStateChange();
      
      this.errorLogger.info('Application', 'Application controller initialized successfully');
    } catch (error) {
      this.errorLogger.error('Application', 'Failed to initialize application controller', error as Error);
      throw error;
    }
  }

  /**
   * Get current application state
   */
  getState(): ApplicationState {
    return { ...this.state };
  }

  /**
   * Set current text for synthesis
   */
  setCurrentText(text: string): void {
    this.state.currentText = text;
    this.emitStateChange();
  }

  /**
   * Set current script
   */
  setCurrentScript(script: Script | null): void {
    this.state.currentScript = script;
    this.emitStateChange();
  }

  /**
   * Set voice profile
   */
  async setVoiceProfile(voiceProfile: VoiceProfile): Promise<void> {
    this.state.voiceProfile = voiceProfile;
    
    // Persist to configuration
    const config = this.configStore.getConfig();
    config.tts.defaultVoiceProfile = voiceProfile;
    await this.configStore.save(config);
    
    this.emitStateChange();
  }

  /**
   * Set volume
   */
  setVolume(volume: number): void {
    if (volume < 0 || volume > 1) {
      throw new Error('Volume must be between 0.0 and 1.0');
    }
    
    this.state.volume = volume;
    this.audioPlayer.setVolume(volume);
    this.emitStateChange();
  }

  /**
   * Synthesize and play current text
   */
  async speakCurrentText(): Promise<void> {
    if (!this.state.currentText || this.state.currentText.trim().length === 0) {
      return;
    }

    await this.synthesizeAndPlay(this.state.currentText);
  }

  /**
   * Synthesize and play current script block
   */
  async speakCurrentBlock(): Promise<void> {
    if (!this.state.currentScript) {
      return;
    }

    const currentBlock = this.scriptManager.getCurrentBlock(this.state.currentScript);
    if (!currentBlock) {
      return;
    }

    await this.synthesizeAndPlay(currentBlock.text);
  }

  /**
   * Synthesize and play text
   */
  private async synthesizeAndPlay(text: string): Promise<void> {
    try {
      this.errorLogger.info('TTS', 'Starting synthesis', { textLength: text.length });
      
      // Transition to processing state
      this.setState(AppState.PROCESSING);

      // Synthesize text to audio
      const audioBuffer: AudioBuffer = await this.ttsOrchestrator.synthesize(
        text,
        this.state.voiceProfile
      );

      this.errorLogger.info('TTS', 'Synthesis completed successfully');

      // Transition to playing state
      this.setState(AppState.PLAYING);

      // Play audio
      await this.audioPlayer.play(audioBuffer);

    } catch (error) {
      this.errorLogger.error('TTS', 'Failed to synthesize and play', error as Error, {
        textLength: text.length,
        voiceProfile: this.state.voiceProfile
      });
      this.handleError(error as Error);
    }
  }

  /**
   * Stop playback
   */
  stop(): void {
    this.audioPlayer.stop();
    this.setState(AppState.IDLE);
  }

  /**
   * Navigate to next script block
   */
  nextBlock(): void {
    if (!this.state.currentScript) {
      return;
    }

    const nextBlock = this.scriptManager.nextBlock(this.state.currentScript);
    if (nextBlock) {
      this.emitStateChange();
    }
  }

  /**
   * Navigate to previous script block
   */
  previousBlock(): void {
    if (!this.state.currentScript) {
      return;
    }

    const prevBlock = this.scriptManager.previousBlock(this.state.currentScript);
    if (prevBlock) {
      this.emitStateChange();
    }
  }

  /**
   * Load script from file
   */
  async loadScript(filePath: string): Promise<void> {
    try {
      this.errorLogger.info('Script', 'Loading script', { filePath });
      const script = await this.scriptManager.loadScript(filePath);
      this.setCurrentScript(script);
      this.emit('scriptLoaded', script);
      this.errorLogger.info('Script', 'Script loaded successfully', { 
        filePath, 
        blockCount: script.blocks.length 
      });
    } catch (error) {
      this.errorLogger.error('Script', 'Failed to load script', error as Error, { filePath });
      this.handleError(error as Error);
      throw error; // Re-throw so caller can handle
    }
  }

  /**
   * Save current script
   */
  async saveScript(filePath: string): Promise<void> {
    if (!this.state.currentScript) {
      const error = new Error('No script to save');
      this.errorLogger.error('Script', 'Save failed: no script loaded', error);
      throw error;
    }

    try {
      this.errorLogger.info('Script', 'Saving script', { filePath });
      
      // Update the script's file path if it's different
      if (this.state.currentScript.filePath !== filePath) {
        this.state.currentScript.filePath = filePath;
      }
      
      await this.scriptManager.saveScript(this.state.currentScript, filePath);
      this.emit('scriptSaved', this.state.currentScript);
      
      this.errorLogger.info('Script', 'Script saved successfully', { filePath });
    } catch (error) {
      this.errorLogger.error('Script', 'Failed to save script', error as Error, { filePath });
      this.handleError(error as Error);
      throw error; // Re-throw so caller can handle
    }
  }

  /**
   * Set application state
   */
  private setState(appState: AppState): void {
    const previousState = this.state.appState;
    this.state.appState = appState;
    
    // Clear error when transitioning away from error state
    if (previousState === AppState.ERROR && appState !== AppState.ERROR) {
      this.state.error = null;
    }
    
    this.emitStateChange();
  }

  /**
   * Handle errors
   */
  private handleError(error: Error): void {
    this.state.error = error;
    this.setState(AppState.ERROR);
    
    // Emit error with serializable format for IPC
    this.emit('error', {
      message: error.message,
      stack: error.stack,
      name: error.name
    });
  }

  /**
   * Emit state change event
   */
  private emitStateChange(): void {
    this.emit('stateChange', this.getState());
  }

  /**
   * Set up audio player event listeners
   */
  private setupAudioPlayerListeners(): void {
    this.audioPlayer.on('stateChanged', (playbackState: PlaybackState) => {
      this.state.playbackState = playbackState;
      
      // Update app state based on playback state
      if (playbackState === PlaybackState.IDLE || playbackState === PlaybackState.STOPPED) {
        this.setState(AppState.IDLE);
      } else if (playbackState === PlaybackState.ERROR) {
        this.setState(AppState.ERROR);
      }
    });

    this.audioPlayer.on('playbackEnded', () => {
      this.setState(AppState.IDLE);
    });

    this.audioPlayer.on('playbackError', (error: Error) => {
      this.handleError(error);
    });
  }

  /**
   * Register keyboard shortcuts
   */
  private registerKeyboardShortcuts(): void {
    const config = this.configStore.getConfig();

    // Register speak shortcut
    this.keyboardManager.register(
      'speak',
      config.shortcuts.speak || 'CommandOrControl+Enter',
      () => {
        if (this.state.currentScript) {
          this.speakCurrentBlock();
        } else {
          this.speakCurrentText();
        }
      }
    );

    // Register stop shortcut
    this.keyboardManager.register(
      'stop',
      config.shortcuts.stop || 'CommandOrControl+.',
      () => {
        this.stop();
      }
    );

    // Register next block shortcut
    this.keyboardManager.register(
      'next',
      config.shortcuts.nextBlock || 'CommandOrControl+Down',
      () => {
        this.nextBlock();
      }
    );

    // Register previous block shortcut
    this.keyboardManager.register(
      'previous',
      config.shortcuts.prevBlock || 'CommandOrControl+Up',
      () => {
        this.previousBlock();
      }
    );
  }

  /**
   * Clean up resources
   */
  dispose(): void {
    this.keyboardManager.unregisterAll();
    this.audioPlayer.dispose();
    this.removeAllListeners();
  }
}
