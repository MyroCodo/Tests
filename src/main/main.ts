import { app, BrowserWindow, ipcMain, dialog, globalShortcut, Menu, MenuItemConstructorOptions } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import * as os from 'os';
import { ApplicationController } from './ApplicationController';
import { TTSOrchestrator } from './tts/TTSOrchestrator';
import { AudioPlayer } from './audio/AudioPlayer';
import { ScriptManager } from './script/ScriptManager';
import { KeyboardShortcutManager } from './keyboard/KeyboardShortcutManager';
import { ConfigStore } from '../shared/config';
import { VoiceProfile } from '../shared/types';
import { WizardManager } from './WizardManager';
import { HelpManager } from './HelpManager';

// Enable debug logging
const DEBUG = true;
function debugLog(...args: any[]) {
  if (DEBUG) {
    console.log('[DEBUG]', new Date().toISOString(), ...args);
  }
}

let mainWindow: BrowserWindow | null = null;
let appController: ApplicationController | null = null;
let wizardManager: WizardManager | null = null;
let helpManager: HelpManager | null = null;
let recentFiles: string[] = [];
let isWizardActive = false;

async function createWindow(): Promise<void> {
  debugLog('Creating main window...');
  
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    show: false // Don't show until wizard is complete or skipped
  });

  debugLog('Main window created, loading HTML...');
  
  // Load the index.html file
  await mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  
  debugLog('HTML loaded successfully');

  mainWindow.on('closed', () => {
    debugLog('Main window closed');
    mainWindow = null;
    if (appController) {
      appController.dispose();
      appController = null;
    }
  });

  // Check if this is first launch
  debugLog('Checking if first launch...');
  const isFirstLaunch = await checkFirstLaunch();
  debugLog('First launch:', isFirstLaunch);
  
  if (isFirstLaunch) {
    // Show wizard
    debugLog('Showing wizard...');
    await showWizard();
  } else {
    // Initialize application and show window
    debugLog('Initializing application...');
    await initializeApplication();
    debugLog('Application initialized, showing window');
    mainWindow.show();
  }
}

/**
 * Check if this is the first launch
 */
async function checkFirstLaunch(): Promise<boolean> {
  const configDir = path.join(os.homedir(), '.emergency-tts-presenter');
  const wizardCompleteFile = path.join(configDir, '.wizard-complete');
  
  debugLog('Config dir:', configDir);
  debugLog('Wizard complete file:', wizardCompleteFile);
  debugLog('Wizard complete file exists:', fs.existsSync(wizardCompleteFile));
  
  // Check if wizard has been completed before
  const isFirst = !fs.existsSync(wizardCompleteFile);
  debugLog('Is first launch:', isFirst);
  return isFirst;
}

/**
 * Load recent files from storage
 */
async function loadRecentFiles(): Promise<void> {
  const configDir = path.join(os.homedir(), '.emergency-tts-presenter');
  const recentFilesPath = path.join(configDir, 'recent-files.json');
  
  try {
    if (fs.existsSync(recentFilesPath)) {
      const data = await fs.promises.readFile(recentFilesPath, 'utf-8');
      recentFiles = JSON.parse(data);
      
      // Filter out files that no longer exist
      const existingFiles: string[] = [];
      for (const file of recentFiles) {
        if (fs.existsSync(file)) {
          existingFiles.push(file);
        }
      }
      recentFiles = existingFiles;
    }
  } catch (error) {
    console.error('Failed to load recent files:', error);
    recentFiles = [];
  }
}

/**
 * Save recent files to storage
 */
async function saveRecentFiles(): Promise<void> {
  const configDir = path.join(os.homedir(), '.emergency-tts-presenter');
  const recentFilesPath = path.join(configDir, 'recent-files.json');
  
  try {
    // Ensure directory exists
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true });
    }
    
    await fs.promises.writeFile(recentFilesPath, JSON.stringify(recentFiles, null, 2), 'utf-8');
  } catch (error) {
    console.error('Failed to save recent files:', error);
  }
}

