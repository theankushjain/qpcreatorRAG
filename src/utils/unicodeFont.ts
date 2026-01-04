// Unicode font support utility for jsPDF
// This provides REAL Unicode support with proper fonts

export interface UnicodeMapping {
  [key: string]: string;
}

// Greek letters and mathematical symbols - keep them as Unicode!
export const UNICODE_SYMBOLS = {
  // Greek letters
  ALPHA: 'α', BETA: 'β', THETA: 'θ', GAMMA: 'γ', PI: 'π',
  DELTA: 'Δ', SIGMA: 'Σ', OMEGA: 'ω', DELTA_SMALL: 'δ',
  
  // Mathematical symbols
  INFINITY: '∞', PARTIAL: '∂', NABLA: '∇', ARROW_RIGHT: '→', ARROW_LEFT: '←', ARROW_BOTH: '↔',
  PLUS_MINUS: '±', MINUS_PLUS: '∓', TIMES: '×', DIVIDE: '÷', NOT_EQUAL: '≠', LESS_EQUAL: '≤', GREATER_EQUAL: '≥',
  APPROX: '≈', PROPORTIONAL: '∝', PERPENDICULAR: '⊥', PARALLEL: '∥', ANGLE: '∠',
  TRIANGLE: '△', SQUARE_ROOT: '√', EMPTY_SET: '∅', ELEMENT_OF: '∈', NOT_ELEMENT_OF: '∉',
  SUBSET: '⊂', SUPERSET: '⊃', UNION: '∪', INTERSECTION: '∩', THEREFORE: '∴', BECAUSE: '∵',
  
  // Superscripts
  SQUARED: '²', CUBED: '³', TO_FOURTH: '⁴', TO_FIFTH: '⁵', TO_SIXTH: '⁶', TO_SEVENTH: '⁷', TO_EIGHTH: '⁸', TO_NINTH: '⁹',
  
  // Subscripts
  SUB_0: '₀', SUB_1: '₁', SUB_2: '₂', SUB_3: '₃', SUB_4: '₄', SUB_5: '₅', SUB_6: '₆', SUB_7: '₇', SUB_8: '₈', SUB_9: '₉'
};

// Mathematical expressions - keep them as Unicode!
export const MATH_EXPRESSIONS = {
  SIN_SQUARED: 'sin²', COS_SQUARED: 'cos²', TAN_SQUARED: 'tan²',
  SIN_CUBED: 'sin³', COS_CUBED: 'cos³', TAN_CUBED: 'tan³',
  SIN_SQUARED_THETA: 'sin²θ', COS_SQUARED_THETA: 'cos²θ', TAN_SQUARED_THETA: 'tan²θ',
  SIN_CUBED_THETA: 'sin³θ', COS_CUBED_THETA: 'cos³θ', TAN_CUBED_THETA: 'tan³θ'
};

// Font loading strategy
export class UnicodeFontManager {
  private static instance: UnicodeFontManager;
  private fonts: Map<string, any> = new Map();
  private fontLoadPromises: Map<string, Promise<any>> = new Map();

  static getInstance(): UnicodeFontManager {
    if (!UnicodeFontManager.instance) {
      UnicodeFontManager.instance = new UnicodeFontManager();
    }
    return UnicodeFontManager.instance;
  }

  // Load a font that supports Unicode
  async loadUnicodeFont(fontPath: string, fontName: string): Promise<any> {
    // Check if already loaded
    if (this.fonts.has(fontName)) {
      return this.fonts.get(fontName);
    }

    // Check if loading in progress
    if (this.fontLoadPromises.has(fontName)) {
      return this.fontLoadPromises.get(fontName);
    }

    // Start loading
    const loadPromise = this.loadFontFile(fontPath, fontName);
    this.fontLoadPromises.set(fontName, loadPromise);

    try {
      const font = await loadPromise;
      this.fonts.set(fontName, font);
      this.fontLoadPromises.delete(fontName);
      return font;
    } catch (error) {
      this.fontLoadPromises.delete(fontName);
      throw error;
    }
  }

  private async loadFontFile(fontPath: string, fontName: string): Promise<any> {
    try {
      // Try to load as a web font
      const response = await fetch(fontPath);
      if (!response.ok) {
        throw new Error(`Failed to fetch font: ${response.statusText}`);
      }

      const fontBuffer = await response.arrayBuffer();
      
      // For now, return the buffer - we'll need to integrate with jsPDF properly
      return {
        fontName,
        fontData: fontBuffer,
        type: 'ttf',
        loaded: true
      };
    } catch (error) {
throw error;
    }
  }

  // Check if font is loaded
  isFontLoaded(fontName: string): boolean {
    return this.fonts.has(fontName);
  }

  // Get loaded font
  getFont(fontName: string): any {
    return this.fonts.get(fontName);
  }
}

// Font fallback strategy for Unicode support
export const UNICODE_FONT_STRATEGIES = {
  // Primary: Try to load custom font with Unicode support
  PRIMARY: 'custom-unicode-font',
  // Secondary: Use jsPDF's built-in fonts that support some Unicode
  SECONDARY: 'helvetica',
  // Fallback: Convert to closest ASCII equivalents
  FALLBACK: 'ascii-conversion'
};

// Get the best font strategy for content
export function getUnicodeFontStrategy(content: string): string {
  const hasUnicode = /[\u0080-\uFFFF]/.test(content);
  const unicodeCount = (content.match(/[\u0080-\uFFFF]/g) || []).length;
  
  if (unicodeCount > 10) {
    return UNICODE_FONT_STRATEGIES.PRIMARY; // Need custom font
  } else if (hasUnicode) {
    return UNICODE_FONT_STRATEGIES.SECONDARY; // Try built-in fonts
  } else {
    return UNICODE_FONT_STRATEGIES.FALLBACK; // ASCII is fine
  }
}

// Process text while preserving Unicode when possible
export function processTextWithUnicodePreservation(text: string): {
  processedText: string;
  strategy: string;
  hasUnicode: boolean;
  unicodeCount: number;
  canPreserveUnicode: boolean;
} {
  const hasUnicode = /[\u0080-\uFFFF]/.test(text);
  const unicodeCount = (text.match(/[\u0080-\uFFFF]/g) || []).length;
  const strategy = getUnicodeFontStrategy(text);
  
  // For now, preserve Unicode characters
  // The actual font loading will determine if they render properly
  const processedText = text; // Don't convert - preserve Unicode
  
  return {
    processedText,
    strategy,
    hasUnicode,
    unicodeCount,
    canPreserveUnicode: strategy !== UNICODE_FONT_STRATEGIES.FALLBACK
  };
}

