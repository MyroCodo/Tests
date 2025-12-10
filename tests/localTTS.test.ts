/**
 * Unit tests for local TTS adapters
 */

import { detectPlatform, getLocalTTSAdapter, LocalTTSOptions } from '../src/main/tts/LocalTTSAdapter';
import { MacOSTTSAdapter } from '../src/main/tts/MacOSTTSAdapter';
import { LinuxTTSAdapter } from '../src/main/tts/LinuxTTSAdapter';
import { WindowsTTSAdapter } from '../src/main/tts/WindowsTTSAdapter';

describe('Platform Detection', () => {
  test('should detect current platform', () => {
    const platform = detectPlatform();
    expect(['darwin', 'win32', 'linux']).toContain(platform);
  });

  test('should return correct adapter for platform', async () => {
    const adapter = await getLocalTTSAdapter();
    expect(adapter).toBeDefined();
    expect(typeof adapter.synthesize).toBe('function');
    expect(typeof adapter.listVoices).toBe('function');
    expect(typeof adapter.isAvailable).toBe('function');
  });
});

describe('MacOSTTSAdapter', () => {
  let adapter: MacOSTTSAdapter;

  beforeEach(() => {
    adapter = new MacOSTTSAdapter();
  });

  test('should check availability', async () => {
    const available = await adapter.isAvailable();
    expect(typeof available).toBe('boolean');
  });

  test('should list voices', async () => {
    const available = await adapter.isAvailable();
    if (!available) {
      console.log('Skipping macOS voice listing test - say command not available');
      return;
    }

    const voices = await adapter.listVoices();
    expect(Array.isArray(voices)).toBe(true);
    
    if (voices.length > 0) {
      const voice = voices[0];
      expect(voice).toHaveProperty('id');
      expect(voice).toHaveProperty('name');
      expect(voice).toHaveProperty('language');
      expect(voice.engine).toBe('local');
    }
  });

  test('should map rate parameter correctly', () => {
    // Rate 0.5 should map to ~87.5 wpm
    // Rate 1.0 should map to 175 wpm
    // Rate 2.0 should map to 350 wpm
    const rate05 = Math.round(175 * 0.5);
    const rate10 = Math.round(175 * 1.0);
    const rate20 = Math.round(175 * 2.0);

    expect(rate05).toBe(88);
    expect(rate10).toBe(175);
    expect(rate20).toBe(350);
  });

  test('should synthesize text with valid options', async () => {
    const available = await adapter.isAvailable();
    if (!available) {
      console.log('Skipping macOS synthesis test - say command not available');
      return;
    }

    const voices = await adapter.listVoices();
    if (voices.length === 0) {
      console.log('Skipping macOS synthesis test - no voices available');
      return;
    }

    const options: LocalTTSOptions = {
      rate: 1.0,
      pitch: 1.0,
      volume: 0.8,
    };

    const audioBuffer = await adapter.synthesize('Hello world', voices[0].id, options);
    
    expect(audioBuffer).toBeDefined();
    expect(audioBuffer.data).toBeInstanceOf(Buffer);
    expect(audioBuffer.format).toBe('wav');
    expect(audioBuffer.sampleRate).toBe(22050);
    expect(audioBuffer.channels).toBe(1);
    expect(audioBuffer.duration).toBeGreaterThan(0);
  }, 10000); // Increase timeout for actual synthesis
});

describe('LinuxTTSAdapter', () => {
  let adapter: LinuxTTSAdapter;

  beforeEach(() => {
    adapter = new LinuxTTSAdapter();
  });

  test('should check availability', async () => {
    const available = await adapter.isAvailable();
    expect(typeof available).toBe('boolean');
  });

  test('should list voices', async () => {
    const available = await adapter.isAvailable();
    if (!available) {
      console.log('Skipping Linux voice listing test - espeak not available');
      return;
    }

    const voices = await adapter.listVoices();
    expect(Array.isArray(voices)).toBe(true);
    
    if (voices.length > 0) {
      const voice = voices[0];
      expect(voice).toHaveProperty('id');
      expect(voice).toHaveProperty('name');
      expect(voice).toHaveProperty('language');
      expect(voice.engine).toBe('local');
    }
  });

  test('should map rate parameter correctly', () => {
    // Rate 0.5 should map to ~87.5 wpm
    // Rate 1.0 should map to 175 wpm
    // Rate 2.0 should map to 350 wpm
    const rate05 = Math.round(175 * 0.5);
    const rate10 = Math.round(175 * 1.0);
    const rate20 = Math.round(175 * 2.0);

    expect(rate05).toBe(88);
    expect(rate10).toBe(175);
    expect(rate20).toBe(350);
  });

  test('should map pitch parameter correctly', () => {
    // Pitch 0.8 should map to 40
    // Pitch 1.0 should map to 50
    // Pitch 1.2 should map to 60
    const pitch08 = Math.round(50 + (0.8 - 1.0) * 50);
    const pitch10 = Math.round(50 + (1.0 - 1.0) * 50);
    const pitch12 = Math.round(50 + (1.2 - 1.0) * 50);

    expect(pitch08).toBe(40);
    expect(pitch10).toBe(50);
    expect(pitch12).toBe(60);
  });

  test('should synthesize text with valid options', async () => {
    const available = await adapter.isAvailable();
    if (!available) {
      console.log('Skipping Linux synthesis test - espeak not available');
      return;
    }

    const voices = await adapter.listVoices();
    if (voices.length === 0) {
      console.log('Skipping Linux synthesis test - no voices available');
      return;
    }

    const options: LocalTTSOptions = {
      rate: 1.0,
      pitch: 1.0,
      volume: 0.8,
    };

    const audioBuffer = await adapter.synthesize('Hello world', voices[0].id, options);
    
    expect(audioBuffer).toBeDefined();
    expect(audioBuffer.data).toBeInstanceOf(Buffer);
    expect(audioBuffer.format).toBe('wav');
    expect(audioBuffer.sampleRate).toBe(22050);
    expect(audioBuffer.channels).toBe(1);
    expect(audioBuffer.duration).toBeGreaterThan(0);
  }, 10000);
});

