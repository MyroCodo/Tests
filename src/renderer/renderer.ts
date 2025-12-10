/**
 * Renderer process entry point
 * Handles UI interactions and communicates with main process
 */

import { Script, VoiceProfile, Voice } from '../shared/types';

// Type definitions for electron API
interface ElectronAPI {
  // Application state
  getState: () => Promise<any>;
  onStateChange: (callback: (state: any) => void) => void;
  onError: (callback: (error: { message: string; stack?: string }) => void) => void;
  
  // Text synthesis
  speakText: (text: string) => Promise<void>;
  speakBlock: () => Promise<void>;
  stop: () => void;
  
  // Script management
  loadScript: () => Promise<void>;
  saveScript: () => Promise<void>;
  nextBlock: () => void;
  previousBlock: () => void;
  
  // Voice management
  getAvailableVoices: () => Promise<Voice[]>;
  setVoiceProfile: (profile: VoiceProfile) => Promise<void>;
  testAudio: (text: string, profile: VoiceProfile) => Promise<void>;
  
  // Volume control
  setVolume: (volume: number) => void;
  
  // Presentation mode
  togglePresentationMode: () => void;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

// UI State
let currentState: any = null;
let availableVoices: Voice[] = [];
let tempVoiceProfile: VoiceProfile | null = null;

// DOM Elements
let textInput: HTMLTextAreaElement;
let charCount: HTMLElement;
let speakBtn: HTMLButtonElement;
let stopBtn: HTMLButtonElement;
let prevBtn: HTMLButtonElement;
let nextBtn: HTMLButtonElement;
let playbackState: HTMLElement;
let voiceName: HTMLElement;
let volumeSlider: HTMLInputElement;
let volumeValue: HTMLElement;
let settingsBtn: HTMLButtonElement;
let presentationToggle: HTMLButtonElement;
let scriptBlocks: HTMLElement;
let settingsDialog: HTMLElement;
let voiceSelect: HTMLSelectElement;
let rateSlider: HTMLInputElement;
let rateValue: HTMLElement;
let pitchSlider: HTMLInputElement;
let pitchValue: HTMLElement;
let testAudioBtn: HTMLButtonElement;
let cancelSettingsBtn: HTMLButtonElement;
let saveSettingsBtn: HTMLButtonElement;
let errorDialog: HTMLElement;
let errorMessage: HTMLElement;
let errorSuggestion: HTMLElement;
let errorDetailsToggle: HTMLButtonElement;
let errorDetails: HTMLElement;
let errorDetailsText: HTMLElement;
let copyErrorBtn: HTMLButtonElement;
let closeErrorBtn: HTMLButtonElement;

/**
 * Initialize the application
 */
document.addEventListener('DOMContentLoaded', async () => {
  console.log('Emergency TTS Presenter loaded');
  
  // Get DOM elements
  initializeDOMElements();
  
  // Set up event listeners
  setupEventListeners();
  
  // Load initial state
  await loadInitialState();
  
  // Load available voices
  await loadAvailableVoices();
});

/**
 * Initialize DOM element references
 */
function initializeDOMElements(): void {
  textInput = document.getElementById('text-input') as HTMLTextAreaElement;
  charCount = document.getElementById('char-count') as HTMLElement;
  speakBtn = document.getElementById('speak-btn') as HTMLButtonElement;
  stopBtn = document.getElementById('stop-btn') as HTMLButtonElement;
  prevBtn = document.getElementById('prev-btn') as HTMLButtonElement;
  nextBtn = document.getElementById('next-btn') as HTMLButtonElement;
  playbackState = document.getElementById('playback-state') as HTMLElement;
  voiceName = document.getElementById('voice-name') as HTMLElement;
  volumeSlider = document.getElementById('volume-slider') as HTMLInputElement;
  volumeValue = document.getElementById('volume-value') as HTMLElement;
  settingsBtn = document.getElementById('settings-btn') as HTMLButtonElement;
  presentationToggle = document.getElementById('presentation-toggle') as HTMLButtonElement;
  scriptBlocks = document.getElementById('script-blocks') as HTMLElement;
  settingsDialog = document.getElementById('settings-dialog') as HTMLElement;
  voiceSelect = document.getElementById('voice-select') as HTMLSelectElement;
  rateSlider = document.getElementById('rate-slider') as HTMLInputElement;
  rateValue = document.getElementById('rate-value') as HTMLElement;
  pitchSlider = document.getElementById('pitch-slider') as HTMLInputElement;
  pitchValue = document.getElementById('pitch-value') as HTMLElement;
  testAudioBtn = document.getElementById('test-audio-btn') as HTMLButtonElement;
  cancelSettingsBtn = document.getElementById('cancel-settings-btn') as HTMLButtonElement;
  saveSettingsBtn = document.getElementById('save-settings-btn') as HTMLButtonElement;
  errorDialog = document.getElementById('error-dialog') as HTMLElement;
  errorMessage = document.getElementById('error-message') as HTMLElement;
  errorSuggestion = document.getElementById('error-suggestion') as HTMLElement;
  errorDetailsToggle = document.getElementById('error-details-toggle') as HTMLButtonElement;
  errorDetails = document.getElementById('error-details') as HTMLElement;
  errorDetailsText = document.getElementById('error-details-text') as HTMLElement;
  copyErrorBtn = document.getElementById('copy-error-btn') as HTMLButtonElement;
  closeErrorBtn = document.getElementById('close-error-btn') as HTMLButtonElement;
}

/**
 * Set up event listeners
 */
function setupEventListeners(): void {
  // Text input
  textInput.addEventListener('input', handleTextInput);
  textInput.addEventListener('keydown', handleTextInputKeydown);
  
  // Control buttons
  speakBtn.addEventListener('click', handleSpeak);
  stopBtn.addEventListener('click', handleStop);
  prevBtn.addEventListener('click', handlePrevious);
  nextBtn.addEventListener('click', handleNext);
  
  // Volume control
  volumeSlider.addEventListener('input', handleVolumeChange);
  
  // Settings
  settingsBtn.addEventListener('click', openSettings);
  cancelSettingsBtn.addEventListener('click', closeSettings);
  saveSettingsBtn.addEventListener('click', saveSettings);
  testAudioBtn.addEventListener('click', testAudio);
  
  // Voice settings sliders
  rateSlider.addEventListener('input', updateRateValue);
  pitchSlider.addEventListener('input', updatePitchValue);
  
  // Presentation mode
  presentationToggle.addEventListener('click', togglePresentationMode);
  
  // Dialog overlay click (close on outside click)
  settingsDialog.addEventListener('click', (e) => {
    if (e.target === settingsDialog) {
      closeSettings();
    }
  });
  
  // Error dialog
  errorDetailsToggle.addEventListener('click', toggleErrorDetails);
  copyErrorBtn.addEventListener('click', copyErrorDetails);
  closeErrorBtn.addEventListener('click', closeErrorDialog);
  errorDialog.addEventListener('click', (e) => {
    if (e.target === errorDialog) {
      closeErrorDialog();
    }
  });
  
  // Listen for state changes from main process
  if (window.electronAPI) {
    window.electronAPI.onStateChange(handleStateChange);
    window.electronAPI.onError(handleError);
  }
}

/**
 * Load initial application state
 */
async function loadInitialState(): Promise<void> {
  if (!window.electronAPI) {
    console.warn('Electron API not available - running in browser mode');
    return;
  }
  
  try {
    currentState = await window.electronAPI.getState();
    updateUI(currentState);
  } catch (error) {
    console.error('Failed to load initial state:', error);
    handleError({
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    });
  }
}

/**
 * Load available voices
 */
async function loadAvailableVoices(): Promise<void> {
  if (!window.electronAPI) {
    return;
  }
  
  try {
    availableVoices = await window.electronAPI.getAvailableVoices();
    populateVoiceSelect();
  } catch (error) {
    console.error('Failed to load voices:', error);
    handleError({
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    });
  }
}

/**
 * Handle text input changes
 */
function handleTextInput(): void {
  const length = textInput.value.length;
  charCount.textContent = `${length} / 500`;
  
  if (length >= 450) {
    charCount.classList.add('warning');
  } else {
    charCount.classList.remove('warning');
  }
}

/**
 * Handle text input keydown (Enter to speak)
 */
function handleTextInputKeydown(e: KeyboardEvent): void {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    handleSpeak();
  }
}

