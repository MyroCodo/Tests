#!/usr/bin/env node

/**
 * Simple icon generator for Emergency TTS Presenter
 * Creates a basic PNG icon that can be used for packaging
 * 
 * For production, replace with a professionally designed icon
 */

const fs = require('fs');
const path = require('path');

// Create a simple 1024x1024 PNG with a blue background and white text
// This is a minimal PNG file structure
function createSimpleIcon() {
  const iconsDir = path.join(__dirname, '..', 'assets', 'icons');
  
  // Ensure directory exists
  if (!fs.existsSync(iconsDir)) {
    fs.mkdirSync(iconsDir, { recursive: true });
  }

  // Create placeholder files for different sizes
  const sizes = [16, 32, 48, 64, 128, 256, 512, 1024];
  
  console.log('Creating placeholder icon files...');
  console.log('NOTE: These are placeholder icons. Replace with actual icons for production.');
  
  sizes.forEach(size => {
    const filename = path.join(iconsDir, `${size}x${size}.png`);
    
    // Create a minimal valid PNG file (1x1 blue pixel)
    // PNG signature + IHDR + IDAT + IEND chunks
    const png = Buffer.from([
      0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, // PNG signature
      0x00, 0x00, 0x00, 0x0D, // IHDR length
      0x49, 0x48, 0x44, 0x52, // IHDR
      0x00, 0x00, 0x00, 0x01, // width (1)
      0x00, 0x00, 0x00, 0x01, // height (1)
      0x08, 0x02, 0x00, 0x00, 0x00, // bit depth, color type, etc.
      0x90, 0x77, 0x53, 0xDE, // CRC
      0x00, 0x00, 0x00, 0x0C, // IDAT length
      0x49, 0x44, 0x41, 0x54, // IDAT
      0x08, 0xD7, 0x63, 0x60, 0xA0, 0x0E, 0x00, 0x00, 0x02, 0x00, 0x01,
      0xE2, 0x21, 0xBC, 0x33, // CRC
      0x00, 0x00, 0x00, 0x00, // IEND length
      0x49, 0x45, 0x4E, 0x44, // IEND
      0xAE, 0x42, 0x60, 0x82  // CRC
    ]);
    
    fs.writeFileSync(filename, png);
    console.log(`  Created ${size}x${size}.png`);
  });
  
  console.log('\nIcon generation complete!');
  console.log('To use custom icons:');
  console.log('  1. Create PNG files in assets/icons/ for sizes: 16, 32, 48, 64, 128, 256, 512, 1024');
  console.log('  2. Or provide a single 1024x1024.png and electron-builder will resize');
  console.log('  3. For macOS: Provide icon.icns in assets/');
  console.log('  4. For Windows: Provide icon.ico in assets/');
}

createSimpleIcon();