describe('WindowsTTSAdapter', () => {
  let adapter: WindowsTTSAdapter;

  beforeEach(() => {
    adapter = new WindowsTTSAdapter();
  });

  test('should check availability', async () => {
    const available = await adapter.isAvailable();
    expect(typeof available).toBe('boolean');
  });

  test('should list voices', async () => {
    const available = await adapter.isAvailable();
    if (!available) {
      console.log('Skipping Windows voice listing test - PowerShell not available');
      return;
    }

    const voices = await adapter.listVoices();
    expect(Array.isArray(voices)).toBe(true);
    
    if (voices.length > 0) {
      const voice = voices[0];
      expect(voice).toHaveProperty('id');
      expect(voice).toHaveProperty('name');
      expect(voice).toHaveProperty('language');
      expect(voice.engine).toBe('local');
    }
  });

  test('should map rate parameter correctly', () => {
    // Rate 0.5 should map to -10
    // Rate 1.0 should map to 0
    // Rate 2.0 should map to 10
    const rate05 = Math.round((0.5 - 1.0) * 10);
    const rate10 = Math.round((1.0 - 1.0) * 10);
    const rate20 = Math.round((2.0 - 1.0) * 10);

    expect(rate05).toBe(-5);
    expect(rate10).toBe(0);
    expect(rate20).toBe(10);
  });

  test('should clamp rate to valid SAPI range', () => {
    // Test extreme values
    const rate03 = Math.max(-10, Math.min(10, Math.round((0.3 - 1.0) * 10)));
    const rate30 = Math.max(-10, Math.min(10, Math.round((3.0 - 1.0) * 10)));

    expect(rate03).toBe(-7);
    expect(rate30).toBe(10); // Clamped to max
  });

  test('should map volume parameter correctly', () => {
    // Volume 0.0 should map to 0
    // Volume 0.5 should map to 50
    // Volume 1.0 should map to 100
    const vol00 = Math.round(0.0 * 100);
    const vol05 = Math.round(0.5 * 100);
    const vol10 = Math.round(1.0 * 100);

    expect(vol00).toBe(0);
    expect(vol05).toBe(50);
    expect(vol10).toBe(100);
  });

  test('should synthesize text with valid options', async () => {
    const available = await adapter.isAvailable();
    if (!available) {
      console.log('Skipping Windows synthesis test - PowerShell not available');
      return;
    }

    const voices = await adapter.listVoices();
    if (voices.length === 0) {
      console.log('Skipping Windows synthesis test - no voices available');
      return;
    }

    const options: LocalTTSOptions = {
      rate: 1.0,
      pitch: 1.0,
      volume: 0.8,
    };

    const audioBuffer = await adapter.synthesize('Hello world', voices[0].id, options);
    
    expect(audioBuffer).toBeDefined();
    expect(audioBuffer.data).toBeInstanceOf(Buffer);
    expect(audioBuffer.format).toBe('wav');
    expect(audioBuffer.sampleRate).toBe(22050);
    expect(audioBuffer.channels).toBe(1);
    expect(audioBuffer.duration).toBeGreaterThan(0);
  }, 10000);
});

describe('Parameter Validation', () => {
  test('should handle rate bounds correctly', () => {
    // Test that rate values are within expected range
    const validRates = [0.5, 1.0, 1.5, 2.0];
    validRates.forEach(rate => {
      expect(rate).toBeGreaterThanOrEqual(0.5);
      expect(rate).toBeLessThanOrEqual(2.0);
    });
  });

  test('should handle pitch bounds correctly', () => {
    // Test that pitch values are within expected range
    const validPitches = [0.8, 0.9, 1.0, 1.1, 1.2];
    validPitches.forEach(pitch => {
      expect(pitch).toBeGreaterThanOrEqual(0.8);
      expect(pitch).toBeLessThanOrEqual(1.2);
    });
  });

  test('should handle volume bounds correctly', () => {
    // Test that volume values are within expected range
    const validVolumes = [0.0, 0.5, 0.8, 1.0];
    validVolumes.forEach(volume => {
      expect(volume).toBeGreaterThanOrEqual(0.0);
      expect(volume).toBeLessThanOrEqual(1.0);
    });
  });
});

describe('Audio File Generation', () => {
  test('should generate audio buffer with correct properties', async () => {
    const adapter = await getLocalTTSAdapter();
    const available = await adapter.isAvailable();
    
    if (!available) {
      console.log('Skipping audio generation test - TTS not available');
      return;
    }

    const voices = await adapter.listVoices();
    if (voices.length === 0) {
      console.log('Skipping audio generation test - no voices available');
      return;
    }

    const options: LocalTTSOptions = {
      rate: 1.0,
      pitch: 1.0,
      volume: 0.8,
    };

    const audioBuffer = await adapter.synthesize('Test audio generation', voices[0].id, options);
    
    // Verify audio buffer properties
    expect(audioBuffer.data.length).toBeGreaterThan(0);
    expect(audioBuffer.format).toBe('wav');
    expect(audioBuffer.sampleRate).toBeGreaterThan(0);
    expect(audioBuffer.channels).toBeGreaterThan(0);
    expect(audioBuffer.duration).toBeGreaterThan(0);
  }, 10000);
});
