/**
 * Unit tests for configuration validation
 */

import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { ConfigStore } from '../src/shared/config';
import { AppConfig } from '../src/shared/types';

/**
 * Create a temporary config file path for testing
 */
function createTempConfigPath(): string {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tts-config-test-'));
  return path.join(tempDir, 'config.json');
}

/**
 * Clean up temporary config directory
 */
function cleanupTempConfig(configPath: string): void {
  try {
    const dir = path.dirname(configPath);
    if (fs.existsSync(configPath)) {
      fs.unlinkSync(configPath);
    }
    if (fs.existsSync(dir)) {
      fs.rmdirSync(dir);
    }
  } catch (error) {
    // Ignore cleanup errors
  }
}

describe('ConfigStore', () => {
  describe('Default value handling', () => {
    test('should return default config when no file exists', async () => {
      const configPath = createTempConfigPath();
      
      try {
        const store = new ConfigStore(configPath);
        const config = await store.load();

        // Check default values
        expect(config.tts.preferredEngine).toBe('local');
        expect(config.audio.defaultVolume).toBe(0.8); // 80%
        expect(config.tts.defaultVoiceProfile.engine).toBe('local');
        expect(config.tts.cacheEnabled).toBe(true);
        expect(config.tts.maxCacheSize).toBe(100);
        expect(config.ui.fontSize).toBe(16);
        expect(config.ui.theme).toBe('light');
      } finally {
        cleanupTempConfig(configPath);
      }
    });

    test('should use default values for missing fields', async () => {
      const configPath = createTempConfigPath();
      
      try {
        // Write partial config
        const partialConfig = {
          tts: {
            preferredEngine: 'aws',
          },
        };
        
        fs.mkdirSync(path.dirname(configPath), { recursive: true });
        fs.writeFileSync(configPath, JSON.stringify(partialConfig));

        const store = new ConfigStore(configPath);
        const config = await store.load();

        // Should have the specified value
        expect(config.tts.preferredEngine).toBe('aws');
        
        // Should have default values for missing fields
        expect(config.audio.defaultVolume).toBe(0.8);
        expect(config.ui.fontSize).toBe(16);
        expect(config.shortcuts.speak).toBe('Ctrl+Enter');
      } finally {
        cleanupTempConfig(configPath);
      }
    });

    test('should get default config from static method', () => {
      const defaultConfig = ConfigStore.getDefaultConfig();
      
      expect(defaultConfig.tts.preferredEngine).toBe('local');
      expect(defaultConfig.audio.defaultVolume).toBe(0.8);
      expect(defaultConfig.ui.fontSize).toBe(16);
    });
  });

  describe('Invalid configuration rejection', () => {
    test('should reject invalid voice profile and use default', async () => {
      const configPath = createTempConfigPath();
      
      try {
        // Write config with invalid voice profile
        const invalidConfig = {
          tts: {
            preferredEngine: 'local',
            awsRegion: 'us-east-1',
            defaultVoiceProfile: {
              id: '',  // Invalid: empty id
              name: 'Test',
              engine: 'local',
              voiceId: 'test',
              language: 'en-US',
              rate: 3.0,  // Invalid: out of range
              pitch: 0.5, // Invalid: out of range
            },
            cacheEnabled: true,
            maxCacheSize: 100,
          },
          audio: {
            defaultVolume: 0.8,
          },
          ui: {
            fontSize: 16,
            theme: 'light',
            presentationMode: false,
          },
          shortcuts: {},
        };
        
        fs.mkdirSync(path.dirname(configPath), { recursive: true });
        fs.writeFileSync(configPath, JSON.stringify(invalidConfig));

        const store = new ConfigStore(configPath);
        const config = await store.load();

        // Should use default voice profile due to validation failure
        expect(config.tts.defaultVoiceProfile.id).toBe('default');
        expect(config.tts.defaultVoiceProfile.rate).toBe(1.0);
        expect(config.tts.defaultVoiceProfile.pitch).toBe(1.0);
      } finally {
        cleanupTempConfig(configPath);
      }
    });

    test('should clamp volume to valid range', async () => {
      const configPath = createTempConfigPath();
      
      try {
        const store = new ConfigStore(configPath);
        
        // Test volume > 1.0
        const config1: AppConfig = {
          ...ConfigStore.getDefaultConfig(),
          audio: { defaultVolume: 1.5 },
        };
        await store.save(config1);
        const loaded1 = await store.load();
        expect(loaded1.audio.defaultVolume).toBe(1.0);

        // Test volume < 0.0
        const config2: AppConfig = {
          ...ConfigStore.getDefaultConfig(),
          audio: { defaultVolume: -0.5 },
        };
        await store.save(config2);
        const loaded2 = await store.load();
        expect(loaded2.audio.defaultVolume).toBe(0.0);
      } finally {
        cleanupTempConfig(configPath);
      }
    });

    test('should reject invalid engine and use default', async () => {
      const configPath = createTempConfigPath();
      
      try {
        const invalidConfig = {
          tts: {
            preferredEngine: 'invalid-engine', // Invalid
            awsRegion: 'us-east-1',
            defaultVoiceProfile: ConfigStore.getDefaultConfig().tts.defaultVoiceProfile,
            cacheEnabled: true,
            maxCacheSize: 100,
          },
          audio: { defaultVolume: 0.8 },
          ui: { fontSize: 16, theme: 'light', presentationMode: false },
          shortcuts: {},
        };
        
        fs.mkdirSync(path.dirname(configPath), { recursive: true });
        fs.writeFileSync(configPath, JSON.stringify(invalidConfig));

        const store = new ConfigStore(configPath);
        const config = await store.load();

        // Should use default engine
        expect(config.tts.preferredEngine).toBe('local');
      } finally {
        cleanupTempConfig(configPath);
      }
    });

    test('should reject invalid theme and use default', async () => {
      const configPath = createTempConfigPath();
      
      try {
        const invalidConfig = {
          tts: ConfigStore.getDefaultConfig().tts,
          audio: { defaultVolume: 0.8 },
          ui: { fontSize: 16, theme: 'invalid-theme', presentationMode: false },
          shortcuts: {},
        };
        
        fs.mkdirSync(path.dirname(configPath), { recursive: true });
        fs.writeFileSync(configPath, JSON.stringify(invalidConfig));

        const store = new ConfigStore(configPath);
        const config = await store.load();

        // Should use default theme
        expect(config.ui.theme).toBe('light');
      } finally {
        cleanupTempConfig(configPath);
      }
    });

    test('should enforce minimum font size of 16pt', async () => {
      const configPath = createTempConfigPath();
      
      try {
        const store = new ConfigStore(configPath);
        
        const config: AppConfig = {
          ...ConfigStore.getDefaultConfig(),
          ui: { fontSize: 12, theme: 'light', presentationMode: false },
        };
        
        await store.save(config);
        const loaded = await store.load();
        
        expect(loaded.ui.fontSize).toBe(16);
      } finally {
        cleanupTempConfig(configPath);
      }
    });

    test('should enforce positive maxCacheSize', async () => {
      const configPath = createTempConfigPath();
      
      try {
        const store = new ConfigStore(configPath);
        
        const config: AppConfig = {
          ...ConfigStore.getDefaultConfig(),
          tts: {
            ...ConfigStore.getDefaultConfig().tts,
            maxCacheSize: -10,
          },
        };
        
        await store.save(config);
        const loaded = await store.load();
        
        expect(loaded.tts.maxCacheSize).toBe(100);
      } finally {
        cleanupTempConfig(configPath);
      }
    });

    test('should handle corrupt JSON file gracefully', async () => {
      const configPath = createTempConfigPath();
      
      try {
        // Write invalid JSON
        fs.mkdirSync(path.dirname(configPath), { recursive: true });
        fs.writeFileSync(configPath, '{ invalid json }');

        const store = new ConfigStore(configPath);
        const config = await store.load();

        // Should return default config
        expect(config.tts.preferredEngine).toBe('local');
        expect(config.audio.defaultVolume).toBe(0.8);
      } finally {
        cleanupTempConfig(configPath);
      }
    });
  });

  describe('Configuration migration from older versions', () => {
    test('should handle v1 config format (missing new fields)', async () => {
      const configPath = createTempConfigPath();
      
      try {
        // Simulate old config format missing some fields
        const oldConfig = {
          tts: {
            preferredEngine: 'aws',
            awsRegion: 'us-west-2',
            defaultVoiceProfile: {
              id: 'old-voice',
              name: 'Old Voice',
              engine: 'aws',
              voiceId: 'Joanna',
              language: 'en-US',
              rate: 1.2,
              pitch: 1.0,
            },
            cacheEnabled: true,
            // Missing maxCacheSize
          },
          audio: {
            defaultVolume: 0.7,
            // Missing outputDeviceId
          },
          ui: {
            fontSize: 18,
            theme: 'dark',
            // Missing presentationMode
          },
          // Missing shortcuts
        };
        
        fs.mkdirSync(path.dirname(configPath), { recursive: true });
        fs.writeFileSync(configPath, JSON.stringify(oldConfig));

        const store = new ConfigStore(configPath);
        const config = await store.load();

        // Should preserve old values
        expect(config.tts.preferredEngine).toBe('aws');
        expect(config.tts.awsRegion).toBe('us-west-2');
        expect(config.tts.defaultVoiceProfile.id).toBe('old-voice');
        expect(config.audio.defaultVolume).toBe(0.7);
        expect(config.ui.fontSize).toBe(18);
        expect(config.ui.theme).toBe('dark');

        // Should add default values for missing fields
        expect(config.tts.maxCacheSize).toBe(100);
        expect(config.ui.presentationMode).toBe(false);
        expect(config.shortcuts.speak).toBe('Ctrl+Enter');
      } finally {
        cleanupTempConfig(configPath);
      }
    });

    test('should handle empty config file', async () => {
      const configPath = createTempConfigPath();
      
      try {
        fs.mkdirSync(path.dirname(configPath), { recursive: true });
        fs.writeFileSync(configPath, '{}');

        const store = new ConfigStore(configPath);
        const config = await store.load();

        // Should return full default config
        expect(config.tts.preferredEngine).toBe('local');
        expect(config.audio.defaultVolume).toBe(0.8);
        expect(config.ui.fontSize).toBe(16);
        expect(config.shortcuts.speak).toBe('Ctrl+Enter');
      } finally {
        cleanupTempConfig(configPath);
      }
    });
  });

  describe('Atomic write operations', () => {
    test('should save config atomically', async () => {
      const configPath = createTempConfigPath();
      
      try {
        const store = new ConfigStore(configPath);
        const config = ConfigStore.getDefaultConfig();
        config.audio.defaultVolume = 0.9;

        await store.save(config);

        // Verify file exists
        expect(fs.existsSync(configPath)).toBe(true);

        // Verify temp file doesn't exist
        expect(fs.existsSync(`${configPath}.tmp`)).toBe(false);

        // Verify content
        const fileContent = fs.readFileSync(configPath, 'utf-8');
        const savedConfig = JSON.parse(fileContent);
        expect(savedConfig.audio.defaultVolume).toBe(0.9);
      } finally {
        cleanupTempConfig(configPath);
      }
    });

    test('should create config directory if it does not exist', async () => {
      const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tts-config-test-'));
      const configPath = path.join(tempDir, 'subdir', 'config.json');
      
      try {
        const store = new ConfigStore(configPath);
        await store.save();

        expect(fs.existsSync(configPath)).toBe(true);
      } finally {
        cleanupTempConfig(configPath);
        try {
          fs.rmdirSync(tempDir);
        } catch (e) {
          // Ignore
        }
      }
    });
  });

  describe('Config getters and setters', () => {
    test('should get and set config', () => {
      const store = new ConfigStore();
      const newConfig = ConfigStore.getDefaultConfig();
      newConfig.audio.defaultVolume = 0.5;

      store.setConfig(newConfig);
      const retrieved = store.getConfig();

      expect(retrieved.audio.defaultVolume).toBe(0.5);
    });

    test('should validate config when setting', () => {
      const store = new ConfigStore();
      const invalidConfig = ConfigStore.getDefaultConfig();
      invalidConfig.audio.defaultVolume = 2.0; // Invalid

      store.setConfig(invalidConfig);
      const retrieved = store.getConfig();

      // Should be clamped to 1.0
      expect(retrieved.audio.defaultVolume).toBe(1.0);
    });
  });
});