/**
 * Add a file to recent files list
 */
async function addRecentFile(filePath: string): Promise<void> {
  // Remove if already in list
  recentFiles = recentFiles.filter(f => f !== filePath);
  
  // Add to beginning
  recentFiles.unshift(filePath);
  
  // Keep only last 10 files
  recentFiles = recentFiles.slice(0, 10);
  
  // Save to disk
  await saveRecentFiles();
  
  // Update menu
  createApplicationMenu();
}

/**
 * Create the application menu
 */
function createApplicationMenu(): void {
  const isMac = process.platform === 'darwin';
  
  // Build recent files submenu
  const recentFilesMenu: MenuItemConstructorOptions[] = recentFiles.length > 0
    ? recentFiles.map(filePath => ({
        label: path.basename(filePath),
        click: async () => {
          await handleOpenScript(filePath);
        }
      }))
    : [{ label: 'No Recent Files', enabled: false }];
  
  const template: MenuItemConstructorOptions[] = [
    // App menu (macOS only)
    ...(isMac ? [{
      label: app.name,
      submenu: [
        { role: 'about' as const },
        { type: 'separator' as const },
        { role: 'services' as const },
        { type: 'separator' as const },
        { role: 'hide' as const },
        { role: 'hideOthers' as const },
        { role: 'unhide' as const },
        { type: 'separator' as const },
        { role: 'quit' as const }
      ]
    }] : []),
    
    // File menu
    {
      label: 'File',
      submenu: [
        {
          label: 'New Script',
          accelerator: 'CmdOrCtrl+N',
          click: handleNewScript
        },
        { type: 'separator' },
        {
          label: 'Open Script...',
          accelerator: 'CmdOrCtrl+O',
          click: handleOpenScriptDialog
        },
        {
          label: 'Recent Files',
          submenu: recentFilesMenu
        },
        { type: 'separator' },
        {
          label: 'Save Script',
          accelerator: 'CmdOrCtrl+S',
          click: handleSaveScript
        },
        {
          label: 'Save Script As...',
          accelerator: 'CmdOrCtrl+Shift+S',
          click: handleSaveScriptAs
        },
        { type: 'separator' },
        ...(isMac ? [] : [
          { role: 'quit' as const }
        ])
      ]
    },
    
    // Edit menu
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' as const },
        { role: 'redo' as const },
        { type: 'separator' as const },
        { role: 'cut' as const },
        { role: 'copy' as const },
        { role: 'paste' as const },
        ...(isMac ? [
          { role: 'pasteAndMatchStyle' as const },
          { role: 'delete' as const },
          { role: 'selectAll' as const }
        ] : [
          { role: 'delete' as const },
          { type: 'separator' as const },
          { role: 'selectAll' as const }
        ])
      ]
    },
    
    // View menu
    {
      label: 'View',
      submenu: [
        { role: 'reload' as const },
        { role: 'forceReload' as const },
        { role: 'toggleDevTools' as const },
        { type: 'separator' as const },
        { role: 'resetZoom' as const },
        { role: 'zoomIn' as const },
        { role: 'zoomOut' as const },
        { type: 'separator' as const },
        { role: 'togglefullscreen' as const }
      ]
    },
    
    // Window menu
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' as const },
        { role: 'zoom' as const },
        ...(isMac ? [
          { type: 'separator' as const },
          { role: 'front' as const },
          { type: 'separator' as const },
          { role: 'window' as const }
        ] : [
          { role: 'close' as const }
        ])
      ]
    },
    
    // Help menu
    {
      role: 'help',
      submenu: [
        {
          label: 'Documentation',
          accelerator: 'F1',
          click: () => {
            if (!helpManager) {
              helpManager = new HelpManager();
            }
            helpManager.showDocumentation();
          }
        },
        {
          label: 'Keyboard Shortcuts',
          accelerator: isMac ? 'Cmd+/' : 'Ctrl+/',
          click: () => {
            if (!helpManager) {
              helpManager = new HelpManager();
            }
            helpManager.showKeyboardShortcuts(mainWindow);
          }
        },
        { type: 'separator' },
        {
          label: 'Run Setup Wizard',
          click: async () => {
            await showWizard();
          }
        },
        { type: 'separator' },
        {
          label: 'About Emergency TTS Presenter',
          click: () => {
            if (!helpManager) {
              helpManager = new HelpManager();
            }
            helpManager.showAbout(mainWindow);
          }
        },
        { type: 'separator' },
        {
          label: 'Learn More',
          click: async () => {
            const { shell } = require('electron');
            await shell.openExternal('https://github.com/emergency-tts-presenter');
          }
        }
      ]
    }
  ];
  
  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

