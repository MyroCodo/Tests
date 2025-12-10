/**
 * Help system tests
 * Validates help documentation and HelpManager functionality
 */

import * as fs from 'fs';
import * as path from 'path';
import { HelpManager } from '../src/main/HelpManager';

describe('Help Documentation', () => {
  const helpDir = path.join(__dirname, '../src/shared/help');

  test('should have quickstart guide', () => {
    const quickstartPath = path.join(helpDir, 'quickstart.md');
    expect(fs.existsSync(quickstartPath)).toBe(true);
    
    const content = fs.readFileSync(quickstartPath, 'utf-8');
    expect(content).toContain('Quick Start Guide');
    expect(content).toContain('First Launch');
    expect(content).toContain('Basic Usage');
  });

  test('should have keyboard shortcuts reference', () => {
    const shortcutsPath = path.join(helpDir, 'shortcuts.md');
    expect(fs.existsSync(shortcutsPath)).toBe(true);
    
    const content = fs.readFileSync(shortcutsPath, 'utf-8');
    expect(content).toContain('Keyboard Shortcuts');
    expect(content).toContain('Ctrl+Enter');
    expect(content).toContain('Cmd+Enter');
  });

  test('should have troubleshooting guide', () => {
    const troubleshootingPath = path.join(helpDir, 'troubleshooting.md');
    expect(fs.existsSync(troubleshootingPath)).toBe(true);
    
    const content = fs.readFileSync(troubleshootingPath, 'utf-8');
    expect(content).toContain('Troubleshooting');
    expect(content).toContain('Audio Issues');
    expect(content).toContain('TTS Engine Issues');
  });

  test('should have FAQ', () => {
    const faqPath = path.join(helpDir, 'faq.md');
    expect(fs.existsSync(faqPath)).toBe(true);
    
    const content = fs.readFileSync(faqPath, 'utf-8');
    expect(content).toContain('FAQ');
    expect(content).toContain('What is Emergency TTS Presenter');
  });

  test('all documentation files should be valid markdown', () => {
    const files = ['quickstart.md', 'shortcuts.md', 'troubleshooting.md', 'faq.md'];
    
    files.forEach(file => {
      const filePath = path.join(helpDir, file);
      const content = fs.readFileSync(filePath, 'utf-8');
      
      // Basic markdown validation
      expect(content.length).toBeGreaterThan(100);
      expect(content).toMatch(/^#\s+/m); // Should have at least one heading
    });
  });
});

describe('HelpManager', () => {
  let helpManager: HelpManager;

  beforeEach(() => {
    helpManager = new HelpManager();
  });

  afterEach(() => {
    helpManager.dispose();
  });

  test('should create HelpManager instance', () => {
    expect(helpManager).toBeDefined();
    expect(helpManager).toBeInstanceOf(HelpManager);
  });

  test('should have showDocumentation method', () => {
    expect(typeof helpManager.showDocumentation).toBe('function');
  });

  test('should have showKeyboardShortcuts method', () => {
    expect(typeof helpManager.showKeyboardShortcuts).toBe('function');
  });

  test('should have showAbout method', () => {
    expect(typeof helpManager.showAbout).toBe('function');
  });

  test('should have dispose method', () => {
    expect(typeof helpManager.dispose).toBe('function');
  });

  test('dispose should not throw error', () => {
    expect(() => helpManager.dispose()).not.toThrow();
  });
});

describe('Help Content Requirements', () => {
  test('quickstart should cover requirement 7.5 - clear documentation', () => {
    const quickstartPath = path.join(__dirname, '../src/shared/help/quickstart.md');
    const content = fs.readFileSync(quickstartPath, 'utf-8');
    
    // Should explain basic usage
    expect(content).toContain('Speaking Quick Text');
    expect(content).toContain('Using a Script');
    expect(content).toContain('Adjusting Voice Settings');
    
    // Should explain presentation mode
    expect(content).toContain('Presentation Mode');
    
    // Should provide tips
    expect(content).toContain('Tips');
  });

  test('shortcuts should document all keyboard shortcuts', () => {
    const shortcutsPath = path.join(__dirname, '../src/shared/help/shortcuts.md');
    const content = fs.readFileSync(shortcutsPath, 'utf-8');
    
    // Should document speak shortcut (requirement 4.1)
    expect(content).toContain('Speak current text/block');
    
    // Should document stop shortcut (requirement 4.2)
    expect(content).toContain('Stop playback');
    
    // Should document navigation shortcuts (requirement 4.3)
    expect(content).toContain('Next script block');
    expect(content).toContain('Previous script block');
    
    // Should document presentation mode
    expect(content).toContain('presentation mode');
  });

  test('troubleshooting should cover common issues', () => {
    const troubleshootingPath = path.join(__dirname, '../src/shared/help/troubleshooting.md');
    const content = fs.readFileSync(troubleshootingPath, 'utf-8');
    
    // Should cover audio issues
    expect(content).toContain('No Sound');
    expect(content).toContain('Audio Not Playing');
    
    // Should cover TTS engine issues
    expect(content).toContain('AWS Polly');
    expect(content).toContain('Local TTS');
    
    // Should cover script issues
    expect(content).toContain('Script');
    
    // Should provide actionable solutions
    expect(content).toContain('Solution');
  });

  test('FAQ should answer common questions', () => {
    const faqPath = path.join(__dirname, '../src/shared/help/faq.md');
    const content = fs.readFileSync(faqPath, 'utf-8');
    
    // Should explain what the app is
    expect(content).toContain('What is Emergency TTS Presenter');
    
    // Should explain platform support
    expect(content).toContain('platforms');
    
    // Should explain internet requirements
    expect(content).toContain('internet');
    
    // Should explain AWS Polly
    expect(content).toContain('AWS Polly');
  });
});
