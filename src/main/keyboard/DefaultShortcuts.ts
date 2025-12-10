/**
 * Default keyboard shortcuts configuration
 */

import { KeyboardShortcutManager, ShortcutAction } from './KeyboardShortcutManager';

/**
 * Default shortcut mappings for the application
 */
export const DEFAULT_SHORTCUTS: Record<ShortcutAction, string> = {
  speak: 'CommandOrControl+Enter',
  stop: 'CommandOrControl+.',
  next: 'CommandOrControl+Down',
  previous: 'CommandOrControl+Up',
  togglePresentationMode: 'F11'
};

/**
 * Register all default shortcuts with the provided manager
 * @param manager - The KeyboardShortcutManager instance
 * @param handlers - Map of action handlers
 */
export function registerDefaultShortcuts(
  manager: KeyboardShortcutManager,
  handlers: Record<ShortcutAction, () => void>
): void {
  for (const [action, shortcut] of Object.entries(DEFAULT_SHORTCUTS)) {
    const handler = handlers[action as ShortcutAction];
    if (handler) {
      manager.register(action as ShortcutAction, shortcut, handler);
    }
  }
}

/**
 * Get the default shortcut for a specific action
 * @param action - The action to query
 * @returns The default shortcut string
 */
export function getDefaultShortcut(action: ShortcutAction): string {
  return DEFAULT_SHORTCUTS[action];
}