/**
 * Handle New Script menu action
 */
function handleNewScript(): void {
  if (!appController) {
    return;
  }
  
  // Clear current script
  appController.setCurrentScript(null);
  appController.setCurrentText('');
  
  // Update window title
  if (mainWindow) {
    mainWindow.setTitle('Emergency TTS Presenter');
  }
}

/**
 * Handle Open Script dialog
 */
async function handleOpenScriptDialog(): Promise<void> {
  if (!mainWindow) {
    return;
  }
  
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Text Files', extensions: ['txt', 'md'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  });
  
  if (!result.canceled && result.filePaths.length > 0) {
    await handleOpenScript(result.filePaths[0]);
  }
}

/**
 * Handle opening a specific script file
 */
async function handleOpenScript(filePath: string): Promise<void> {
  if (!appController) {
    return;
  }
  
  try {
    await appController.loadScript(filePath);
    
    // Add to recent files
    await addRecentFile(filePath);
    
    // Update window title
    if (mainWindow) {
      mainWindow.setTitle(`${path.basename(filePath)} - Emergency TTS Presenter`);
    }
  } catch (error: any) {
    // Show error dialog
    if (mainWindow) {
      dialog.showErrorBox(
        'Failed to Open Script',
        `Could not open script file:\n${error.message}`
      );
    }
  }
}

/**
 * Handle Save Script menu action
 */
async function handleSaveScript(): Promise<void> {
  if (!appController) {
    return;
  }
  
  const state = appController.getState();
  
  if (!state.currentScript) {
    // No script loaded, show save as dialog
    await handleSaveScriptAs();
    return;
  }
  
  try {
    await appController.saveScript(state.currentScript.filePath);
    
    // Add to recent files
    await addRecentFile(state.currentScript.filePath);
  } catch (error: any) {
    // Show error dialog
    if (mainWindow) {
      dialog.showErrorBox(
        'Failed to Save Script',
        `Could not save script file:\n${error.message}`
      );
    }
  }
}

/**
 * Handle Save Script As menu action
 */
