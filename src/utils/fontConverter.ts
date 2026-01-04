import jsPDF from 'jspdf';

// Font conversion utility for jsPDF
export class FontConverter {
  private static instance: FontConverter;
  private fonts: Map<string, any> = new Map();

  static getInstance(): FontConverter {
    if (!FontConverter.instance) {
      FontConverter.instance = new FontConverter();
    }
    return FontConverter.instance;
  }

  // Convert TTF to jsPDF format
  async convertTTFToJS(fontPath: string, fontName: string): Promise<any> {
    try {
      // Read the font file
      const response = await fetch(fontPath);
      const fontBuffer = await response.arrayBuffer();
      
      // Convert to Uint8Array
      const fontData = new Uint8Array(fontBuffer);
      
      // Use jsPDF's built-in font conversion
      // Note: This is a simplified approach - full TTF conversion requires more complex processing
      
      return {
        fontName,
        fontData,
        type: 'ttf'
      };
    } catch (error) {
throw error;
    }
  }

  // Add font to jsPDF instance
  addFontToPDF(pdf: jsPDF, fontName: string, fontData: any): void {
    try {
      // For now, we'll use a fallback approach
      // The full TTF conversion requires more complex processing
// Store font data for later use
      this.fonts.set(fontName, fontData);
    } catch (error) {
}
  }

  // Get available fonts
  getAvailableFonts(): string[] {
    return Array.from(this.fonts.keys());
  }
}

// Alternative approach: Use a pre-converted font or web-safe fonts
export const FONT_ALIASES = {
  'NotoSans-Regular': 'helvetica', // Fallback to helvetica for now
  'NotoSans-Bold': 'helvetica',
  'NotoSans-Italic': 'helvetica',
  'NotoSans-BoldItalic': 'helvetica'
};

// Function to get the best available font
export function getBestAvailableFont(requestedFont: string): string {
  // Check if we have the custom font
  if (FontConverter.getInstance().getAvailableFonts().includes(requestedFont)) {
    return requestedFont;
  }
  
  // Check aliases
  if (FONT_ALIASES[requestedFont as keyof typeof FONT_ALIASES]) {
    return FONT_ALIASES[requestedFont as keyof typeof FONT_ALIASES];
  }
  
  // Fallback to helvetica
  return 'helvetica';
}

