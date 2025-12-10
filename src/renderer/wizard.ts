/**
 * Quick-start wizard renderer process
 * Handles wizard UI interactions and communicates with main process
 */

import { VoiceProfile, Voice } from '../shared/types';

// Type definitions for electron API
interface WizardElectronAPI {
  // TTS engine detection
  detectLocalTTS: () => Promise<{ available: boolean; engine: string }>;
  testAWSConnection: (region: string, accessKeyId: string, secretAccessKey: string) => Promise<boolean>;
  
  // Voice management
  getAvailableVoices: (engine: 'aws' | 'local') => Promise<Voice[]>;
  testAudio: (text: string, voiceId: string, engine: 'aws' | 'local', volume: number) => Promise<void>;
  stopAudio: () => void;
  
  // Configuration
  saveWizardConfig: (config: any) => Promise<void>;
  skipWizard: () => void;
  finishWizard: () => void;
}

declare global {
  interface Window {
    wizardAPI: WizardElectronAPI;
  }
}

// Wizard state
let currentStep = 0;
const totalSteps = 4;
let selectedEngine: 'aws' | 'local' = 'local';
let awsCredentials: { region: string; accessKeyId: string; secretAccessKey: string } | null = null;
let availableVoices: Voice[] = [];
let selectedVoice: Voice | null = null;
let testVolume = 0.8;

// DOM Elements
let progressLine: HTMLElement;
let progressSteps: NodeListOf<HTMLElement>;
let wizardSteps: NodeListOf<HTMLElement>;
let backBtn: HTMLButtonElement;
let nextBtn: HTMLButtonElement;
let finishBtn: HTMLButtonElement;
let skipBtn: HTMLButtonElement;

// Step 1 elements
let engineRadios: NodeListOf<HTMLInputElement>;
let awsCredentialsForm: HTMLElement;
let awsRegionSelect: HTMLSelectElement;
let awsAccessKeyInput: HTMLInputElement;
let awsSecretKeyInput: HTMLInputElement;
let testAWSBtn: HTMLButtonElement;
let engineStatus: HTMLElement;
let localTTSStatus: HTMLElement;

// Step 2 elements
let testVoiceSelect: HTMLSelectElement;
let testVolumeSlider: HTMLInputElement;
let testVolumeValue: HTMLElement;
let playTestBtn: HTMLButtonElement;
let stopTestBtn: HTMLButtonElement;
let audioTestStatus: HTMLElement;

/**
 * Initialize the wizard
 */
document.addEventListener('DOMContentLoaded', async () => {
  console.log('Quick-start wizard loaded');
  
  // Get DOM elements
  initializeDOMElements();
  
  // Set up event listeners
  setupEventListeners();
  
  // Detect local TTS availability
  await detectLocalTTS();
  
  // Update UI
  updateProgressIndicator();
});

/**
 * Initialize DOM element references
 */
function initializeDOMElements(): void {
  progressLine = document.getElementById('progress-line') as HTMLElement;
  progressSteps = document.querySelectorAll('.progress-step');
  wizardSteps = document.querySelectorAll('.wizard-step');
  backBtn = document.getElementById('back-btn') as HTMLButtonElement;
  nextBtn = document.getElementById('next-btn') as HTMLButtonElement;
  finishBtn = document.getElementById('finish-btn') as HTMLButtonElement;
  skipBtn = document.getElementById('skip-btn') as HTMLButtonElement;
  
  // Step 1
  engineRadios = document.querySelectorAll('input[name="tts-engine"]');
  awsCredentialsForm = document.getElementById('aws-credentials-form') as HTMLElement;
  awsRegionSelect = document.getElementById('aws-region') as HTMLSelectElement;
  awsAccessKeyInput = document.getElementById('aws-access-key') as HTMLInputElement;
  awsSecretKeyInput = document.getElementById('aws-secret-key') as HTMLInputElement;
  testAWSBtn = document.getElementById('test-aws-btn') as HTMLButtonElement;
  engineStatus = document.getElementById('engine-status') as HTMLElement;
  localTTSStatus = document.getElementById('local-tts-status') as HTMLElement;
  
  // Step 2
  testVoiceSelect = document.getElementById('test-voice-select') as HTMLSelectElement;
  testVolumeSlider = document.getElementById('test-volume-slider') as HTMLInputElement;
  testVolumeValue = document.getElementById('test-volume-value') as HTMLElement;
  playTestBtn = document.getElementById('play-test-btn') as HTMLButtonElement;
  stopTestBtn = document.getElementById('stop-test-btn') as HTMLButtonElement;
  audioTestStatus = document.getElementById('audio-test-status') as HTMLElement;
}

/**
 * Set up event listeners
 */