/**
 * Handle speak button click
 */
async function handleSpeak(): Promise<void> {
  if (!window.electronAPI) {
    return;
  }
  
  try {
    if (currentState?.currentScript) {
      // Speak current script block
      await window.electronAPI.speakBlock();
    } else if (textInput.value.trim()) {
      // Speak text input
      await window.electronAPI.speakText(textInput.value);
    }
  } catch (error) {
    console.error('Failed to speak:', error);
    handleError({
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    });
  }
}

/**
 * Handle stop button click
 */
function handleStop(): void {
  if (!window.electronAPI) {
    return;
  }
  
  window.electronAPI.stop();
}

/**
 * Handle previous button click
 */
function handlePrevious(): void {
  if (!window.electronAPI) {
    return;
  }
  
  window.electronAPI.previousBlock();
}

/**
 * Handle next button click
 */
function handleNext(): void {
  if (!window.electronAPI) {
    return;
  }
  
  window.electronAPI.nextBlock();
}

/**
 * Handle volume change
 */
function handleVolumeChange(): void {
  const volume = parseInt(volumeSlider.value) / 100;
  volumeValue.textContent = `${volumeSlider.value}%`;
  
  if (window.electronAPI) {
    window.electronAPI.setVolume(volume);
  }
}

/**
 * Open settings dialog
 */
