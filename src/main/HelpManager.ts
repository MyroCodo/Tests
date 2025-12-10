/**
 * Help Manager
 * Manages help windows and dialogs
 */

import { BrowserWindow, dialog } from 'electron';
import * as path from 'path';

export class HelpManager {
  private helpWindow: BrowserWindow | null = null;

  /**
   * Show the help documentation window
   */
  public async showDocumentation(): Promise<void> {
    // If help window already exists, focus it
    if (this.helpWindow && !this.helpWindow.isDestroyed()) {
      this.helpWindow.focus();
      return;
    }

    // Create new help window
    this.helpWindow = new BrowserWindow({
      width: 1200,
      height: 800,
      title: 'Help - Emergency TTS Presenter',
      webPreferences: {
        nodeIntegration: true,
        contextIsolation: false
      }
    });

    // Load the help HTML
    await this.helpWindow.loadFile(path.join(__dirname, '../renderer/help.html'));

    // Clean up reference when closed
    this.helpWindow.on('closed', () => {
      this.helpWindow = null;
    });
  }

  /**
   * Show keyboard shortcuts dialog
   */
  public showKeyboardShortcuts(parentWindow: BrowserWindow | null): void {
    const isMac = process.platform === 'darwin';
    const cmdKey = isMac ? 'Cmd' : 'Ctrl';

    const message = `
GLOBAL SHORTCUTS:
• ${cmdKey}+Enter - Speak current text/block
• ${cmdKey}+. - Stop playback
• ${cmdKey}+Up - Previous script block
• ${cmdKey}+Down - Next script block
• F11 - Toggle presentation mode
• F1 - Show help

FILE MENU:
• ${cmdKey}+N - New script
• ${cmdKey}+O - Open script
• ${cmdKey}+S - Save script
• ${cmdKey}+Shift+S - Save script as

EDIT MENU:
• ${cmdKey}+Z - Undo
• ${cmdKey}+${isMac ? 'Shift+Z' : 'Y'} - Redo
• ${cmdKey}+X - Cut
• ${cmdKey}+C - Copy
• ${cmdKey}+V - Paste
• ${cmdKey}+A - Select all

VIEW MENU:
• ${cmdKey}+R - Reload
• ${cmdKey}+${isMac ? 'Option+I' : 'Shift+I'} - Toggle developer tools
• ${cmdKey}++ - Zoom in
• ${cmdKey}+- - Zoom out
• ${cmdKey}+0 - Reset zoom
    `.trim();

    dialog.showMessageBox(parentWindow || undefined as any, {
      type: 'info',
      title: 'Keyboard Shortcuts',
      message: 'Keyboard Shortcuts Reference',
      detail: message,
      buttons: ['OK']
    });
  }

  /**
   * Show about dialog
   */
  public showAbout(parentWindow: BrowserWindow | null): void {
    const version = require('../../package.json').version || '1.0.0';

    dialog.showMessageBox(parentWindow || undefined as any, {
      type: 'info',
      title: 'About Emergency TTS Presenter',
      message: 'Emergency TTS Presenter',
      detail: `
Version: ${version}

An emergency text-to-speech presentation solution for presenters who have lost the ability to speak.

Features:
• Real-time text-to-speech conversion
• AWS Polly and local TTS support
• Script management and navigation
• Keyboard-driven interface
• Presentation mode
• Audio caching for offline use

Copyright © 2024
Licensed under MIT License
      `.trim(),
      buttons: ['OK']
    });
  }

  /**
   * Clean up resources
   */
  public dispose(): void {
    if (this.helpWindow && !this.helpWindow.isDestroyed()) {
      this.helpWindow.close();
      this.helpWindow = null;
    }
  }
}
