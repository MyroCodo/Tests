/**
 * Configuration management with JSON file persistence
 */

import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { AppConfig, VoiceProfile } from './types';
import { validateVoiceProfile, clampVolume } from './validation';

/**
 * Default configuration directory
 */
const CONFIG_DIR = path.join(os.homedir(), '.emergency-tts-presenter');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

/**
 * Default voice profile
 */
const DEFAULT_VOICE_PROFILE: VoiceProfile = {
  id: 'default',
  name: 'Default Voice',
  engine: 'local',
  voiceId: 'default',
  language: 'en-US',
  rate: 1.0,
  pitch: 1.0,
};

/**
 * Default application configuration
 */
const DEFAULT_CONFIG: AppConfig = {
  tts: {
    preferredEngine: 'local',
    awsRegion: 'us-east-1',
    defaultVoiceProfile: DEFAULT_VOICE_PROFILE,
    cacheEnabled: true,
    maxCacheSize: 100, // MB
  },
  audio: {
    defaultVolume: 0.8, // 80% volume
  },
  ui: {
    fontSize: 16,
    theme: 'light',
    presentationMode: false,
  },
  shortcuts: {
    speak: 'Ctrl+Enter',
    stop: 'Ctrl+.',
    nextBlock: 'Ctrl+Down',
    prevBlock: 'Ctrl+Up',
    presentationMode: 'F11',
  },
};

/**
 * Configuration store with JSON file persistence
 */
export class ConfigStore {
  private config: AppConfig;
  private configPath: string;

  constructor(configPath: string = CONFIG_FILE) {
    this.configPath = configPath;
    this.config = DEFAULT_CONFIG;
  }

  /**
   * Load configuration from file
   * If file doesn't exist or is invalid, returns default configuration
   */
  async load(): Promise<AppConfig> {
    try {
      // Ensure config directory exists
      const configDir = path.dirname(this.configPath);
      if (!fs.existsSync(configDir)) {
        fs.mkdirSync(configDir, { recursive: true });
      }

      // Check if config file exists
      if (!fs.existsSync(this.configPath)) {
        // No config file, use defaults
        this.config = DEFAULT_CONFIG;
        return this.config;
      }

      // Read and parse config file
      const fileContent = await fs.promises.readFile(this.configPath, 'utf-8');
      const loadedConfig = JSON.parse(fileContent);

      // Merge with defaults to handle missing fields
      this.config = this.mergeWithDefaults(loadedConfig);

      // Validate and sanitize
      this.config = this.validateAndSanitize(this.config);

      return this.config;
    } catch (error) {
      // On any error, return default config
      console.error('Error loading config:', error);
      this.config = DEFAULT_CONFIG;
      return this.config;
    }
  }

  /**
   * Save configuration to file with atomic write
   */
  async save(config?: AppConfig): Promise<void> {
    if (config) {
      this.config = config;
    }

    // Validate and sanitize before saving
    this.config = this.validateAndSanitize(this.config);

    // Ensure config directory exists
    const configDir = path.dirname(this.configPath);
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true });
    }

    // Atomic write: write to temp file, then rename
    const tempPath = `${this.configPath}.tmp`;
    const configJson = JSON.stringify(this.config, null, 2);

    await fs.promises.writeFile(tempPath, configJson, 'utf-8');
    await fs.promises.rename(tempPath, this.configPath);
  }

  /**
   * Get current configuration
   */
  getConfig(): AppConfig {
    return this.config;
  }

  /**
   * Update configuration
   */
  setConfig(config: AppConfig): void {
    this.config = this.validateAndSanitize(config);
  }

  /**
   * Get default configuration
   */
  static getDefaultConfig(): AppConfig {
    return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  }

  /**
   * Merge loaded config with defaults to handle missing fields
   */
  private mergeWithDefaults(loadedConfig: Partial<AppConfig>): AppConfig {
    return {
      tts: {
        ...DEFAULT_CONFIG.tts,
        ...(loadedConfig.tts || {}),
        defaultVoiceProfile: {
          ...DEFAULT_CONFIG.tts.defaultVoiceProfile,
          ...(loadedConfig.tts?.defaultVoiceProfile || {}),
        },
      },
      audio: {
        ...DEFAULT_CONFIG.audio,
        ...(loadedConfig.audio || {}),
      },
      ui: {
        ...DEFAULT_CONFIG.ui,
        ...(loadedConfig.ui || {}),
      },
      shortcuts: {
        ...DEFAULT_CONFIG.shortcuts,
        ...(loadedConfig.shortcuts || {}),
      },
    };
  }

  /**
   * Validate and sanitize configuration values
   */
  private validateAndSanitize(config: AppConfig): AppConfig {
    const sanitized = { ...config };

    // Validate voice profile
    const voiceValidation = validateVoiceProfile(config.tts.defaultVoiceProfile);
    if (!voiceValidation.valid) {
      console.warn('Invalid voice profile, using default:', voiceValidation.errors);
      sanitized.tts.defaultVoiceProfile = DEFAULT_VOICE_PROFILE;
    }

    // Clamp volume to valid range
    sanitized.audio.defaultVolume = clampVolume(config.audio.defaultVolume);

    // Validate engine
    if (config.tts.preferredEngine !== 'aws' && config.tts.preferredEngine !== 'local') {
      sanitized.tts.preferredEngine = 'local';
    }

    // Validate theme
    if (config.ui.theme !== 'light' && config.ui.theme !== 'dark') {
      sanitized.ui.theme = 'light';
    }

    // Ensure fontSize is at least 16
    if (config.ui.fontSize < 16) {
      sanitized.ui.fontSize = 16;
    }

    // Ensure maxCacheSize is positive
    if (config.tts.maxCacheSize <= 0) {
      sanitized.tts.maxCacheSize = 100;
    }

    return sanitized;
  }
}

/**
 * Singleton instance for global access
 */
let globalConfigStore: ConfigStore | null = null;

/**
 * Get or create global config store instance
 */
export function getConfigStore(configPath?: string): ConfigStore {
  if (!globalConfigStore) {
    globalConfigStore = new ConfigStore(configPath);
  }
  return globalConfigStore;
}

/**
 * Reset global config store (useful for testing)
 */
export function resetConfigStore(): void {
  globalConfigStore = null;
}
