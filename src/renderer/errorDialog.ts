/**
 * Error Dialog Component
 * Displays user-friendly error messages with actionable suggestions
 */

import { UserFriendlyError } from '../shared/errorHandler';

/**
 * Error Dialog Manager
 */
export class ErrorDialog {
  private dialogElement: HTMLElement | null = null;
  private overlayElement: HTMLElement | null = null;

  /**
   * Show error dialog
   */
  show(error: UserFriendlyError): void {
    // Create overlay if it doesn't exist
    if (!this.overlayElement) {
      this.createOverlay();
    }

    // Create dialog if it doesn't exist
    if (!this.dialogElement) {
      this.createDialog();
    }

    // Populate dialog with error information
    this.populateDialog(error);

    // Show overlay and dialog
    if (this.overlayElement) {
      this.overlayElement.style.display = 'flex';
    }
    if (this.dialogElement) {
      this.dialogElement.style.display = 'block';
    }
  }

  /**
   * Hide error dialog
   */
  hide(): void {
    if (this.overlayElement) {
      this.overlayElement.style.display = 'none';
    }
    if (this.dialogElement) {
      this.dialogElement.style.display = 'none';
    }
  }

  /**
   * Create overlay element
   */
  private createOverlay(): void {
    this.overlayElement = document.createElement('div');
    this.overlayElement.id = 'error-dialog-overlay';
    this.overlayElement.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background-color: rgba(0, 0, 0, 0.5);
      display: none;
      justify-content: center;
      align-items: center;
      z-index: 10000;
    `;

    // Close on overlay click
    this.overlayElement.addEventListener('click', (e) => {
      if (e.target === this.overlayElement) {
        this.hide();
      }
    });

    document.body.appendChild(this.overlayElement);
  }

  /**
   * Create dialog element
   */
  private createDialog(): void {
    this.dialogElement = document.createElement('div');
    this.dialogElement.id = 'error-dialog';
    this.dialogElement.style.cssText = `
      background-color: white;
      border-radius: 8px;
      padding: 24px;
      max-width: 600px;
      width: 90%;
      max-height: 80vh;
      overflow-y: auto;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
      display: none;
    `;

    this.dialogElement.innerHTML = `
      <div id="error-dialog-content">
        <div id="error-dialog-header" style="margin-bottom: 16px;">
          <h2 id="error-dialog-title" style="margin: 0; font-size: 24px; color: #d32f2f;"></h2>
        </div>
        <div id="error-dialog-body">
          <p id="error-dialog-message" style="font-size: 16px; line-height: 1.5; margin-bottom: 16px;"></p>
          <div id="error-dialog-suggestions" style="margin-bottom: 16px;">
            <h3 style="font-size: 18px; margin-bottom: 8px;">What you can do:</h3>
            <ul id="error-dialog-suggestions-list" style="font-size: 16px; line-height: 1.6; padding-left: 24px;"></ul>
          </div>
          <details id="error-dialog-details" style="margin-bottom: 16px;">
            <summary style="cursor: pointer; font-size: 16px; font-weight: bold; margin-bottom: 8px;">Technical Details</summary>
            <pre id="error-dialog-technical" style="background-color: #f5f5f5; padding: 12px; border-radius: 4px; overflow-x: auto; font-size: 14px; white-space: pre-wrap; word-wrap: break-word;"></pre>
          </details>
        </div>
        <div id="error-dialog-footer" style="display: flex; gap: 12px; justify-content: flex-end;">
          <button id="error-dialog-copy-btn" style="padding: 10px 20px; font-size: 16px; border: 1px solid #ccc; background-color: white; border-radius: 4px; cursor: pointer;">
            Copy Error Details
          </button>
          <button id="error-dialog-retry-btn" style="padding: 10px 20px; font-size: 16px; border: none; background-color: #1976d2; color: white; border-radius: 4px; cursor: pointer; display: none;">
            Retry
          </button>
          <button id="error-dialog-close-btn" style="padding: 10px 20px; font-size: 16px; border: none; background-color: #1976d2; color: white; border-radius: 4px; cursor: pointer;">
            Close
          </button>
        </div>
      </div>
    `;

    // Add event listeners
    const closeBtn = this.dialogElement.querySelector('#error-dialog-close-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.hide());
    }

    const copyBtn = this.dialogElement.querySelector('#error-dialog-copy-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => this.copyErrorDetails());
    }

    if (this.overlayElement) {
      this.overlayElement.appendChild(this.dialogElement);
    }
  }

  /**
   * Populate dialog with error information
   */
  private populateDialog(error: UserFriendlyError): void {
    if (!this.dialogElement) return;

    // Set title
    const titleElement = this.dialogElement.querySelector('#error-dialog-title');
    if (titleElement) {
      titleElement.textContent = error.title;
    }

    // Set message
    const messageElement = this.dialogElement.querySelector('#error-dialog-message');
    if (messageElement) {
      messageElement.textContent = error.message;
    }

    // Set suggestions
    const suggestionsList = this.dialogElement.querySelector('#error-dialog-suggestions-list');
    if (suggestionsList) {
      suggestionsList.innerHTML = '';
      error.suggestions.forEach(suggestion => {
        const li = document.createElement('li');
        li.textContent = suggestion;
        li.style.marginBottom = '4px';
        suggestionsList.appendChild(li);
      });
    }

    // Set technical details
    const technicalElement = this.dialogElement.querySelector('#error-dialog-technical');
    if (technicalElement) {
      technicalElement.textContent = error.technicalDetails;
    }

    // Show/hide retry button based on canRetry
    const retryBtn = this.dialogElement.querySelector('#error-dialog-retry-btn') as HTMLElement;
    if (retryBtn) {
      retryBtn.style.display = error.canRetry ? 'block' : 'none';
    }

    // Store error for copying
    (this.dialogElement as any)._currentError = error;
  }

  /**
   * Copy error details to clipboard
   */
  private copyErrorDetails(): void {
    if (!this.dialogElement) return;

    const error = (this.dialogElement as any)._currentError as UserFriendlyError;
    if (!error) return;

    const errorText = `
Error: ${error.title}

Message: ${error.message}

Category: ${error.category}
Severity: ${error.severity}

Suggestions:
${error.suggestions.map((s, i) => `${i + 1}. ${s}`).join('\n')}

Technical Details:
${error.technicalDetails}
    `.trim();

    // Copy to clipboard
    if (navigator.clipboard) {
      navigator.clipboard.writeText(errorText).then(() => {
        // Show feedback
        const copyBtn = this.dialogElement?.querySelector('#error-dialog-copy-btn');
        if (copyBtn) {
          const originalText = copyBtn.textContent;
          copyBtn.textContent = 'Copied!';
          setTimeout(() => {
            copyBtn.textContent = originalText;
          }, 2000);
        }
      }).catch(err => {
        console.error('Failed to copy to clipboard:', err);
      });
    } else {
      // Fallback for older browsers
      const textarea = document.createElement('textarea');
      textarea.value = errorText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        const copyBtn = this.dialogElement?.querySelector('#error-dialog-copy-btn');
        if (copyBtn) {
          const originalText = copyBtn.textContent;
          copyBtn.textContent = 'Copied!';
          setTimeout(() => {
            copyBtn.textContent = originalText;
          }, 2000);
        }
      } catch (err) {
        console.error('Failed to copy to clipboard:', err);
      }
      document.body.removeChild(textarea);
    }
  }

  /**
   * Set retry callback
   */
  setRetryCallback(callback: () => void): void {
    if (!this.dialogElement) return;

    const retryBtn = this.dialogElement.querySelector('#error-dialog-retry-btn');
    if (retryBtn) {
      // Remove old listeners
      const newRetryBtn = retryBtn.cloneNode(true);
      retryBtn.parentNode?.replaceChild(newRetryBtn, retryBtn);

      // Add new listener
      newRetryBtn.addEventListener('click', () => {
        this.hide();
        callback();
      });
    }
  }
}

// Singleton instance
let errorDialogInstance: ErrorDialog | null = null;

/**
 * Get error dialog instance
 */
export function getErrorDialog(): ErrorDialog {
  if (!errorDialogInstance) {
    errorDialogInstance = new ErrorDialog();
  }
  return errorDialogInstance;
}