function openSettings(): void {
  if (!currentState) {
    return;
  }
  
  // Set current voice profile values
  const profile = currentState.voiceProfile;
  tempVoiceProfile = { ...profile };
  
  // Set voice selection
  voiceSelect.value = profile.voiceId;
  
  // Set rate (convert 0.5-2.0 to 50-200)
  const ratePercent = Math.round(profile.rate * 100);
  rateSlider.value = ratePercent.toString();
  rateValue.textContent = `${ratePercent}%`;
  
  // Set pitch (convert 0.8-1.2 to 80-120, display as -20% to +20%)
  const pitchPercent = Math.round(profile.pitch * 100);
  pitchSlider.value = pitchPercent.toString();
  const pitchDisplay = pitchPercent - 100;
  pitchValue.textContent = `${pitchDisplay >= 0 ? '+' : ''}${pitchDisplay}%`;
  
  // Show dialog
  settingsDialog.classList.add('visible');
}

/**
 * Close settings dialog
 */
function closeSettings(): void {
  settingsDialog.classList.remove('visible');
  tempVoiceProfile = null;
}

/**
 * Save settings
 */
async function saveSettings(): Promise<void> {
  if (!window.electronAPI || !tempVoiceProfile) {
    return;
  }
  
  try {
    // Get selected voice
    const selectedVoiceId = voiceSelect.value;
    const selectedVoice = availableVoices.find(v => v.id === selectedVoiceId);
    
    if (!selectedVoice) {
      return;
    }
    
    // Create updated voice profile
    const updatedProfile: VoiceProfile = {
      id: selectedVoice.id,
      name: selectedVoice.name,
      engine: selectedVoice.engine,
      voiceId: selectedVoice.id,
      language: selectedVoice.language,
      rate: parseInt(rateSlider.value) / 100,
      pitch: parseInt(pitchSlider.value) / 100
    };
    
    await window.electronAPI.setVoiceProfile(updatedProfile);
    closeSettings();
  } catch (error) {
    console.error('Failed to save settings:', error);
    handleError({
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    });
  }
}

/**
 * Test audio with current settings
 */
async function testAudio(): Promise<void> {
  if (!window.electronAPI) {
    return;
  }
  
  try {
    // Get selected voice
    const selectedVoiceId = voiceSelect.value;
    const selectedVoice = availableVoices.find(v => v.id === selectedVoiceId);
    
    if (!selectedVoice) {
      return;
    }
    
    // Create test voice profile
    const testProfile: VoiceProfile = {
      id: selectedVoice.id,
      name: selectedVoice.name,
      engine: selectedVoice.engine,
      voiceId: selectedVoice.id,
      language: selectedVoice.language,
      rate: parseInt(rateSlider.value) / 100,
      pitch: parseInt(pitchSlider.value) / 100
    };
    
    await window.electronAPI.testAudio('This is a test of the text to speech system.', testProfile);
  } catch (error) {
    console.error('Failed to test audio:', error);
    handleError({
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    });
  }
}

