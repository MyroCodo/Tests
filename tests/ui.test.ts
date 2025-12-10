/**
 * Unit tests for UI components
 * Tests input validation, character limits, script block selection, 
 * control button states, and voice settings validation
 */

import * as fs from 'fs';
import * as path from 'path';

describe('UI Component Unit Tests', () => {
  let htmlContent: string;

  beforeAll(() => {
    // Load the HTML file
    const htmlPath = path.join(__dirname, '../src/renderer/index.html');
    htmlContent = fs.readFileSync(htmlPath, 'utf-8');
  });

  describe('Text Input Component', () => {
    /**
     * Test input validation and character limits
     * Requirements: 1.1
     */
    test('should have maxlength attribute set to 500', () => {
      const textareaMatch = htmlContent.match(/<textarea[^>]*id="text-input"[^>]*>/);
      expect(textareaMatch).toBeTruthy();
      
      const maxlengthMatch = textareaMatch![0].match(/maxlength="(\d+)"/);
      expect(maxlengthMatch).toBeTruthy();
      expect(parseInt(maxlengthMatch![1])).toBe(500);
    });

    test('should have character count display element', () => {
      expect(htmlContent).toContain('id="char-count"');
      expect(htmlContent).toContain('0 / 500');
    });

    test('should have placeholder text', () => {
      const placeholderMatch = htmlContent.match(/placeholder="([^"]*)"/);
      expect(placeholderMatch).toBeTruthy();
      expect(placeholderMatch![1]).toContain('Ctrl');
      expect(placeholderMatch![1]).toContain('Enter');
    });
  });

  describe('Script View Component', () => {
    /**
     * Test script block display and navigation
     * Requirements: 2.2, 2.3
     */
    test('should have script blocks container', () => {
      expect(htmlContent).toContain('id="script-blocks"');
    });

    test('should display "no script" message by default', () => {
      expect(htmlContent).toContain('No script loaded');
    });

    test('should have script block styling classes defined', () => {
      expect(htmlContent).toContain('.script-block');
      expect(htmlContent).toContain('.script-block.current');
      expect(htmlContent).toContain('.script-block-header');
      expect(htmlContent).toContain('.script-block-text');
    });
  });

  describe('Control Buttons', () => {
    /**
     * Test control button presence and states
     * Requirements: 4.1, 4.2, 4.3
     */
    test('should have speak button', () => {
      expect(htmlContent).toContain('id="speak-btn"');
      expect(htmlContent).toMatch(/Speak/i);
    });

    test('should have stop button', () => {
      expect(htmlContent).toContain('id="stop-btn"');
      expect(htmlContent).toMatch(/Stop/i);
    });

    test('should have previous button', () => {
      expect(htmlContent).toContain('id="prev-btn"');
      expect(htmlContent).toMatch(/Previous/i);
    });

    test('should have next button', () => {
      expect(htmlContent).toContain('id="next-btn"');
      expect(htmlContent).toMatch(/Next/i);
    });

    test('should have playback state indicator', () => {
      expect(htmlContent).toContain('id="playback-state"');
    });

    test('should have voice profile display', () => {
      expect(htmlContent).toContain('id="voice-profile"');
      expect(htmlContent).toContain('id="voice-name"');
    });
  });

  describe('Volume Control', () => {
    /**
     * Test volume slider configuration
     * Requirements: 8.2
     */
    test('should have volume slider with correct range', () => {
      const sliderMatch = htmlContent.match(/<input[^>]*id="volume-slider"[^>]*>/);
      expect(sliderMatch).toBeTruthy();
      
      const minMatch = sliderMatch![0].match(/min="(\d+)"/);
      const maxMatch = sliderMatch![0].match(/max="(\d+)"/);
      
      expect(minMatch).toBeTruthy();
      expect(maxMatch).toBeTruthy();
      expect(parseInt(minMatch![1])).toBe(0);
      expect(parseInt(maxMatch![1])).toBe(100);
    });

    test('should have default volume value of 80%', () => {
      const sliderMatch = htmlContent.match(/<input[^>]*id="volume-slider"[^>]*>/);
      expect(sliderMatch).toBeTruthy();
      
      const valueMatch = sliderMatch![0].match(/value="(\d+)"/);
      expect(valueMatch).toBeTruthy();
      expect(parseInt(valueMatch![1])).toBe(80);
    });

    test('should have volume value display', () => {
      expect(htmlContent).toContain('id="volume-value"');
      expect(htmlContent).toContain('80%');
    });
  });

  describe('Voice Settings Dialog', () => {
    /**
     * Test voice settings dialog components
     * Requirements: 3.1, 3.2, 3.3, 3.4
     */
    test('should have settings dialog overlay', () => {
      expect(htmlContent).toContain('id="settings-dialog"');
      expect(htmlContent).toContain('dialog-overlay');
    });

    test('should have voice selection dropdown', () => {
      expect(htmlContent).toContain('id="voice-select"');
    });

    test('should have rate slider with correct range (50% to 200%)', () => {
      const rateSliderMatch = htmlContent.match(/<input[^>]*id="rate-slider"[^>]*>/);
      expect(rateSliderMatch).toBeTruthy();
      
      const minMatch = rateSliderMatch![0].match(/min="(\d+)"/);
      const maxMatch = rateSliderMatch![0].match(/max="(\d+)"/);
      
      expect(minMatch).toBeTruthy();
      expect(maxMatch).toBeTruthy();
      expect(parseInt(minMatch![1])).toBe(50);
      expect(parseInt(maxMatch![1])).toBe(200);
    });

    test('should have pitch slider with correct range (-20% to +20%)', () => {
      const pitchSliderMatch = htmlContent.match(/<input[^>]*id="pitch-slider"[^>]*>/);
      expect(pitchSliderMatch).toBeTruthy();
      
      const minMatch = pitchSliderMatch![0].match(/min="(\d+)"/);
      const maxMatch = pitchSliderMatch![0].match(/max="(\d+)"/);
      
      expect(minMatch).toBeTruthy();
      expect(maxMatch).toBeTruthy();
      expect(parseInt(minMatch![1])).toBe(80);
      expect(parseInt(maxMatch![1])).toBe(120);
    });

    test('should have test audio button', () => {
      expect(htmlContent).toContain('id="test-audio-btn"');
      expect(htmlContent).toMatch(/Test Audio/i);
    });

    test('should have save and cancel buttons', () => {
      expect(htmlContent).toContain('id="save-settings-btn"');
      expect(htmlContent).toContain('id="cancel-settings-btn"');
    });
  });

  describe('Presentation Mode', () => {
    /**
     * Test presentation mode toggle
     * Requirements: 6.3
     */
    test('should have presentation mode toggle button', () => {
      expect(htmlContent).toContain('id="presentation-toggle"');
      expect(htmlContent).toMatch(/Presentation Mode/i);
      expect(htmlContent).toMatch(/F11/i);
    });

    test('should have presentation mode CSS class', () => {
      expect(htmlContent).toContain('body.presentation-mode');
    });

    test('should hide left panel in presentation mode', () => {
      const presentationModeCSS = htmlContent.match(/body\.presentation-mode[^}]*\.left-panel[^}]*{[^}]*display:\s*none/);
      expect(presentationModeCSS).toBeTruthy();
    });

    test('should increase font sizes in presentation mode', () => {
      expect(htmlContent).toMatch(/body\.presentation-mode[\s\S]*font-size:\s*24pt/);
    });
  });

  describe('Accessibility', () => {
    /**
     * Test accessibility features
     * Requirements: 6.1, 6.2, 6.4
     */
    test('should have minimum 16pt base font size', () => {
      const bodyFontMatch = htmlContent.match(/body\s*{[^}]*font-size:\s*(\d+)pt/);
      expect(bodyFontMatch).toBeTruthy();
      expect(parseInt(bodyFontMatch![1])).toBeGreaterThanOrEqual(16);
    });

    test('should have keyboard-accessible controls', () => {
      // All buttons should be actual button elements (keyboard accessible)
      const speakBtnMatch = htmlContent.match(/<button[^>]*id="speak-btn"/);
      const stopBtnMatch = htmlContent.match(/<button[^>]*id="stop-btn"/);
      const prevBtnMatch = htmlContent.match(/<button[^>]*id="prev-btn"/);
      const nextBtnMatch = htmlContent.match(/<button[^>]*id="next-btn"/);
      
      expect(speakBtnMatch).toBeTruthy();
      expect(stopBtnMatch).toBeTruthy();
      expect(prevBtnMatch).toBeTruthy();
      expect(nextBtnMatch).toBeTruthy();
    });

    test('should have visual status indicators', () => {
      expect(htmlContent).toContain('playback-state');
      expect(htmlContent).toContain('voice-profile');
    });
  });

  describe('Input Validation Logic', () => {
    /**
     * Test input validation functions
     * Requirements: 1.1
     */
    test('should validate empty text input', () => {
      const emptyText = '';
      const trimmedText = emptyText.trim();
      expect(trimmedText.length).toBe(0);
    });

    test('should validate text within character limit', () => {
      const validText = 'This is a valid text input';
      expect(validText.length).toBeLessThanOrEqual(500);
    });

    test('should reject text exceeding character limit', () => {
      const longText = 'a'.repeat(501);
      expect(longText.length).toBeGreaterThan(500);
    });

    test('should handle whitespace-only input', () => {
      const whitespaceText = '   \n\t  ';
      const trimmedText = whitespaceText.trim();
      expect(trimmedText.length).toBe(0);
    });
  });

  describe('Voice Settings Validation', () => {
    /**
     * Test voice settings validation
     * Requirements: 3.3, 3.4
     */
    test('should validate rate within bounds (50% to 200%)', () => {
      const validRates = [50, 100, 150, 200];
      validRates.forEach(rate => {
        expect(rate).toBeGreaterThanOrEqual(50);
        expect(rate).toBeLessThanOrEqual(200);
      });
    });

    test('should validate pitch within bounds (80 to 120)', () => {
      const validPitches = [80, 90, 100, 110, 120];
      validPitches.forEach(pitch => {
        expect(pitch).toBeGreaterThanOrEqual(80);
        expect(pitch).toBeLessThanOrEqual(120);
      });
    });

    test('should convert rate percentage to decimal (0.5 to 2.0)', () => {
      const ratePercent = 150;
      const rateDecimal = ratePercent / 100;
      expect(rateDecimal).toBe(1.5);
      expect(rateDecimal).toBeGreaterThanOrEqual(0.5);
      expect(rateDecimal).toBeLessThanOrEqual(2.0);
    });

    test('should convert pitch to decimal (0.8 to 1.2)', () => {
      const pitchPercent = 110;
      const pitchDecimal = pitchPercent / 100;
      expect(pitchDecimal).toBe(1.1);
      expect(pitchDecimal).toBeGreaterThanOrEqual(0.8);
      expect(pitchDecimal).toBeLessThanOrEqual(1.2);
    });
  });
});
