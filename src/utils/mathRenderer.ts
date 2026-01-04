import mjAPI from 'mathjax-node';

// Initialize MathJax
mjAPI.config({
  MathJax: {
    // MathJax configuration for better math rendering
    jax: ['input/TeX', 'output/SVG'],
    extensions: ['tex2jax.js', 'MathML/content-mathml.js', 'MathML/Element/mml.js'],
    TeX: {
      extensions: ['AMSmath.js', 'AMSsymbols.js', 'noErrors.js', 'noUndefined.js']
    },
    SVG: {
      font: 'TeX',
      scale: 1,
      minScale: 0.5,
      mtextInheritFont: true
    }
  }
});

mjAPI.start();

export interface MathRenderResult {
  svg: string;
  width: number;
  height: number;
}

export async function renderMathExpression(tex: string): Promise<MathRenderResult> {
  return new Promise((resolve, reject) => {
    mjAPI.typeset({
      math: tex,
      format: 'TeX',
      svg: true,
      width: 1000, // Default width
      ex: 6,
      em: 18
    }, (result: any) => {
      if (result.errors && result.errors.length > 0) {
        reject(new Error(`MathJax error: ${result.errors.join(', ')}`));
        return;
      }
      
      resolve({
        svg: result.svg,
        width: result.width,
        height: result.height
      });
    });
  });
}

// Common mathematical symbols and expressions
export const MATH_SYMBOLS = {
  ALPHA: '\\alpha',
  BETA: '\\beta',
  THETA: '\\theta',
  GAMMA: '\\gamma',
  PI: '\\pi',
  DELTA: '\\Delta',
  SIGMA: '\\Sigma',
  OMEGA: '\\omega',
  INFINITY: '\\infty',
  PARTIAL: '\\partial',
  NABLA: '\\nabla',
  ARROW_RIGHT: '\\rightarrow',
  ARROW_LEFT: '\\leftarrow',
  ARROW_BOTH: '\\leftrightarrow',
  PLUS_MINUS: '\\pm',
  MINUS_PLUS: '\\mp',
  TIMES: '\\times',
  DIVIDE: '\\div',
  NOT_EQUAL: '\\neq',
  LESS_EQUAL: '\\leq',
  GREATER_EQUAL: '\\geq',
  APPROX: '\\approx',
  PROPORTIONAL: '\\propto',
  PERPENDICULAR: '\\perp',
  PARALLEL: '\\parallel',
  ANGLE: '\\angle',
  TRIANGLE: '\\triangle',
  SQUARE_ROOT: '\\sqrt',
  CUBE_ROOT: '\\sqrt[3]',
  NTH_ROOT: '\\sqrt[n]',
  FRACTION: '\\frac{a}{b}',
  SUBSCRIPT: 'x_{n}',
  SUPERSCRIPT: 'x^{n}',
  SUM: '\\sum_{i=1}^{n}',
  INTEGRAL: '\\int_{a}^{b}',
  LIMIT: '\\lim_{x \\to a}',
  INFINITY_SYMBOL: '\\infty',
  EMPTY_SET: '\\emptyset',
  ELEMENT_OF: '\\in',
  NOT_ELEMENT_OF: '\\notin',
  SUBSET: '\\subset',
  SUPERSET: '\\supset',
  UNION: '\\cup',
  INTERSECTION: '\\cap',
  THEREFORE: '\\therefore',
  BECAUSE: '\\because',
  QED: '\\qed'
};

// Trigonometric functions
export const TRIG_FUNCTIONS = {
  SIN: '\\sin',
  COS: '\\cos',
  TAN: '\\tan',
  CSC: '\\csc',
  SEC: '\\sec',
  COT: '\\cot',
  ARCSIN: '\\arcsin',
  ARCCOS: '\\arccos',
  ARCTAN: '\\arctan'
};

// Helper function to convert common text to LaTeX
export function textToLatex(text: string): string {
  let latex = text;
  
  // Replace common mathematical symbols
  const replacements: [RegExp, string][] = [
    [/sin²/g, '\\sin^2'],
    [/cos²/g, '\\cos^2'],
    [/tan²/g, '\\tan^2'],
    [/sin³/g, '\\sin^3'],
    [/cos³/g, '\\cos^3'],
    [/tan³/g, '\\tan^3'],
    [/α/g, '\\alpha'],
    [/β/g, '\\beta'],
    [/θ/g, '\\theta'],
    [/γ/g, '\\gamma'],
    [/π/g, '\\pi'],
    [/Δ/g, '\\Delta'],
    [/Σ/g, '\\Sigma'],
    [/ω/g, '\\omega'],
    [/∞/g, '\\infty'],
    [/∂/g, '\\partial'],
    [/∇/g, '\\nabla'],
    [/→/g, '\\rightarrow'],
    [/←/g, '\\leftarrow'],
    [/↔/g, '\\leftrightarrow'],
    [/±/g, '\\pm'],
    [/∓/g, '\\mp'],
    [/×/g, '\\times'],
    [/÷/g, '\\div'],
    [/≠/g, '\\neq'],
    [/≤/g, '\\leq'],
    [/≥/g, '\\geq'],
    [/≈/g, '\\approx'],
    [/∝/g, '\\propto'],
    [/⊥/g, '\\perp'],
    [/∥/g, '\\parallel'],
    [/∠/g, '\\angle'],
    [/△/g, '\\triangle'],
    [/√/g, '\\sqrt'],
    [/∅/g, '\\emptyset'],
    [/∈/g, '\\in'],
    [/∉/g, '\\notin'],
    [/⊂/g, '\\subset'],
    [/⊃/g, '\\supset'],
    [/∪/g, '\\cup'],
    [/∩/g, '\\cap'],
    [/∴/g, '\\therefore'],
    [/∵/g, '\\because']
  ];
  
  replacements.forEach(([regex, replacement]) => {
    latex = latex.replace(regex, replacement);
  });
  
  return latex;
}

// Function to detect if text contains mathematical content
export function containsMath(text: string): boolean {
  const mathPatterns = [
    /[αβθγπΔΣω∞∂∇→←↔±∓×÷≠≤≥≈∝⊥∥∠△√∅∈∉⊂⊃∪∩∴∵]/,
    /sin²|cos²|tan²|sin³|cos³|tan³/,
    /\d+\s*[+\-×÷]\s*\d+/,
    /[a-zA-Z]\s*[+\-×÷]\s*[a-zA-Z]/,
    /\([^)]*\)/,
    /\[[^\]]*\]/,
    /\{[^}]*\}/,
    /[²³⁴⁵⁶⁷⁸⁹⁰¹]/,
    /[₀₁₂₃₄₅₆₇₈₉]/
  ];
  
  return mathPatterns.some(pattern => pattern.test(text));
}

