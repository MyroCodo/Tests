import { KeyboardShortcutManager, ShortcutAction } from '../src/main/keyboard/KeyboardShortcutManager';
import { DEFAULT_SHORTCUTS, registerDefaultShortcuts, getDefaultShortcut } from '../src/main/keyboard/DefaultShortcuts';

// Mock Electron's globalShortcut API
jest.mock('electron', () => ({
  globalShortcut: {
    register: jest.fn(),
    unregister: jest.fn(),
    unregisterAll: jest.fn(),
    isRegistered: jest.fn()
  }
}));

import { globalShortcut } from 'electron';

const mockGlobalShortcut = globalShortcut as jest.Mocked<typeof globalShortcut>;

describe('KeyboardShortcutManager Unit Tests', () => {
  let manager: KeyboardShortcutManager;

  beforeEach(() => {
    manager = new KeyboardShortcutManager();
    jest.clearAllMocks();
    // Default mock behavior: registration succeeds
    mockGlobalShortcut.register.mockReturnValue(true);
  });

  afterEach(() => {
    manager.unregisterAll();
  });

  describe('Shortcut Registration', () => {
    it('should register a valid shortcut', () => {
      const handler = jest.fn();
      
      manager.register('speak', 'CommandOrControl+Enter', handler);

      expect(mockGlobalShortcut.register).toHaveBeenCalledWith('CommandOrControl+Enter', handler);
      expect(manager.isRegistered('speak')).toBe(true);
      expect(manager.getShortcut('speak')).toBe('CommandOrControl+Enter');
    });

    it('should register multiple different shortcuts', () => {
      const speakHandler = jest.fn();
      const stopHandler = jest.fn();

      manager.register('speak', 'CommandOrControl+Enter', speakHandler);
      manager.register('stop', 'CommandOrControl+.', stopHandler);

      expect(manager.isRegistered('speak')).toBe(true);
      expect(manager.isRegistered('stop')).toBe(true);
      expect(manager.getShortcut('speak')).toBe('CommandOrControl+Enter');
      expect(manager.getShortcut('stop')).toBe('CommandOrControl+.');
    });

    it('should throw error for invalid shortcut format', () => {
      const handler = jest.fn();

      expect(() => manager.register('speak', '', handler)).toThrow('Invalid shortcut format');
      expect(() => manager.register('speak', '   ', handler)).toThrow('Invalid shortcut format');
      expect(() => manager.register('speak', 'Invalid@Key', handler)).toThrow('Invalid shortcut format');
    });

    it('should throw error when registration fails in Electron', () => {
      mockGlobalShortcut.register.mockReturnValue(false);
      const handler = jest.fn();

      expect(() => manager.register('speak', 'CommandOrControl+Enter', handler)).toThrow(
        'Failed to register shortcut'
      );
    });

    it('should accept various valid shortcut formats', () => {
      const handler = jest.fn();

      expect(() => manager.register('speak', 'F11', handler)).not.toThrow();
      manager.unregister('speak');

      expect(() => manager.register('speak', 'CommandOrControl+Shift+P', handler)).not.toThrow();
      manager.unregister('speak');

      expect(() => manager.register('speak', 'Alt+S', handler)).not.toThrow();
      manager.unregister('speak');

      expect(() => manager.register('speak', 'Ctrl+Enter', handler)).not.toThrow();
    });
  });

  describe('Shortcut Unregistration', () => {
    it('should unregister an existing shortcut', () => {
      const handler = jest.fn();
      manager.register('speak', 'CommandOrControl+Enter', handler);

      manager.unregister('speak');

      expect(mockGlobalShortcut.unregister).toHaveBeenCalledWith('CommandOrControl+Enter');
      expect(manager.isRegistered('speak')).toBe(false);
      expect(manager.getShortcut('speak')).toBeUndefined();
    });

    it('should not throw when unregistering non-existent shortcut', () => {
      expect(() => manager.unregister('speak')).not.toThrow();
    });

    it('should unregister all shortcuts', () => {
      const handler = jest.fn();
      manager.register('speak', 'CommandOrControl+Enter', handler);
      manager.register('stop', 'CommandOrControl+.', handler);

      manager.unregisterAll();

      expect(mockGlobalShortcut.unregisterAll).toHaveBeenCalled();
      expect(manager.isRegistered('speak')).toBe(false);
      expect(manager.isRegistered('stop')).toBe(false);
    });
  });

  describe('Shortcut Conflict Detection', () => {
    it('should throw error when same shortcut is registered for different action', () => {
      const handler = jest.fn();
      manager.register('speak', 'CommandOrControl+Enter', handler);

      expect(() => manager.register('stop', 'CommandOrControl+Enter', handler)).toThrow(
        'Shortcut CommandOrControl+Enter is already registered for action: speak'
      );
    });

    it('should allow re-registering same action with different shortcut', () => {
      const handler = jest.fn();
      manager.register('speak', 'CommandOrControl+Enter', handler);

      expect(() => manager.register('speak', 'CommandOrControl+S', handler)).not.toThrow();
      expect(manager.getShortcut('speak')).toBe('CommandOrControl+S');
    });

    it('should allow re-registering same action with same shortcut', () => {
      const handler1 = jest.fn();
      const handler2 = jest.fn();
      
      manager.register('speak', 'CommandOrControl+Enter', handler1);
      
      expect(() => manager.register('speak', 'CommandOrControl+Enter', handler2)).not.toThrow();
      expect(manager.getShortcut('speak')).toBe('CommandOrControl+Enter');
    });
  });

  describe('Shortcut Update', () => {
    it('should update existing shortcut to new key combination', () => {
      const handler = jest.fn();
      manager.register('speak', 'CommandOrControl+Enter', handler);

      manager.updateShortcut('speak', 'CommandOrControl+S');

      expect(manager.getShortcut('speak')).toBe('CommandOrControl+S');
      expect(mockGlobalShortcut.unregister).toHaveBeenCalledWith('CommandOrControl+Enter');
      expect(mockGlobalShortcut.register).toHaveBeenCalledWith('CommandOrControl+S', handler);
    });

    it('should throw error when updating non-existent shortcut', () => {
      expect(() => manager.updateShortcut('speak', 'CommandOrControl+S')).toThrow(
        'No shortcut registered for action: speak'
      );
    });
  });

  describe('Custom Shortcut Validation', () => {
    it('should accept function keys', () => {
      const handler = jest.fn();
      
      for (let i = 1; i <= 12; i++) {
        expect(() => manager.register('speak', `F${i}`, handler)).not.toThrow();
        manager.unregister('speak');
      }
    });

    it('should accept modifier combinations', () => {
      const handler = jest.fn();
      const validShortcuts = [
        'CommandOrControl+A',
        'Alt+Shift+Z',
        'Ctrl+Alt+Delete',
        'Command+Option+P',
        'Shift+F5'
      ];

      for (const shortcut of validShortcuts) {
        expect(() => manager.register('speak', shortcut, handler)).not.toThrow();
        manager.unregister('speak');
      }
    });

    it('should accept alphanumeric keys', () => {
      const handler = jest.fn();
      
      expect(() => manager.register('speak', 'CommandOrControl+A', handler)).not.toThrow();
      manager.unregister('speak');
      
      expect(() => manager.register('speak', 'CommandOrControl+1', handler)).not.toThrow();
      manager.unregister('speak');
      
      expect(() => manager.register('speak', 'CommandOrControl+Z', handler)).not.toThrow();
    });

    it('should accept special characters like period', () => {
      const handler = jest.fn();
      
      expect(() => manager.register('speak', 'CommandOrControl+.', handler)).not.toThrow();
    });
  });

  describe('Query Methods', () => {
    it('should return correct shortcut for registered action', () => {
      const handler = jest.fn();
      manager.register('speak', 'CommandOrControl+Enter', handler);

      expect(manager.getShortcut('speak')).toBe('CommandOrControl+Enter');
    });

    it('should return undefined for unregistered action', () => {
      expect(manager.getShortcut('speak')).toBeUndefined();
    });

    it('should correctly report registration status', () => {
      const handler = jest.fn();
      
      expect(manager.isRegistered('speak')).toBe(false);
      
      manager.register('speak', 'CommandOrControl+Enter', handler);
      expect(manager.isRegistered('speak')).toBe(true);
      
      manager.unregister('speak');
      expect(manager.isRegistered('speak')).toBe(false);
    });
  });
});

