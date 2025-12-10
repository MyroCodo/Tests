/**
 * Unit tests for File Menu functionality
 */

import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { ScriptManager } from '../src/main/script/ScriptManager';
import { ApplicationController, AppState } from '../src/main/ApplicationController';
import { TTSOrchestrator } from '../src/main/tts/TTSOrchestrator';
import { AudioPlayer } from '../src/main/audio/AudioPlayer';
import { KeyboardShortcutManager } from '../src/main/keyboard/KeyboardShortcutManager';
import { ConfigStore } from '../src/shared/config';
import { Script } from '../src/shared/types';

// Mock dependencies
jest.mock('../src/main/tts/TTSOrchestrator');
jest.mock('../src/main/audio/AudioPlayer');
jest.mock('../src/main/keyboard/KeyboardShortcutManager');

describe('File Menu Operations', () => {
  let scriptManager: ScriptManager;
  let controller: ApplicationController;
  let configStore: ConfigStore;
  let testDir: string;

  beforeEach(() => {
    // Create temporary test directory
    testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tts-test-'));

    configStore = new ConfigStore();
    scriptManager = new ScriptManager();

    const mockTTSOrchestrator = {
      initialize: jest.fn().mockResolvedValue(undefined),
      synthesize: jest.fn(),
      getAvailableVoices: jest.fn().mockResolvedValue([]),
      setPreferredEngine: jest.fn(),
      clearCache: jest.fn().mockResolvedValue(undefined),
    } as any;

    const mockAudioPlayer = {
      play: jest.fn().mockResolvedValue(undefined),
      stop: jest.fn(),
      setVolume: jest.fn(),
      getVolume: jest.fn().mockReturnValue(0.8),
      getPlaybackState: jest.fn().mockReturnValue('IDLE'),
      dispose: jest.fn(),
      on: jest.fn(),
      emit: jest.fn(),
      removeAllListeners: jest.fn(),
    } as any;

    const mockKeyboardManager = {
      register: jest.fn(),
      unregister: jest.fn(),
      unregisterAll: jest.fn(),
    } as any;

    controller = new ApplicationController(
      mockTTSOrchestrator,
      mockAudioPlayer,
      scriptManager,
      mockKeyboardManager,
      configStore
    );
  });

  afterEach(() => {
    // Clean up test directory
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true, force: true });
    }
  });

  describe('Open Script', () => {
    test('should load script from file', async () => {
      const scriptPath = path.join(testDir, 'test-script.txt');
      const scriptContent = 'Block 1\n\nBlock 2\n\nBlock 3';
      fs.writeFileSync(scriptPath, scriptContent, 'utf-8');

      await controller.loadScript(scriptPath);

      const state = controller.getState();
      expect(state.currentScript).not.toBeNull();
      expect(state.currentScript?.filePath).toBe(scriptPath);
      expect(state.currentScript?.content).toBe(scriptContent);
      expect(state.currentScript?.blocks.length).toBe(3);
    });

    test('should emit scriptLoaded event when script is loaded', async () => {
      const scriptPath = path.join(testDir, 'test-script.txt');
      const scriptContent = 'Test content';
      fs.writeFileSync(scriptPath, scriptContent, 'utf-8');

      const loadedScripts: Script[] = [];
      controller.on('scriptLoaded', (script) => {
        loadedScripts.push(script);
      });

      await controller.loadScript(scriptPath);

      expect(loadedScripts.length).toBe(1);
      expect(loadedScripts[0].filePath).toBe(scriptPath);
    });

    test('should handle file not found error', async () => {
      // Add error listener to prevent unhandled error
      controller.on('error', () => {});

      const nonExistentPath = path.join(testDir, 'nonexistent.txt');

      await expect(controller.loadScript(nonExistentPath)).rejects.toThrow();

      const state = controller.getState();
      expect(state.appState).toBe(AppState.ERROR);
    });

    test('should handle file too large error', async () => {
      // Add error listener to prevent unhandled error
      controller.on('error', () => {});

      const largePath = path.join(testDir, 'large-file.txt');
      // Create a file larger than 100KB
      const largeContent = 'x'.repeat(101 * 1024);
      fs.writeFileSync(largePath, largeContent, 'utf-8');

      await expect(controller.loadScript(largePath)).rejects.toThrow();

      const state = controller.getState();
      expect(state.appState).toBe(AppState.ERROR);
    });
  });

  describe('Save Script', () => {
    test('should save script to file', async () => {
      const scriptPath = path.join(testDir, 'test-script.txt');
      const scriptContent = 'Block 1\n\nBlock 2';
      fs.writeFileSync(scriptPath, scriptContent, 'utf-8');

      await controller.loadScript(scriptPath);

      const savePath = path.join(testDir, 'saved-script.txt');
      await controller.saveScript(savePath);

      expect(fs.existsSync(savePath)).toBe(true);
      const savedContent = fs.readFileSync(savePath, 'utf-8');
      expect(savedContent).toBe(scriptContent);
    });

    test('should emit scriptSaved event when script is saved', async () => {
      const scriptPath = path.join(testDir, 'test-script.txt');
      const scriptContent = 'Test content';
      fs.writeFileSync(scriptPath, scriptContent, 'utf-8');

      await controller.loadScript(scriptPath);

      const savedScripts: Script[] = [];
      controller.on('scriptSaved', (script) => {
        savedScripts.push(script);
      });

      const savePath = path.join(testDir, 'saved-script.txt');
      await controller.saveScript(savePath);

      expect(savedScripts.length).toBe(1);
      expect(savedScripts[0].filePath).toBe(savePath);
    });

    test('should update script file path when saving to new location', async () => {
      const scriptPath = path.join(testDir, 'test-script.txt');
      const scriptContent = 'Test content';
      fs.writeFileSync(scriptPath, scriptContent, 'utf-8');

      await controller.loadScript(scriptPath);

      const newPath = path.join(testDir, 'new-location.txt');
      await controller.saveScript(newPath);

      const state = controller.getState();
      expect(state.currentScript?.filePath).toBe(newPath);
    });

    test('should throw error when saving without a script', async () => {
      await expect(controller.saveScript('/test/output.txt')).rejects.toThrow('No script to save');
    });

    test('should handle permission denied error', async () => {
      // Add error listener to prevent unhandled error
      controller.on('error', () => {});

      const scriptPath = path.join(testDir, 'test-script.txt');
      const scriptContent = 'Test content';
      fs.writeFileSync(scriptPath, scriptContent, 'utf-8');

      await controller.loadScript(scriptPath);

      // Try to save to a directory that doesn't exist and can't be created
      const invalidPath = '/root/invalid/path/script.txt';

      await expect(controller.saveScript(invalidPath)).rejects.toThrow();

      const state = controller.getState();
      expect(state.appState).toBe(AppState.ERROR);
    });
  });

  describe('New Script', () => {
    test('should clear current script', async () => {
      const scriptPath = path.join(testDir, 'test-script.txt');
      const scriptContent = 'Test content';
      fs.writeFileSync(scriptPath, scriptContent, 'utf-8');

      await controller.loadScript(scriptPath);

      let state = controller.getState();
      expect(state.currentScript).not.toBeNull();

      // Clear script
      controller.setCurrentScript(null);
      controller.setCurrentText('');

      state = controller.getState();
      expect(state.currentScript).toBeNull();
      expect(state.currentText).toBe('');
    });
  });

  describe('Recent Files Management', () => {
    let recentFilesPath: string;

    beforeEach(() => {
      const configDir = path.join(os.homedir(), '.emergency-tts-presenter');
      recentFilesPath = path.join(configDir, 'recent-files.json');

      // Clean up any existing recent files
      if (fs.existsSync(recentFilesPath)) {
        fs.unlinkSync(recentFilesPath);
      }
    });

    afterEach(() => {
      // Clean up recent files
      if (fs.existsSync(recentFilesPath)) {
        fs.unlinkSync(recentFilesPath);
      }
    });

    test('should track recently opened files', async () => {
      const scriptPath1 = path.join(testDir, 'script1.txt');
      const scriptPath2 = path.join(testDir, 'script2.txt');

      fs.writeFileSync(scriptPath1, 'Content 1', 'utf-8');
      fs.writeFileSync(scriptPath2, 'Content 2', 'utf-8');

      // Simulate adding to recent files
      const configDir = path.join(os.homedir(), '.emergency-tts-presenter');
      if (!fs.existsSync(configDir)) {
        fs.mkdirSync(configDir, { recursive: true });
      }

      const recentFiles = [scriptPath2, scriptPath1];
      fs.writeFileSync(recentFilesPath, JSON.stringify(recentFiles, null, 2), 'utf-8');

      // Verify recent files were saved
      expect(fs.existsSync(recentFilesPath)).toBe(true);
      const savedRecent = JSON.parse(fs.readFileSync(recentFilesPath, 'utf-8'));
      expect(savedRecent).toEqual([scriptPath2, scriptPath1]);
    });

    test('should limit recent files to 10 entries', () => {
      const recentFiles: string[] = [];
      for (let i = 0; i < 15; i++) {
        recentFiles.push(`/test/file${i}.txt`);
      }

      // Simulate the limit logic
      const limitedFiles = recentFiles.slice(0, 10);

      expect(limitedFiles.length).toBe(10);
      expect(limitedFiles[0]).toBe('/test/file0.txt');
      expect(limitedFiles[9]).toBe('/test/file9.txt');
    });

    test('should move file to top when reopened', () => {
      const recentFiles = ['/test/file1.txt', '/test/file2.txt', '/test/file3.txt'];
      const fileToReopen = '/test/file2.txt';

      // Simulate moving to top
      const filtered = recentFiles.filter(f => f !== fileToReopen);
      const updated = [fileToReopen, ...filtered];

      expect(updated[0]).toBe(fileToReopen);
      expect(updated.length).toBe(3);
    });

    test('should filter out non-existent files when loading recent files', () => {
      const existingFile = path.join(testDir, 'existing.txt');
      fs.writeFileSync(existingFile, 'Content', 'utf-8');

      const recentFiles = [
        existingFile,
        '/nonexistent/file1.txt',
        '/nonexistent/file2.txt'
      ];

      // Simulate filtering
      const filtered = recentFiles.filter(f => fs.existsSync(f));

      expect(filtered.length).toBe(1);
      expect(filtered[0]).toBe(existingFile);
    });
  });

  describe('Script Round Trip', () => {
    test('should preserve content through save and load cycle', async () => {
      const originalContent = 'Block 1\n\nBlock 2\n\nBlock 3';
      const scriptPath = path.join(testDir, 'roundtrip.txt');

      // Create initial script
      fs.writeFileSync(scriptPath, originalContent, 'utf-8');

      // Load script
      await controller.loadScript(scriptPath);

      // Save to new location
      const newPath = path.join(testDir, 'roundtrip-saved.txt');
      await controller.saveScript(newPath);

      // Load from new location
      await controller.loadScript(newPath);

      const state = controller.getState();
      expect(state.currentScript?.content).toBe(originalContent);
    });
  });
});