/**
 * Update rate value display
 */
function updateRateValue(): void {
  rateValue.textContent = `${rateSlider.value}%`;
}

/**
 * Update pitch value display
 */
function updatePitchValue(): void {
  const pitchPercent = parseInt(pitchSlider.value);
  const pitchDisplay = pitchPercent - 100;
  pitchValue.textContent = `${pitchDisplay >= 0 ? '+' : ''}${pitchDisplay}%`;
}

/**
 * Toggle presentation mode
 */
function togglePresentationMode(): void {
  document.body.classList.toggle('presentation-mode');
  
  if (window.electronAPI) {
    window.electronAPI.togglePresentationMode();
  }
}

/**
 * Populate voice select dropdown
 */
function populateVoiceSelect(): void {
  voiceSelect.innerHTML = '';
  
  if (availableVoices.length === 0) {
    const option = document.createElement('option');
    option.textContent = 'No voices available';
    voiceSelect.appendChild(option);
    return;
  }
  
  // Group by engine
  const awsVoices = availableVoices.filter(v => v.engine === 'aws');
  const localVoices = availableVoices.filter(v => v.engine === 'local');
  
  if (awsVoices.length > 0) {
    const optgroup = document.createElement('optgroup');
    optgroup.label = 'AWS Polly';
    awsVoices.forEach(voice => {
      const option = document.createElement('option');
      option.value = voice.id;
      option.textContent = `${voice.name} (${voice.language})`;
      optgroup.appendChild(option);
    });
    voiceSelect.appendChild(optgroup);
  }
  
  if (localVoices.length > 0) {
    const optgroup = document.createElement('optgroup');
    optgroup.label = 'Local TTS';
    localVoices.forEach(voice => {
      const option = document.createElement('option');
      option.value = voice.id;
      option.textContent = `${voice.name} (${voice.language})`;
      optgroup.appendChild(option);
    });
    voiceSelect.appendChild(optgroup);
  }
}

/**
 * Handle state change from main process
 */
function handleStateChange(state: any): void {
  currentState = state;
  updateUI(state);
}

/**
 * Update UI based on application state
 */
function updateUI(state: any): void {
  if (!state) {
    return;
  }
  
  // Update playback state indicator
  updatePlaybackState(state.appState);
  
  // Update voice profile display
  if (state.voiceProfile) {
    voiceName.textContent = `${state.voiceProfile.name} (${Math.round(state.voiceProfile.rate * 100)}% speed)`;
  }
  
  // Update volume
  if (state.volume !== undefined) {
    const volumePercent = Math.round(state.volume * 100);
    volumeSlider.value = volumePercent.toString();
    volumeValue.textContent = `${volumePercent}%`;
  }
  
  // Update script view
  if (state.currentScript) {
    renderScriptBlocks(state.currentScript);
    
    // Enable navigation buttons
    prevBtn.disabled = false;
    nextBtn.disabled = false;
  } else {
    renderNoScript();
    
    // Disable navigation buttons
    prevBtn.disabled = true;
    nextBtn.disabled = true;
  }
  
  // Update text input processing state
  if (state.appState === 'PROCESSING') {
    textInput.classList.add('processing');
  } else {
    textInput.classList.remove('processing');
  }
  
  // Clear text input after successful synthesis
  if (state.appState === 'PLAYING' && !state.currentScript && textInput.value.trim()) {
    textInput.value = '';
    handleTextInput();
  }
}

/**
 * Update playback state indicator
 */