describe('DefaultShortcuts', () => {
  describe('Default Shortcut Configuration', () => {
    it('should have default shortcuts for all actions', () => {
      expect(DEFAULT_SHORTCUTS.speak).toBe('CommandOrControl+Enter');
      expect(DEFAULT_SHORTCUTS.stop).toBe('CommandOrControl+.');
      expect(DEFAULT_SHORTCUTS.next).toBe('CommandOrControl+Down');
      expect(DEFAULT_SHORTCUTS.previous).toBe('CommandOrControl+Up');
      expect(DEFAULT_SHORTCUTS.togglePresentationMode).toBe('F11');
    });

    it('should return correct default shortcut for action', () => {
      expect(getDefaultShortcut('speak')).toBe('CommandOrControl+Enter');
      expect(getDefaultShortcut('stop')).toBe('CommandOrControl+.');
      expect(getDefaultShortcut('next')).toBe('CommandOrControl+Down');
      expect(getDefaultShortcut('previous')).toBe('CommandOrControl+Up');
      expect(getDefaultShortcut('togglePresentationMode')).toBe('F11');
    });
  });

  describe('Register Default Shortcuts', () => {
    let manager: KeyboardShortcutManager;

    beforeEach(() => {
      manager = new KeyboardShortcutManager();
      jest.clearAllMocks();
      mockGlobalShortcut.register.mockReturnValue(true);
    });

    afterEach(() => {
      manager.unregisterAll();
    });

    it('should register all default shortcuts with provided handlers', () => {
      const handlers: Record<ShortcutAction, () => void> = {
        speak: jest.fn(),
        stop: jest.fn(),
        next: jest.fn(),
        previous: jest.fn(),
        togglePresentationMode: jest.fn()
      };

      registerDefaultShortcuts(manager, handlers);

      expect(manager.isRegistered('speak')).toBe(true);
      expect(manager.isRegistered('stop')).toBe(true);
      expect(manager.isRegistered('next')).toBe(true);
      expect(manager.isRegistered('previous')).toBe(true);
      expect(manager.isRegistered('togglePresentationMode')).toBe(true);
    });

    it('should skip actions without handlers', () => {
      const handlers: Partial<Record<ShortcutAction, () => void>> = {
        speak: jest.fn(),
        stop: jest.fn()
      };

      registerDefaultShortcuts(manager, handlers as Record<ShortcutAction, () => void>);

      expect(manager.isRegistered('speak')).toBe(true);
      expect(manager.isRegistered('stop')).toBe(true);
      expect(manager.isRegistered('next')).toBe(false);
      expect(manager.isRegistered('previous')).toBe(false);
      expect(manager.isRegistered('togglePresentationMode')).toBe(false);
    });

    it('should use correct default shortcuts', () => {
      const handlers: Record<ShortcutAction, () => void> = {
        speak: jest.fn(),
        stop: jest.fn(),
        next: jest.fn(),
        previous: jest.fn(),
        togglePresentationMode: jest.fn()
      };

      registerDefaultShortcuts(manager, handlers);

      expect(manager.getShortcut('speak')).toBe('CommandOrControl+Enter');
      expect(manager.getShortcut('stop')).toBe('CommandOrControl+.');
      expect(manager.getShortcut('next')).toBe('CommandOrControl+Down');
      expect(manager.getShortcut('previous')).toBe('CommandOrControl+Up');
      expect(manager.getShortcut('togglePresentationMode')).toBe('F11');
    });
  });
});
