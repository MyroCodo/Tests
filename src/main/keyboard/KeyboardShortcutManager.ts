/**
 * Keyboard Shortcut Manager
 * Manages global keyboard shortcuts using Electron's globalShortcut API
 */

import { globalShortcut } from 'electron';

export type ShortcutAction = 'speak' | 'stop' | 'next' | 'previous' | 'togglePresentationMode';

export interface ShortcutHandler {
  action: ShortcutAction;
  shortcut: string;
  handler: () => void;
}

export class KeyboardShortcutManager {
  private registeredShortcuts: Map<ShortcutAction, ShortcutHandler>;

  constructor() {
    this.registeredShortcuts = new Map();
  }

  /**
   * Register a keyboard shortcut with an action handler
   * @param action - The action identifier
   * @param shortcut - The keyboard shortcut (e.g., 'CommandOrControl+Enter')
   * @param handler - The function to execute when the shortcut is triggered
   * @throws Error if shortcut is invalid or conflicts with existing shortcut
   */
  register(action: ShortcutAction, shortcut: string, handler: () => void): void {
    // Validate shortcut format
    if (!this.isValidShortcut(shortcut)) {
      throw new Error(`Invalid shortcut format: ${shortcut}`);
    }

    // Check if this exact shortcut is already registered by another action
    const existingAction = this.findActionByShortcut(shortcut);
    if (existingAction && existingAction !== action) {
      throw new Error(`Shortcut ${shortcut} is already registered for action: ${existingAction}`);
    }

    // Unregister existing shortcut for this action if any
    if (this.registeredShortcuts.has(action)) {
      this.unregister(action);
    }

    // Register with Electron's globalShortcut API
    const success = globalShortcut.register(shortcut, handler);
    
    if (!success) {
      throw new Error(`Failed to register shortcut: ${shortcut}. It may be in use by another application.`);
    }

    // Store the registration
    this.registeredShortcuts.set(action, { action, shortcut, handler });
  }

  /**
   * Unregister a keyboard shortcut by action
   * @param action - The action identifier to unregister
   */
  unregister(action: ShortcutAction): void {
    const registration = this.registeredShortcuts.get(action);
    
    if (registration) {
      globalShortcut.unregister(registration.shortcut);
      this.registeredShortcuts.delete(action);
    }
  }

  /**
   * Update an existing shortcut to a new key combination
   * @param action - The action to update
   * @param newShortcut - The new keyboard shortcut
   */
  updateShortcut(action: ShortcutAction, newShortcut: string): void {
    const registration = this.registeredShortcuts.get(action);
    
    if (!registration) {
      throw new Error(`No shortcut registered for action: ${action}`);
    }

    // Re-register with the new shortcut
    this.register(action, newShortcut, registration.handler);
  }

  /**
   * Unregister all shortcuts
   */
  unregisterAll(): void {
    globalShortcut.unregisterAll();
    this.registeredShortcuts.clear();
  }

  /**
   * Get the shortcut string for a given action
   * @param action - The action to query
   * @returns The shortcut string or undefined if not registered
   */
  getShortcut(action: ShortcutAction): string | undefined {
    return this.registeredShortcuts.get(action)?.shortcut;
  }

  /**
   * Check if a shortcut is registered
   * @param action - The action to check
   * @returns True if the action has a registered shortcut
   */
  isRegistered(action: ShortcutAction): boolean {
    return this.registeredShortcuts.has(action);
  }

  /**
   * Validate shortcut format
   * @param shortcut - The shortcut string to validate
   * @returns True if valid
   */
  private isValidShortcut(shortcut: string): boolean {
    if (!shortcut || typeof shortcut !== 'string') {
      return false;
    }

    // Basic validation: should contain at least one character
    // Electron accepts formats like: 'CommandOrControl+X', 'Alt+Shift+Z', 'F11', etc.
    // Allow alphanumeric, special keys, modifiers, and punctuation like '.'
    const validPattern = /^([A-Za-z0-9]|[+.]|CommandOrControl|Command|Control|Ctrl|Alt|Option|AltGr|Shift|Super|Meta)+$/;
    return validPattern.test(shortcut.replace(/\s/g, ''));
  }

  /**
   * Find which action is using a specific shortcut
   * @param shortcut - The shortcut to search for
   * @returns The action using this shortcut, or undefined
   */
  private findActionByShortcut(shortcut: string): ShortcutAction | undefined {
    for (const [action, registration] of this.registeredShortcuts.entries()) {
      if (registration.shortcut === shortcut) {
        return action;
      }
    }
    return undefined;
  }
}
