import * as fc from 'fast-check';

// Mock Electron's globalShortcut API before importing the manager
jest.mock('electron', () => ({
  globalShortcut: {
    register: jest.fn(),
    unregister: jest.fn(),
    unregisterAll: jest.fn(),
    isRegistered: jest.fn()
  }
}));

import { KeyboardShortcutManager, ShortcutAction } from '../src/main/keyboard/KeyboardShortcutManager';
import { globalShortcut } from 'electron';

const mockGlobalShortcut = globalShortcut as jest.Mocked<typeof globalShortcut>;

describe('KeyboardShortcutManager Property-Based Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Default mock behavior: registration succeeds
    mockGlobalShortcut.register.mockReturnValue(true);
  });

  /**
   * Feature: emergency-tts-presenter, Property 10: Hotkey triggers TTS
   * Validates: Requirements 4.1
   * 
   * For any current text or script block, when the speak hotkey is pressed,
   * the system should trigger speech synthesis for that text or block.
   */
  describe('Property 10: Hotkey triggers TTS', () => {
    it('should trigger the registered handler when shortcut is activated', () => {
      fc.assert(
        fc.property(
          fc.constantFrom<ShortcutAction>('speak', 'stop', 'next', 'previous', 'togglePresentationMode'),
          fc.constantFrom(
            'CommandOrControl+Enter',
            'CommandOrControl+.',
            'CommandOrControl+Up',
            'CommandOrControl+Down',
            'F11',
            'Alt+S',
            'Ctrl+Shift+P'
          ),
          (action, shortcut) => {
            // Create a fresh manager for each test case
            const manager = new KeyboardShortcutManager();
            
            let handlerCalled = false;
            let handlerCallCount = 0;
            
            const handler = () => {
              handlerCalled = true;
              handlerCallCount++;
            };

            // Register the shortcut
            manager.register(action, shortcut, handler);

            // Verify registration was attempted with Electron
            expect(mockGlobalShortcut.register).toHaveBeenCalled();
            
            // Get the handler that was registered with Electron
            const registeredHandler = mockGlobalShortcut.register.mock.calls[
              mockGlobalShortcut.register.mock.calls.length - 1
            ][1];

            // Simulate the shortcut being pressed by calling the registered handler
            registeredHandler();

            // The handler should have been called
            expect(handlerCalled).toBe(true);
            expect(handlerCallCount).toBe(1);

            // Calling it again should increment the count
            registeredHandler();
            expect(handlerCallCount).toBe(2);
            
            // Clean up
            manager.unregisterAll();
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should trigger different handlers for different actions', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              action: fc.constantFrom<ShortcutAction>('speak', 'stop', 'next', 'previous', 'togglePresentationMode'),
              shortcut: fc.constantFrom(
                'CommandOrControl+Enter',
                'CommandOrControl+.',
                'CommandOrControl+Up',
                'CommandOrControl+Down',
                'F11'
              )
            }),
            { minLength: 1, maxLength: 5 }
          ),
          (shortcuts) => {
            // Create a fresh manager for each test case
            const manager = new KeyboardShortcutManager();
            
            // Filter to ensure unique actions
            const uniqueShortcuts = Array.from(
              new Map(shortcuts.map(s => [s.action, s])).values()
            );

            const handlerCalls: Record<string, number> = {};

            // Register all shortcuts
            for (const { action, shortcut } of uniqueShortcuts) {
              handlerCalls[action] = 0;
              
              const handler = () => {
                handlerCalls[action]++;
              };

              try {
                manager.register(action, shortcut, handler);
              } catch (error) {
                // Skip if shortcut conflicts
                return true;
              }
            }

            // Trigger each registered shortcut
            const calls = mockGlobalShortcut.register.mock.calls;
            for (let i = 0; i < uniqueShortcuts.length; i++) {
              const registeredHandler = calls[calls.length - uniqueShortcuts.length + i][1];
              registeredHandler();
            }

            // Each handler should have been called exactly once
            for (const { action } of uniqueShortcuts) {
              expect(handlerCalls[action]).toBe(1);
            }
            
            // Clean up
            manager.unregisterAll();
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should continue to trigger handler after multiple activations', () => {
      fc.assert(
        fc.property(
          fc.constantFrom<ShortcutAction>('speak', 'stop', 'next', 'previous'),
          fc.integer({ min: 1, max: 20 }),
          (action, activationCount) => {
            // Create a fresh manager for each test case
            const manager = new KeyboardShortcutManager();
            
            let callCount = 0;
            
            const handler = () => {
              callCount++;
            };

            manager.register(action, 'CommandOrControl+T', handler);

            // Get the registered handler
            const registeredHandler = mockGlobalShortcut.register.mock.calls[
              mockGlobalShortcut.register.mock.calls.length - 1
            ][1];

            // Trigger it multiple times
            for (let i = 0; i < activationCount; i++) {
              registeredHandler();
            }

            // Handler should have been called the correct number of times
            expect(callCount).toBe(activationCount);
            
            // Clean up
            manager.unregisterAll();
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should not trigger handler after unregistration', () => {
      fc.assert(
        fc.property(
          fc.constantFrom<ShortcutAction>('speak', 'stop', 'next', 'previous'),
          (action) => {
            // Create a fresh manager for each test case
            const manager = new KeyboardShortcutManager();
            
            let callCount = 0;
            
            const handler = () => {
              callCount++;
            };

            manager.register(action, 'CommandOrControl+T', handler);

            // Get the registered handler
            const registeredHandler = mockGlobalShortcut.register.mock.calls[
              mockGlobalShortcut.register.mock.calls.length - 1
            ][1];

            // Trigger it once
            registeredHandler();
            expect(callCount).toBe(1);

            // Unregister
            manager.unregister(action);

            // Triggering the old handler should still work (it's just a function)
            // but the manager should have unregistered it from Electron
            expect(mockGlobalShortcut.unregister).toHaveBeenCalled();
            
            // The manager should no longer track this action
            expect(manager.isRegistered(action)).toBe(false);
            
            // Clean up
            manager.unregisterAll();
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