function updatePlaybackState(appState: string): void {
  playbackState.className = 'playback-state';
  
  switch (appState) {
    case 'IDLE':
      playbackState.classList.add('idle');
      playbackState.textContent = 'Ready';
      break;
    case 'PROCESSING':
      playbackState.classList.add('processing');
      playbackState.textContent = 'Processing...';
      break;
    case 'PLAYING':
      playbackState.classList.add('playing');
      playbackState.textContent = 'Playing';
      break;
    case 'ERROR':
      playbackState.classList.add('error');
      playbackState.textContent = 'Error';
      break;
    default:
      playbackState.classList.add('idle');
      playbackState.textContent = 'Ready';
  }
}

/**
 * Render script blocks
 */
function renderScriptBlocks(script: Script): void {
  scriptBlocks.innerHTML = '';
  
  if (!script.blocks || script.blocks.length === 0) {
    renderNoScript();
    return;
  }
  
  script.blocks.forEach((block, index) => {
    const blockElement = document.createElement('div');
    blockElement.className = 'script-block';
    
    if (index === script.currentBlockIndex) {
      blockElement.classList.add('current');
    }
    
    blockElement.innerHTML = `
      <div class="script-block-header">
        <span class="script-block-number">Block ${index + 1}</span>
        <span class="script-block-lines">Lines ${block.startLine}-${block.endLine}</span>
      </div>
      <div class="script-block-text">${escapeHtml(block.text)}</div>
    `;
    
    blockElement.addEventListener('click', () => {
      selectBlock(index);
    });
    
    scriptBlocks.appendChild(blockElement);
  });
}

/**
 * Render no script message
 */
function renderNoScript(): void {
  scriptBlocks.innerHTML = `
    <div class="no-script">
      No script loaded. Use File → Open Script to load a script.
    </div>
  `;
}

/**
 * Select a script block
 */