function setupEventListeners(): void {
  // Navigation buttons
  backBtn.addEventListener('click', goBack);
  nextBtn.addEventListener('click', goNext);
  finishBtn.addEventListener('click', finish);
  skipBtn.addEventListener('click', skip);
  
  // Engine selection
  engineRadios.forEach(radio => {
    radio.addEventListener('change', handleEngineChange);
  });
  
  // AWS test button
  testAWSBtn.addEventListener('click', testAWSConnection);
  
  // Volume slider
  testVolumeSlider.addEventListener('input', handleVolumeChange);
  
  // Audio test buttons
  playTestBtn.addEventListener('click', playTestAudio);
  stopTestBtn.addEventListener('click', stopTestAudio);
}

/**
 * Detect local TTS availability
 */
async function detectLocalTTS(): Promise<void> {
  if (!window.wizardAPI) {
    localTTSStatus.textContent = '(Detection unavailable)';
    return;
  }
  
  try {
    const result = await window.wizardAPI.detectLocalTTS();
    if (result.available) {
      localTTSStatus.textContent = `(✓ ${result.engine} detected)`;
      localTTSStatus.style.color = '#27ae60';
    } else {
      localTTSStatus.textContent = '(⚠ Not detected - may need installation)';
      localTTSStatus.style.color = '#e67e22';
    }
  } catch (error) {
    console.error('Failed to detect local TTS:', error);
    localTTSStatus.textContent = '(Detection failed)';
  }
}

/**
 * Handle engine selection change
 */
function handleEngineChange(e: Event): void {
  const target = e.target as HTMLInputElement;
  selectedEngine = target.value as 'aws' | 'local';
  
  if (selectedEngine === 'aws') {
    awsCredentialsForm.classList.remove('hidden');
  } else {
    awsCredentialsForm.classList.add('hidden');
  }
}

/**
 * Test AWS connection
 */
async function testAWSConnection(): Promise<void> {
  if (!window.wizardAPI) {
    return;
  }
  
  const region = awsRegionSelect.value;
  const accessKeyId = awsAccessKeyInput.value.trim();
  const secretAccessKey = awsSecretKeyInput.value.trim();
  
  if (!accessKeyId || !secretAccessKey) {
    showStatus(engineStatus, 'error', 'Please enter both Access Key ID and Secret Access Key');
    return;
  }
  
  // Show loading state
  testAWSBtn.disabled = true;
  testAWSBtn.innerHTML = '<span class="spinner"></span> Testing...';
  
  try {
    const success = await window.wizardAPI.testAWSConnection(region, accessKeyId, secretAccessKey);
    
    if (success) {
      showStatus(engineStatus, 'success', '✓ AWS connection successful!');
      awsCredentials = { region, accessKeyId, secretAccessKey };
    } else {
      showStatus(engineStatus, 'error', '✗ AWS connection failed. Please check your credentials.');
      awsCredentials = null;
    }
  } catch (error) {
    showStatus(engineStatus, 'error', `Connection error: ${error}`);
    awsCredentials = null;
  } finally {
    testAWSBtn.disabled = false;
    testAWSBtn.textContent = 'Test Connection';
  }
}

/**
 * Load available voices for selected engine
 */
async function loadVoices(): Promise<void> {
  if (!window.wizardAPI) {
    return;
  }
  
  try {
    availableVoices = await window.wizardAPI.getAvailableVoices(selectedEngine);
    
    // Populate voice select
    testVoiceSelect.innerHTML = '';
    
    if (availableVoices.length === 0) {
      const option = document.createElement('option');
      option.textContent = 'No voices available';
      testVoiceSelect.appendChild(option);
      return;
    }
    
    availableVoices.forEach(voice => {
      const option = document.createElement('option');
      option.value = voice.id;
      option.textContent = `${voice.name} (${voice.language})`;
      testVoiceSelect.appendChild(option);
    });
    
    // Select first voice by default
    if (availableVoices.length > 0) {
      selectedVoice = availableVoices[0];
    }
  } catch (error) {
    console.error('Failed to load voices:', error);
    showStatus(audioTestStatus, 'error', 'Failed to load voices. Please try again.');
  }
}

/**
 * Handle volume slider change
 */
function handleVolumeChange(): void {
  const volume = parseInt(testVolumeSlider.value);
  testVolumeValue.textContent = volume.toString();
  testVolume = volume / 100;
}

/**
 * Play test audio
 */
async function playTestAudio(): Promise<void> {
  if (!window.wizardAPI || !selectedVoice) {
    return;
  }
  
  const voiceId = testVoiceSelect.value;
  const voice = availableVoices.find(v => v.id === voiceId);
  
  if (!voice) {
    showStatus(audioTestStatus, 'error', 'Please select a voice');
    return;
  }
  
  selectedVoice = voice;
  
  // Show loading state
  playTestBtn.disabled = true;
  playTestBtn.innerHTML = '<span class="spinner"></span> Playing...';
  showStatus(audioTestStatus, 'info', 'Playing test audio...');
  
  try {
    await window.wizardAPI.testAudio(
      'This is a test of the text to speech system. If you can hear this, your audio is working correctly.',
      voiceId,
      selectedEngine,
      testVolume
    );
    
    showStatus(audioTestStatus, 'success', '✓ Audio test completed successfully!');
  } catch (error) {
    showStatus(audioTestStatus, 'error', `Audio test failed: ${error}`);
  } finally {
    playTestBtn.disabled = false;
    playTestBtn.textContent = '🔊 Play Test Audio';
  }
}

