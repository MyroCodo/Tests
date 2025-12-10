/**
 * Help viewer renderer process
 * Displays documentation content from markdown files
 */

import * as fs from 'fs';
import * as path from 'path';

// Simple markdown to HTML converter (basic implementation)
function markdownToHTML(markdown: string): string {
  let html = markdown;

  // Headers
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

  // Bold
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

  // Code blocks
  html = html.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');

  // Inline code
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Tables
  html = html.replace(/\|(.+)\|/g, (match, content) => {
    const cells = content.split('|').map((cell: string) => cell.trim());
    const cellTags = cells.map((cell: string) => `<td>${cell}</td>`).join('');
    return `<tr>${cellTags}</tr>`;
  });

  // Wrap tables
  html = html.replace(/(<tr>.*<\/tr>\s*)+/g, (match) => {
    // Check if first row is header (contains ---)
    const rows = match.split('</tr>');
    if (rows.length > 1 && rows[1].includes('---')) {
      // Remove separator row and mark first row as header
      const headerRow = rows[0].replace(/<td>/g, '<th>').replace(/<\/td>/g, '</th>') + '</tr>';
      const bodyRows = rows.slice(2).join('</tr>');
      return `<table><thead>${headerRow}</thead><tbody>${bodyRows}</tbody></table>`;
    }
    return `<table>${match}</table>`;
  });

  // Lists
  html = html.replace(/^\* (.+)$/gim, '<li>$1</li>');
  html = html.replace(/^\d+\. (.+)$/gim, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>\s*)+/g, '<ul>$&</ul>');

  // Paragraphs
  html = html.split('\n\n').map(para => {
    para = para.trim();
    if (!para) return '';
    if (para.startsWith('<h') || para.startsWith('<ul') || 
        para.startsWith('<ol') || para.startsWith('<pre') || 
        para.startsWith('<table')) {
      return para;
    }
    return `<p>${para}</p>`;
  }).join('\n');

  return html;
}

/**
 * Load and display a help page
 */
async function loadHelpPage(pageName: string): Promise<void> {
  const contentElement = document.getElementById('help-content');
  if (!contentElement) return;

  try {
    // Show loading state
    contentElement.innerHTML = '<div class="loading">Loading...</div>';

    // Determine the path to the help file
    const helpDir = path.join(__dirname, '../shared/help');
    const filePath = path.join(helpDir, `${pageName}.md`);

    // Read the markdown file
    const markdown = await fs.promises.readFile(filePath, 'utf-8');

    // Convert to HTML
    const html = markdownToHTML(markdown);

    // Display the content
    contentElement.innerHTML = html;

    // Scroll to top
    contentElement.scrollTop = 0;
  } catch (error) {
    console.error('Failed to load help page:', error);
    contentElement.innerHTML = `
      <div class="error">
        <strong>Error loading help content</strong>
        <p>Could not load the ${pageName} documentation. Please try again.</p>
      </div>
    `;
  }
}

/**
 * Initialize the help viewer
 */
function initializeHelpViewer(): void {
  // Set up navigation
  const navLinks = document.querySelectorAll('.help-nav a');
  
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      
      const target = e.target as HTMLAnchorElement;
      const pageName = target.dataset.page;
      
      if (!pageName) return;

      // Update active state
      navLinks.forEach(l => l.classList.remove('active'));
      target.classList.add('active');

      // Load the page
      loadHelpPage(pageName);
    });
  });

  // Load the initial page (quickstart)
  loadHelpPage('quickstart');
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeHelpViewer);
} else {
  initializeHelpViewer();
}