async function handleSaveScriptAs(): Promise<void> {
  if (!mainWindow || !appController) {
    return;
  }
  
  const state = appController.getState();
  
  if (!state.currentScript) {
    return;
  }
  
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: state.currentScript.filePath || 'script.txt',
    filters: [
      { name: 'Text Files', extensions: ['txt', 'md'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  });
  
  if (!result.canceled && result.filePath) {
    try {
      await appController.saveScript(result.filePath);
      
      // Add to recent files
      await addRecentFile(result.filePath);
      
      // Update window title
      mainWindow.setTitle(`${path.basename(result.filePath)} - Emergency TTS Presenter`);
    } catch (error: any) {
      // Show error dialog
      dialog.showErrorBox(
        'Failed to Save Script',
        `Could not save script file:\n${error.message}`
      );
    }
  }
}

/**
 * Mark wizard as complete
 */
async function markWizardComplete(): Promise<void> {
  const configDir = path.join(os.homedir(), '.emergency-tts-presenter');
  const wizardCompleteFile = path.join(configDir, '.wizard-complete');
  
  // Ensure directory exists
  if (!fs.existsSync(configDir)) {
    fs.mkdirSync(configDir, { recursive: true });
  }
  
  // Create marker file
  fs.writeFileSync(wizardCompleteFile, new Date().toISOString());
}

/**
 * Show the quick-start wizard
 */
async function showWizard(): Promise<void> {
  debugLog('showWizard() called');
  isWizardActive = true;
  
  const configStore = new ConfigStore();
  await configStore.load();
  debugLog('ConfigStore loaded for wizard');
  
  wizardManager = new WizardManager(configStore, async () => {
    debugLog('Wizard complete callback triggered');
    isWizardActive = false;
    
    // Wizard complete callback
    await markWizardComplete();
    debugLog('Wizard marked as complete');
    await initializeApplication();
    debugLog('Application initialized after wizard');
    if (mainWindow) {
      debugLog('Showing main window');
      mainWindow.show();
    }
    wizardManager = null;
  });
  
  debugLog('Showing wizard window...');
  await wizardManager.show();
  debugLog('Wizard window shown');
}

async function initializeApplication(): Promise<void> {
  try {
    debugLog('Loading recent files...');
    // Load recent files
    await loadRecentFiles();
    debugLog('Recent files loaded');
    
    debugLog('Creating application menu...');
    // Create application menu
    createApplicationMenu();
    debugLog('Application menu created');
    
    // Initialize components
    debugLog('Creating ConfigStore...');
    const configStore = new ConfigStore();
    debugLog('Loading config...');
    await configStore.load();
    const config = configStore.getConfig();
    debugLog('Config loaded:', JSON.stringify(config, null, 2));
    
    debugLog('Creating TTSOrchestrator...');
    const ttsOrchestrator = new TTSOrchestrator(config.tts);
    debugLog('TTSOrchestrator created');
    
    debugLog('Creating AudioPlayer...');
    const audioPlayer = new AudioPlayer();
    debugLog('AudioPlayer created');
    
    debugLog('Creating ScriptManager...');
    const scriptManager = new ScriptManager();
    debugLog('ScriptManager created');
    
    debugLog('Creating KeyboardShortcutManager...');
    const keyboardManager = new KeyboardShortcutManager();
    debugLog('KeyboardShortcutManager created');

    debugLog('Creating ApplicationController...');
    // Create application controller
    appController = new ApplicationController(
      ttsOrchestrator,
      audioPlayer,
      scriptManager,
      keyboardManager,
      configStore
    );
    debugLog('ApplicationController created');

    debugLog('Initializing controller...');
    // Initialize controller
    await appController.initialize();
    debugLog('Controller initialized');

    debugLog('Setting up IPC handlers...');
    // Set up IPC handlers
    setupIPCHandlers();
    debugLog('IPC handlers set up');

    debugLog('Setting up event listeners...');
    // Listen for state changes and forward to renderer
    appController.on('stateChange', (state) => {
      debugLog('State changed:', state.playbackState);
      if (mainWindow) {
        mainWindow.webContents.send('app:stateChange', state);
      }
    });
    
    // Listen for script loaded events to update window title
    appController.on('scriptLoaded', (script) => {
      if (mainWindow) {
        mainWindow.setTitle(`${path.basename(script.filePath)} - Emergency TTS Presenter`);
      }
    });
    
    // Listen for script saved events
    appController.on('scriptSaved', (script) => {
      if (mainWindow) {
        mainWindow.setTitle(`${path.basename(script.filePath)} - Emergency TTS Presenter`);
      }
    });
    
    // Listen for error events and forward to renderer
    appController.on('error', (error: any) => {
      if (mainWindow) {
        mainWindow.webContents.send('app:error', {
          message: error.message || 'An error occurred',
          stack: error.stack,
          name: error.name
        });
      }
    });

    debugLog('Registering global shortcuts...');
    // Register F11 for presentation mode
    globalShortcut.register('F11', () => {
      debugLog('F11 pressed - toggling presentation mode');
      if (mainWindow) {
        mainWindow.webContents.send('ui:togglePresentationMode');
      }
    });

    // Register F1 for help
    globalShortcut.register('F1', () => {
      debugLog('F1 pressed - showing help');
      if (!helpManager) {
        helpManager = new HelpManager();
      }
      helpManager.showDocumentation();
    });
    debugLog('Global shortcuts registered');

    debugLog('Application initialization complete!');
  } catch (error) {
    console.error('Failed to initialize application:', error);
    debugLog('INITIALIZATION ERROR:', error);
    dialog.showErrorBox('Initialization Error', `Failed to start application: ${error}`);
  }
}

/**
 * Set up IPC handlers for communication between main and renderer processes
 * All handlers include proper error handling and validation
 */
function setupIPCHandlers(): void {
  if (!appController) {
    console.error('Cannot setup IPC handlers: appController is not initialized');
    return;
  }

  // ============================================================================
  // Application State Handlers
  // ============================================================================
  
  ipcMain.handle('app:getState', async () => {
    try {
      return appController?.getState();
    } catch (error) {
      console.error('Failed to get application state:', error);
      throw error;
    }
  });

  // ============================================================================
  // TTS Synthesis Handlers
  // ============================================================================
  
  ipcMain.handle('tts:speakText', async (_event, text: string) => {
    try {
      debugLog('IPC: tts:speakText called with text length:', text?.length);
      
      if (!text || typeof text !== 'string') {
        throw new Error('Invalid text input');
      }
      
      if (text.length > 500) {
        throw new Error('Text exceeds maximum length of 500 characters');
      }
      
      if (appController) {
        debugLog('Setting current text...');
        appController.setCurrentText(text);
        debugLog('Speaking current text...');
        await appController.speakCurrentText();
        debugLog('Speak completed');
      }
    } catch (error) {
      console.error('Failed to speak text:', error);
      debugLog('ERROR in tts:speakText:', error);
      if (mainWindow) {
        mainWindow.webContents.send('app:error', {
          message: error instanceof Error ? error.message : 'Failed to speak text',
          stack: error instanceof Error ? error.stack : undefined
        });
      }
      throw error;
    }
  });

  ipcMain.handle('tts:speakBlock', async () => {
    try {
      await appController?.speakCurrentBlock();
    } catch (error) {
      console.error('Failed to speak block:', error);
      if (mainWindow) {
        mainWindow.webContents.send('app:error', {
          message: error instanceof Error ? error.message : 'Failed to speak block',
          stack: error instanceof Error ? error.stack : undefined
        });
      }
      throw error;
    }
  });

  ipcMain.on('tts:stop', () => {
    try {
      appController?.stop();
    } catch (error) {
      console.error('Failed to stop playback:', error);
    }
  });

  // ============================================================================
  // Script Management Handlers
  // ============================================================================
  
  ipcMain.handle('script:load', async () => {
    try {
      await handleOpenScriptDialog();
    } catch (error) {
      console.error('Failed to load script:', error);
      throw error;
    }
  });

  ipcMain.handle('script:save', async () => {
    try {
      await handleSaveScript();
    } catch (error) {
      console.error('Failed to save script:', error);
      throw error;
    }
  });
  
  ipcMain.handle('script:saveAs', async () => {
    try {
      await handleSaveScriptAs();
    } catch (error) {
      console.error('Failed to save script as:', error);
      throw error;
    }
  });
  
  ipcMain.handle('script:new', async () => {
    try {
      handleNewScript();
    } catch (error) {
      console.error('Failed to create new script:', error);
      throw error;
    }
  });

  ipcMain.handle('script:setContent', async (_event, content: string) => {
    try {
      if (!appController) {
        throw new Error('Application controller not initialized');
      }
      
      const state = appController.getState();
      if (state.currentScript) {
        state.currentScript.content = content;
        appController.setCurrentScript(state.currentScript);
      }
    } catch (error) {
      console.error('Failed to set script content:', error);
      throw error;
    }
  });

  ipcMain.on('script:nextBlock', () => {
    try {
      appController?.nextBlock();
    } catch (error) {
      console.error('Failed to navigate to next block:', error);
    }
  });

  ipcMain.on('script:previousBlock', () => {
    try {
      appController?.previousBlock();
    } catch (error) {
      console.error('Failed to navigate to previous block:', error);
    }
  });

  ipcMain.on('script:selectBlock', (_event, index: number) => {
    try {
      if (!appController) {
        return;
      }
      
      const state = appController.getState();
      if (state.currentScript && index >= 0 && index < state.currentScript.blocks.length) {
        state.currentScript.currentBlockIndex = index;
        appController.setCurrentScript(state.currentScript);
      }
    } catch (error) {
      console.error('Failed to select block:', error);
    }
  });

  // ============================================================================
  // Voice Management Handlers
  // ============================================================================
  
  ipcMain.handle('voice:getAvailable', async () => {
    try {
      if (!appController) {
        throw new Error('Application controller not initialized');
      }
      
      // Get voices from TTS orchestrator
      const ttsOrchestrator = (appController as any).ttsOrchestrator;
      if (ttsOrchestrator && typeof ttsOrchestrator.getAvailableVoices === 'function') {
        return await ttsOrchestrator.getAvailableVoices();
      }
      
      // Fallback to mock data if orchestrator not available
      return [
        {
          id: 'Joanna',
          name: 'Joanna',
          language: 'en-US',
          gender: 'female' as const,
          engine: 'aws' as const
        },
        {
          id: 'Matthew',
          name: 'Matthew',
          language: 'en-US',
          gender: 'male' as const,
          engine: 'aws' as const
        }
      ];
    } catch (error) {
      console.error('Failed to get available voices:', error);
      throw error;
    }
  });

  ipcMain.handle('voice:setProfile', async (_event, profile: VoiceProfile) => {
    try {
      if (!profile || !profile.voiceId) {
        throw new Error('Invalid voice profile');
      }
      
      // Validate rate and pitch bounds
      if (profile.rate < 0.5 || profile.rate > 2.0) {
        throw new Error('Voice rate must be between 0.5 and 2.0');
      }
      
      if (profile.pitch < 0.8 || profile.pitch > 1.2) {
        throw new Error('Voice pitch must be between 0.8 and 1.2');
      }
      
      await appController?.setVoiceProfile(profile);
    } catch (error) {
      console.error('Failed to set voice profile:', error);
      throw error;
    }
  });

  ipcMain.handle('voice:testAudio', async (_event, text: string, profile: VoiceProfile) => {
    try {
      if (!appController) {
        throw new Error('Application controller not initialized');
      }
      
      if (!text || typeof text !== 'string') {
        throw new Error('Invalid text for audio test');
      }
      
      if (!profile || !profile.voiceId) {
        throw new Error('Invalid voice profile for audio test');
      }
      
      const originalProfile = appController.getState().voiceProfile;
      await appController.setVoiceProfile(profile);
      appController.setCurrentText(text);
      await appController.speakCurrentText();
      await appController.setVoiceProfile(originalProfile);
    } catch (error) {
      console.error('Failed to test audio:', error);
      throw error;
    }
  });

  // ============================================================================
  // Audio Control Handlers
  // ============================================================================
  
  ipcMain.on('audio:setVolume', (_event, volume: number) => {
    try {
      if (typeof volume !== 'number' || volume < 0 || volume > 1) {
        console.error('Invalid volume value:', volume);
        return;
      }
      
      appController?.setVolume(volume);
    } catch (error) {
      console.error('Failed to set volume:', error);
    }
  });

  ipcMain.handle('audio:getVolume', async () => {
    try {
      const state = appController?.getState();
      return state?.volume ?? 0.8;
    } catch (error) {
      console.error('Failed to get volume:', error);
      throw error;
    }
  });

  ipcMain.handle('audio:getOutputDevices', async () => {
    try {
      // Get audio player from controller
      const audioPlayer = (appController as any).audioPlayer;
      if (audioPlayer && typeof audioPlayer.getOutputDevices === 'function') {
        return await audioPlayer.getOutputDevices();
      }
      
      // Return empty array if not available
      return [];
    } catch (error) {
      console.error('Failed to get output devices:', error);
      throw error;
    }
  });

  ipcMain.handle('audio:setOutputDevice', async (_event, deviceId: string) => {
    try {
      if (!deviceId || typeof deviceId !== 'string') {
        throw new Error('Invalid device ID');
      }
      
      const audioPlayer = (appController as any).audioPlayer;
      if (audioPlayer && typeof audioPlayer.setOutputDevice === 'function') {
        await audioPlayer.setOutputDevice(deviceId);
      }
    } catch (error) {
      console.error('Failed to set output device:', error);
      throw error;
    }
  });

  // ============================================================================
  // Configuration Handlers
  // ============================================================================
  
  ipcMain.handle('config:get', async () => {
    try {
      const configStore = (appController as any).configStore;
      if (configStore && typeof configStore.getConfig === 'function') {
        return configStore.getConfig();
      }
      
      throw new Error('Config store not available');
    } catch (error) {
      console.error('Failed to get config:', error);
      throw error;
    }
  });

  ipcMain.handle('config:save', async (_event, config: any) => {
    try {
      if (!config) {
        throw new Error('Invalid configuration');
      }
      
      const configStore = (appController as any).configStore;
      if (configStore && typeof configStore.save === 'function') {
        await configStore.save(config);
      } else {
        throw new Error('Config store not available');
      }
    } catch (error) {
      console.error('Failed to save config:', error);
      throw error;
    }
  });

  // ============================================================================
  // UI Handlers
  // ============================================================================
  
  ipcMain.on('ui:togglePresentationMode', () => {
    try {
      // Toggle fullscreen
      if (mainWindow) {
        mainWindow.setFullScreen(!mainWindow.isFullScreen());
      }
    } catch (error) {
      console.error('Failed to toggle presentation mode:', error);
    }
  });
}

app.on('ready', () => {
  debugLog('App ready event fired');
  createWindow();
});

app.on('window-all-closed', () => {
  debugLog('All windows closed');
  debugLog('isWizardActive:', isWizardActive);
  
  // If wizard is active and was closed without completing, initialize app anyway
  if (isWizardActive) {
    debugLog('Wizard was closed without completing, initializing app anyway...');
    isWizardActive = false;
    
    // Mark wizard as complete so it doesn't show again
    markWizardComplete().then(() => {
      return initializeApplication();
    }).then(() => {
      if (mainWindow) {
        debugLog('Showing main window after wizard skip');
        mainWindow.show();
      }
    }).catch((error) => {
      debugLog('Error initializing after wizard close:', error);
    });
    return;
  }
  
  // Unregister all shortcuts
  globalShortcut.unregisterAll();
  
  if (process.platform !== 'darwin') {
    debugLog('Quitting app (non-macOS)');
    app.quit();
  }
});

app.on('activate', () => {
  debugLog('App activated');
  if (mainWindow === null) {
    debugLog('No main window, creating new one');
    createWindow();
  }
});

app.on('will-quit', () => {
  debugLog('App will quit');
  // Unregister all shortcuts
  globalShortcut.unregisterAll();
  
  // Clean up help manager
  if (helpManager) {
    helpManager.dispose();
    helpManager = null;
  }
});

// Log any unhandled errors
process.on('uncaughtException', (error) => {
  console.error('UNCAUGHT EXCEPTION:', error);
  debugLog('UNCAUGHT EXCEPTION:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('UNHANDLED REJECTION at:', promise, 'reason:', reason);
  debugLog('UNHANDLED REJECTION:', reason);
});