/**
 * Stop test audio
 */
function stopTestAudio(): void {
  if (!window.wizardAPI) {
    return;
  }
  
  window.wizardAPI.stopAudio();
  showStatus(audioTestStatus, 'info', 'Audio stopped');
}

/**
 * Go to next step
 */
async function goNext(): Promise<void> {
  // Validate current step before proceeding
  if (!await validateCurrentStep()) {
    return;
  }
  
  if (currentStep < totalSteps - 1) {
    currentStep++;
    await onStepEnter(currentStep);
    updateUI();
  }
}

/**
 * Go to previous step
 */
function goBack(): void {
  if (currentStep > 0) {
    currentStep--;
    updateUI();
  }
}

/**
 * Validate current step
 */
async function validateCurrentStep(): Promise<boolean> {
  switch (currentStep) {
    case 0:
      // Welcome step - always valid
      return true;
    
    case 1:
      // TTS setup step
      if (selectedEngine === 'aws') {
        if (!awsCredentials) {
          showStatus(engineStatus, 'warning', 'Please test your AWS connection before continuing');
          return false;
        }
      }
      return true;
    
    case 2:
      // Audio test step - optional but recommended
      return true;
    
    default:
      return true;
  }
}

/**
 * Called when entering a step
 */
async function onStepEnter(step: number): Promise<void> {
  switch (step) {
    case 2:
      // Load voices when entering audio test step
      await loadVoices();
      break;
  }
}

/**
 * Finish wizard
 */
async function finish(): Promise<void> {
  if (!window.wizardAPI) {
    return;
  }
  
  // Prepare configuration
  const config: any = {
    tts: {
      preferredEngine: selectedEngine,
      awsRegion: awsCredentials?.region || 'us-east-1',
      awsCredentials: awsCredentials ? {
        accessKeyId: awsCredentials.accessKeyId,
        secretAccessKey: awsCredentials.secretAccessKey
      } : undefined,
      defaultVoiceProfile: selectedVoice ? {
        id: selectedVoice.id,
        name: selectedVoice.name,
        engine: selectedEngine,
        voiceId: selectedVoice.id,
        language: selectedVoice.language,
        rate: 1.0,
        pitch: 1.0
      } : undefined,
      cacheEnabled: true,
      maxCacheSize: 100
    },
    audio: {
      defaultVolume: testVolume
    }
  };
  
  try {
    await window.wizardAPI.saveWizardConfig(config);
    window.wizardAPI.finishWizard();
  } catch (error) {
    console.error('Failed to save configuration:', error);
    alert('Failed to save configuration. Please try again.');
  }
}

/**
 * Skip wizard
 */
function skip(): void {
  if (!window.wizardAPI) {
    return;
  }
  
  if (confirm('Are you sure you want to skip the setup wizard? You can configure settings later from the Voice Settings dialog.')) {
    window.wizardAPI.skipWizard();
  }
}

/**
 * Update UI for current step
 */
function updateUI(): void {
  // Update steps visibility
  wizardSteps.forEach((step, index) => {
    if (index === currentStep) {
      step.classList.add('active');
    } else {
      step.classList.remove('active');
    }
  });
  
  // Update progress indicator
  updateProgressIndicator();
  
  // Update buttons
  backBtn.disabled = currentStep === 0;
  
  if (currentStep === totalSteps - 1) {
    nextBtn.classList.add('hidden');
    finishBtn.classList.remove('hidden');
    skipBtn.classList.add('hidden');
  } else {
    nextBtn.classList.remove('hidden');
    finishBtn.classList.add('hidden');
    skipBtn.classList.remove('hidden');
  }
}

/**
 * Update progress indicator
 */
function updateProgressIndicator(): void {
  // Update progress line width
  const progressPercent = (currentStep / (totalSteps - 1)) * 100;
  progressLine.style.width = `${progressPercent}%`;
  
  // Update step states
  progressSteps.forEach((step, index) => {
    step.classList.remove('active', 'completed');
    
    if (index < currentStep) {
      step.classList.add('completed');
      const circle = step.querySelector('.progress-step-circle');
      if (circle) {
        circle.textContent = '✓';
      }
    } else if (index === currentStep) {
      step.classList.add('active');
      const circle = step.querySelector('.progress-step-circle');
      if (circle) {
        circle.textContent = (index + 1).toString();
      }
    } else {
      const circle = step.querySelector('.progress-step-circle');
      if (circle) {
        circle.textContent = (index + 1).toString();
      }
    }
  });
}

/**
 * Show status message
 */
function showStatus(element: HTMLElement, type: 'info' | 'success' | 'error' | 'warning', message: string): void {
  element.className = `status-message ${type}`;
  element.textContent = message;
  element.classList.remove('hidden');
}