function selectBlock(index: number): void {
  if (!currentState?.currentScript) {
    return;
  }
  
  // Update current block index
  currentState.currentScript.currentBlockIndex = index;
  
  // Re-render blocks
  renderScriptBlocks(currentState.currentScript);
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Error type classification
 */
interface ErrorInfo {
  message: string;
  suggestion: string;
  details: string;
}

/**
 * Handle error from main process
 */
function handleError(error: { message: string; stack?: string }): void {
  const errorInfo = classifyError(error);
  showErrorDialog(errorInfo);
}

/**
 * Classify error and provide actionable suggestions
 */
function classifyError(error: { message: string; stack?: string }): ErrorInfo {
  const message = error.message.toLowerCase();
  const fullMessage = error.message;
  const stack = error.stack || '';
  
  // TTS Engine errors
  if (message.includes('aws') || message.includes('polly')) {
    if (message.includes('credential') || message.includes('auth') || message.includes('unauthorized')) {
      return {
        message: 'AWS Polly authentication failed',
        suggestion: `
          <strong>Possible solutions:</strong>
          <ul>
            <li>Check your AWS credentials in the configuration</li>
            <li>Verify your AWS access key and secret key are correct</li>
            <li>Ensure your AWS account has Polly permissions</li>
            <li>Try using local TTS as an alternative</li>
          </ul>
        `,
        details: `${fullMessage}\n\n${stack}`
      };
    } else if (message.includes('network') || message.includes('timeout') || message.includes('connection')) {
      return {
        message: 'Network connection to AWS Polly failed',
        suggestion: `
          <strong>Possible solutions:</strong>
          <ul>
            <li>Check your internet connection</li>
            <li>Verify AWS service is available in your region</li>
            <li>The system will automatically fall back to local TTS</li>
            <li>Try again in a few moments</li>
          </ul>
        `,
        details: `${fullMessage}\n\n${stack}`
      };
    } else if (message.includes('rate limit') || message.includes('throttl')) {
      return {
        message: 'AWS Polly rate limit exceeded',
        suggestion: `
          <strong>Possible solutions:</strong>
          <ul>
            <li>Wait a few moments before trying again</li>
            <li>The system will automatically fall back to local TTS</li>
            <li>Consider using local TTS for frequent requests</li>
          </ul>
        `,
        details: `${fullMessage}\n\n${stack}`
      };
    }
  }
  
  // Local TTS errors
  if (message.includes('local tts') || message.includes('espeak') || message.includes('festival') || message.includes('sapi')) {
    return {
      message: 'Local TTS engine not available',
      suggestion: `
        <strong>Possible solutions:</strong>
        <ul>
          <li><strong>macOS:</strong> System TTS should be available by default</li>
          <li><strong>Linux:</strong> Install espeak-ng: <code>sudo apt-get install espeak-ng</code></li>
          <li><strong>Windows:</strong> SAPI 5 should be available by default</li>
          <li>Configure AWS Polly as an alternative</li>
        </ul>
      `,
      details: `${fullMessage}\n\n${stack}`
    };
  }
  
  // File operation errors
  if (message.includes('file') || message.includes('enoent') || message.includes('eacces')) {
    if (message.includes('not found') || message.includes('enoent')) {
      return {
        message: 'File not found',
        suggestion: `
          <strong>Possible solutions:</strong>
          <ul>
            <li>Verify the file path is correct</li>
            <li>Check if the file has been moved or deleted</li>
            <li>Try opening the file again using File → Open Script</li>
          </ul>
        `,
        details: `${fullMessage}\n\n${stack}`
      };
    } else if (message.includes('permission') || message.includes('eacces')) {
      return {
        message: 'Permission denied',
        suggestion: `
          <strong>Possible solutions:</strong>
          <ul>
            <li>Check file permissions</li>
            <li>Ensure you have read/write access to the file</li>
            <li>Try saving to a different location</li>
          </ul>
        `,
        details: `${fullMessage}\n\n${stack}`
      };
    } else if (message.includes('too large') || message.includes('size')) {
      return {
        message: 'File too large',
        suggestion: `
          <strong>Possible solutions:</strong>
          <ul>
            <li>The maximum file size is 100KB</li>
            <li>Split your script into smaller files</li>
            <li>Remove unnecessary content</li>
          </ul>
        `,
        details: `${fullMessage}\n\n${stack}`
      };
    }
  }
  
  // Audio playback errors
  if (message.includes('audio') || message.includes('playback') || message.includes('device')) {
    return {
      message: 'Audio playback error',
      suggestion: `
        <strong>Possible solutions:</strong>
        <ul>
          <li>Check that your audio device is connected</li>
          <li>Verify system volume is not muted</li>
          <li>Try selecting a different audio output device</li>
          <li>Restart the application</li>
        </ul>
      `,
      details: `${fullMessage}\n\n${stack}`
    };
  }
  
  // Generic error
  return {
    message: fullMessage || 'An unexpected error occurred',
    suggestion: `
      <strong>Possible solutions:</strong>
      <ul>
        <li>Try the operation again</li>
        <li>Restart the application</li>
        <li>Copy the error details and report the issue</li>
      </ul>
    `,
    details: `${fullMessage}\n\n${stack}`
  };
}

/**
 * Show error dialog
 */
function showErrorDialog(errorInfo: ErrorInfo): void {
  errorMessage.textContent = errorInfo.message;
  errorSuggestion.innerHTML = errorInfo.suggestion;
  errorDetailsText.textContent = errorInfo.details;
  
  // Reset details visibility
  errorDetails.classList.add('hidden');
  errorDetailsToggle.textContent = 'Show Details';
  
  // Show dialog
  errorDialog.classList.add('visible');
}

/**
 * Close error dialog
 */
function closeErrorDialog(): void {
  errorDialog.classList.remove('visible');
}

/**
 * Toggle error details visibility
 */
function toggleErrorDetails(): void {
  if (errorDetails.classList.contains('hidden')) {
    errorDetails.classList.remove('hidden');
    errorDetailsToggle.textContent = 'Hide Details';
  } else {
    errorDetails.classList.add('hidden');
    errorDetailsToggle.textContent = 'Show Details';
  }
}

/**
 * Copy error details to clipboard
 */
async function copyErrorDetails(): Promise<void> {
  try {
    const details = errorDetailsText.textContent || '';
    await navigator.clipboard.writeText(details);
    
    // Show feedback
    const originalText = copyErrorBtn.textContent;
    copyErrorBtn.textContent = '✓ Copied!';
    setTimeout(() => {
      copyErrorBtn.textContent = originalText;
    }, 2000);
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
  }
}
