import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron';
import { VoiceProfile, Voice, Script, AudioBuffer } from '../shared/types';

/**
 * Preload script for main window
 * Exposes safe IPC methods to renderer process with secure context isolation
 */

// Type-safe event listener cleanup
type UnsubscribeFn = () => void;

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Application state
  getState: () => ipcRenderer.invoke('app:getState'),
  onStateChange: (callback: (state: any) => void): UnsubscribeFn => {
    const listener = (_event: IpcRendererEvent, state: any) => callback(state);
    ipcRenderer.on('app:stateChange', listener);
    return () => ipcRenderer.removeListener('app:stateChange', listener);
  },
  
  // Text synthesis
  speakText: (text: string) => ipcRenderer.invoke('tts:speakText', text),
  speakBlock: () => ipcRenderer.invoke('tts:speakBlock'),
  stop: () => ipcRenderer.send('tts:stop'),
  
  // Script management
  loadScript: () => ipcRenderer.invoke('script:load'),
  saveScript: () => ipcRenderer.invoke('script:save'),
  saveScriptAs: () => ipcRenderer.invoke('script:saveAs'),
  newScript: () => ipcRenderer.invoke('script:new'),
  setScriptContent: (content: string) => ipcRenderer.invoke('script:setContent', content),
  nextBlock: () => ipcRenderer.send('script:nextBlock'),
  previousBlock: () => ipcRenderer.send('script:previousBlock'),
  selectBlock: (index: number) => ipcRenderer.send('script:selectBlock', index),
  
  // Voice management
  getAvailableVoices: () => ipcRenderer.invoke('voice:getAvailable'),
  setVoiceProfile: (profile: VoiceProfile) => ipcRenderer.invoke('voice:setProfile', profile),
  testAudio: (text: string, profile: VoiceProfile) => ipcRenderer.invoke('voice:testAudio', text, profile),
  
  // Volume control
  setVolume: (volume: number) => ipcRenderer.send('audio:setVolume', volume),
  getVolume: () => ipcRenderer.invoke('audio:getVolume'),
  
  // Audio device management
  getOutputDevices: () => ipcRenderer.invoke('audio:getOutputDevices'),
  setOutputDevice: (deviceId: string) => ipcRenderer.invoke('audio:setOutputDevice', deviceId),
  
  // Configuration
  getConfig: () => ipcRenderer.invoke('config:get'),
  saveConfig: (config: any) => ipcRenderer.invoke('config:save', config),
  
  // Presentation mode
  togglePresentationMode: () => ipcRenderer.send('ui:togglePresentationMode'),
  onTogglePresentationMode: (callback: () => void): UnsubscribeFn => {
    const listener = () => callback();
    ipcRenderer.on('ui:togglePresentationMode', listener);
    return () => ipcRenderer.removeListener('ui:togglePresentationMode', listener);
  },
  
  // Error handling
  onError: (callback: (error: { message: string; stack?: string }) => void): UnsubscribeFn => {
    const listener = (_event: IpcRendererEvent, error: any) => callback(error);
    ipcRenderer.on('app:error', listener);
    return () => ipcRenderer.removeListener('app:error', listener);
  }
});
