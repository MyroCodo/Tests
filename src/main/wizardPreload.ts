/**
 * Preload script for wizard window
 * Exposes safe IPC methods to renderer process
 */

import { contextBridge, ipcRenderer } from 'electron';

// Expose wizard API to renderer
contextBridge.exposeInMainWorld('wizardAPI', {
  // TTS engine detection
  detectLocalTTS: () => ipcRenderer.invoke('wizard:detectLocalTTS'),
  testAWSConnection: (region: string, accessKeyId: string, secretAccessKey: string) =>
    ipcRenderer.invoke('wizard:testAWSConnection', region, accessKeyId, secretAccessKey),
  
  // Voice management
  getAvailableVoices: (engine: 'aws' | 'local') =>
    ipcRenderer.invoke('wizard:getAvailableVoices', engine),
  testAudio: (text: string, voiceId: string, engine: 'aws' | 'local', volume: number) =>
    ipcRenderer.invoke('wizard:testAudio', text, voiceId, engine, volume),
  stopAudio: () => ipcRenderer.send('wizard:stopAudio'),
  
  // Configuration
  saveWizardConfig: (config: any) => ipcRenderer.invoke('wizard:saveConfig', config),
  skipWizard: () => ipcRenderer.send('wizard:skip'),
  finishWizard: () => ipcRenderer.send('wizard:finish'),
});
