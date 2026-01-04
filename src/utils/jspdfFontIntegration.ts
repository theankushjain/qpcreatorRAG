// jsPDF Font Integration for Unicode Support
// This provides proper font loading for jsPDF

import jsPDF from 'jspdf';

export interface FontInfo {
  fontName: string;
  fontData: ArrayBuffer;
  type: 'ttf' | 'otf';
  loaded: boolean;
}

export class JSPDFFontManager {
  private static instance: JSPDFFontManager;
  private fonts: Map<string, FontInfo> = new Map();
  private pdf: jsPDF | null = null;

  static getInstance(): JSPDFFontManager {
    if (!JSPDFFontManager.instance) {
      JSPDFFontManager.instance = new JSPDFFontManager();
    }
    return JSPDFFontManager.instance;
  }

  // Set the jsPDF instance
  setPDF(pdf: jsPDF): void {
    this.pdf = pdf;
  }

  // Load and integrate font with jsPDF
  async loadFontForJSPDF(fontPath: string, fontName: string): Promise<boolean> {
    try {
      // Load the font file
      const response = await fetch(fontPath);
      if (!response.ok) {
        throw new Error(`Failed to fetch font: ${response.statusText}`);
      }

      const fontBuffer = await response.arrayBuffer();
      
      // Store font information
      const fontInfo: FontInfo = {
        fontName,
        fontData: fontBuffer,
        type: fontPath.toLowerCase().endsWith('.otf') ? 'otf' : 'ttf',
        loaded: true
      };

      this.fonts.set(fontName, fontInfo);

      // Try to integrate with jsPDF
      if (this.pdf) {
        return this.integrateFontWithJSPDF(fontInfo);
      }

      return true;
    } catch (error) {
return false;
    }
  }

  // Integrate font with jsPDF
  private integrateFontWithJSPDF(fontInfo: FontInfo): boolean {
    if (!this.pdf) {
return false;
    }

    try {
      // This is where we need to properly integrate the font with jsPDF
      // The current jsPDF version may not support direct TTF loading
      
      // For now, we'll use a workaround approach
// TODO: Implement proper jsPDF font integration
      // This requires either:
      // 1. Using a newer version of jsPDF with better font support
      // 2. Converting the font to a jsPDF-compatible format
      // 3. Using a different PDF library that supports TTF fonts natively
      
      return false; // Font loaded but not integrated
    } catch (error) {
return false;
    }
  }

  // Check if font is loaded
  isFontLoaded(fontName: string): boolean {
    return this.fonts.has(fontName) && this.fonts.get(fontName)!.loaded;
  }

  // Get loaded font
  getFont(fontName: string): FontInfo | undefined {
    return this.fonts.get(fontName);
  }

  // Get all loaded fonts
  getLoadedFonts(): string[] {
    return Array.from(this.fonts.keys()).filter(name => this.fonts.get(name)!.loaded);
  }

  // Apply font to PDF if possible
  applyFontToPDF(fontName: string): boolean {
    if (!this.pdf) {
return false;
    }

    const font = this.fonts.get(fontName);
    if (!font || !font.loaded) {
return false;
    }

    try {
      // For now, we'll use helvetica but log that we have a better font
      this.pdf.setFont('helvetica', 'normal');
return false; // Not fully integrated
    } catch (error) {
return false;
    }
  }
}

// Font loading strategies
export const FONT_STRATEGIES = {
  // Try to load and integrate custom font
  CUSTOM_FONT: 'custom-font',
  // Use jsPDF built-in fonts
  BUILT_IN: 'built-in',
  // Convert Unicode to closest ASCII
  ASCII_FALLBACK: 'ascii-fallback'
};

// Get the best font strategy
export function getFontStrategy(hasUnicode: boolean, unicodeCount: number): string {
  if (unicodeCount > 5) {
    return FONT_STRATEGIES.CUSTOM_FONT;
  } else if (hasUnicode) {
    return FONT_STRATEGIES.BUILT_IN;
  } else {
    return FONT_STRATEGIES.ASCII_FALLBACK;
  }
}

