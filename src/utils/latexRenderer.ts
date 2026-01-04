// Simple LaTeX to HTML converter for mathematical expressions
// This handles common LaTeX patterns without requiring external libraries

export function renderLatexToHtml(text: string): string {
  if (!text) return text;
  
  let html = text;
  
  // Handle $ ... $ delimiters (standard LaTeX inline math) - process FIRST before escaping
  html = html.replace(/\$([^$]+)\$/g, (match, content) => {
    // Fix common issue: missing backslash before LaTeX commands (rac -> \frac)
    let fixedContent = content
      .replace(/\s*rac\{/g, ' \\frac{')  // Fix: " rac{" -> " \frac{"
      .replace(/^rac\{/g, '\\frac{')      // Fix: "rac{" at start -> "\frac{"
      .replace(/\s*sqrt\{/g, ' \\sqrt{')
      .replace(/^sqrt\{/g, '\\sqrt{');
    return `<span class="math-inline">${renderMathExpression(fixedContent)}</span>`;
  });
  
  // Handle inline LaTeX expressions \( ... \)
  html = html.replace(/\\\(([^)]+)\\\)/g, (match, content) => {
    return `<span class="math-inline">${renderMathExpression(content)}</span>`;
  });
  
  // Handle display LaTeX expressions \[ ... \]
  html = html.replace(/\\\[([^\]]+)\\\]/g, (match, content) => {
    return `<div class="math-display">${renderMathExpression(content)}</div>`;
  });
  
  // Handle raw LaTeX patterns that aren't wrapped - common in AI-generated content
  // Match patterns like \frac{...}{...}, \sqrt{...}, etc.
  html = html.replace(/\\(frac|sqrt|sum|int|prod|lim|sin|cos|tan|log|ln)\{[^}]+\}(?:\{[^}]+\})?/g, (match) => {
    return `<span class="math-inline">${renderMathExpression(match)}</span>`;
  });
  
  // Handle derivatives like d²y/dx² or dy/dx
  html = html.replace(/d[²³⁴⁵⁶⁷⁸⁹]?[a-z]\/d[a-z][²³⁴⁵⁶⁷⁸⁹]?/gi, (match) => {
    return `<span class="math-inline">${match}</span>`;
  });
  
  // Render all unprocessed LaTeX commands (starting with backslash)
  html = html.replace(/\\[a-zA-Z]+(?:\{[^}]*\})?/g, (match) => {
    return `<span class="math-inline">${renderMathExpression(match)}</span>`;
  });
  
  return html;
}

function renderMathExpression(expression: string): string {
  let html = expression;
  
  // Handle fractions \frac{numerator}{denominator}
  html = html.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '<span class="math-fraction"><span class="math-numerator">$1</span><span class="math-denominator">$2</span></span>');
  
  // Handle square roots \sqrt{content}
  html = html.replace(/\\sqrt\{([^}]+)\}/g, '<span class="math-sqrt">√<span class="math-radicand">$1</span></span>');
  
  // Handle nth roots \sqrt[n]{content}
  html = html.replace(/\\sqrt\[([^\]]+)\]\{([^}]+)\}/g, '<span class="math-nth-root"><span class="math-index">$1</span>√<span class="math-radicand">$2</span></span>');
  
  // Handle superscripts ^{content}
  html = html.replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>');
  html = html.replace(/\^([a-zA-Z0-9])/g, '<sup>$1</sup>');
  
  // Handle subscripts _{content}
  html = html.replace(/_\{([^}]+)\}/g, '<sub>$1</sub>');
  html = html.replace(/_([a-zA-Z0-9])/g, '<sub>$1</sub>');
  
  // Handle common Greek letters
  const greekLetters: { [key: string]: string } = {
    '\\alpha': 'α',
    '\\beta': 'β',
    '\\gamma': 'γ',
    '\\delta': 'δ',
    '\\epsilon': 'ε',
    '\\zeta': 'ζ',
    '\\eta': 'η',
    '\\theta': 'θ',
    '\\iota': 'ι',
    '\\kappa': 'κ',
    '\\lambda': 'λ',
    '\\mu': 'μ',
    '\\nu': 'ν',
    '\\xi': 'ξ',
    '\\pi': 'π',
    '\\rho': 'ρ',
    '\\sigma': 'σ',
    '\\tau': 'τ',
    '\\upsilon': 'υ',
    '\\phi': 'φ',
    '\\chi': 'χ',
    '\\psi': 'ψ',
    '\\omega': 'ω',
    '\\Gamma': 'Γ',
    '\\Delta': 'Δ',
    '\\Theta': 'Θ',
    '\\Lambda': 'Λ',
    '\\Xi': 'Ξ',
    '\\Pi': 'Π',
    '\\Sigma': 'Σ',
    '\\Upsilon': 'Υ',
    '\\Phi': 'Φ',
    '\\Psi': 'Ψ',
    '\\Omega': 'Ω'
  };
  
  Object.entries(greekLetters).forEach(([latex, unicode]) => {
    html = html.replace(new RegExp(latex.replace(/\\/g, '\\\\'), 'g'), unicode);
  });
  
  // Handle common mathematical symbols
  const mathSymbols: { [key: string]: string } = {
    '\\pm': '±',
    '\\mp': '∓',
    '\\times': '×',
    '\\div': '÷',
    '\\cdot': '·',
    '\\ast': '∗',
    '\\star': '⋆',
    '\\bullet': '•',
    '\\circ': '∘',
    '\\infty': '∞',
    '\\partial': '∂',
    '\\nabla': '∇',
    '\\sum': '∑',
    '\\prod': '∏',
    '\\int': '∫',
    '\\oint': '∮',
    '\\lim': 'lim',
    '\\sin': 'sin',
    '\\cos': 'cos',
    '\\tan': 'tan',
    '\\cot': 'cot',
    '\\sec': 'sec',
    '\\csc': 'csc',
    '\\arcsin': 'arcsin',
    '\\arccos': 'arccos',
    '\\arctan': 'arctan',
    '\\sinh': 'sinh',
    '\\cosh': 'cosh',
    '\\tanh': 'tanh',
    '\\log': 'log',
    '\\ln': 'ln',
    '\\exp': 'exp',
    '\\min': 'min',
    '\\max': 'max',
    '\\sup': 'sup',
    '\\inf': 'inf',
    '\\det': 'det',
    '\\dim': 'dim',
    '\\ker': 'ker',
    '\\deg': 'deg',
    '\\arg': 'arg',
    '\\gcd': 'gcd',
    '\\lcm': 'lcm',
    '\\mod': 'mod',
    '\\bmod': 'mod',
    '\\pmod': 'mod',
    '\\approx': '≈',
    '\\equiv': '≡',
    '\\propto': '∝',
    '\\sim': '∼',
    '\\simeq': '≃',
    '\\cong': '≅',
    '\\neq': '≠',
    '\\ne': '≠',
    '\\leq': '≤',
    '\\le': '≤',
    '\\geq': '≥',
    '\\ge': '≥',
    '\\ll': '≪',
    '\\gg': '≫',
    '\\subset': '⊂',
    '\\supset': '⊃',
    '\\subseteq': '⊆',
    '\\supseteq': '⊇',
    '\\in': '∈',
    '\\notin': '∉',
    '\\ni': '∋',
    '\\cup': '∪',
    '\\cap': '∩',
    '\\sqcup': '⊔',
    '\\sqcap': '⊓',
    '\\vee': '∨',
    '\\wedge': '∧',
    '\\lor': '∨',
    '\\land': '∧',
    '\\oplus': '⊕',
    '\\ominus': '⊖',
    '\\otimes': '⊗',
    '\\odot': '⊙',
    '\\rightarrow': '→',
    '\\leftarrow': '←',
    '\\leftrightarrow': '↔',
    '\\Rightarrow': '⇒',
    '\\Leftarrow': '⇐',
    '\\Leftrightarrow': '⇔',
    '\\mapsto': '↦',
    '\\hookleftarrow': '↩',
    '\\hookrightarrow': '↪',
    '\\nearrow': '↗',
    '\\searrow': '↘',
    '\\swarrow': '↙',
    '\\nwarrow': '↖',
    '\\uparrow': '↑',
    '\\downarrow': '↓',
    '\\updownarrow': '↕',
    '\\Uparrow': '⇑',
    '\\Downarrow': '⇓',
    '\\Updownarrow': '⇕',
    '\\aleph': 'ℵ',
    '\\hbar': 'ℏ',
    '\\ell': 'ℓ',
    '\\wp': '℘',
    '\\Re': 'ℜ',
    '\\Im': 'ℑ',
    '\\mho': '℧',
    '\\Finv': 'Ⅎ',
    '\\Game': '⅁',
    '\\Bbbk': '𝕜',
    '\\circledS': 'Ⓢ',
    '\\complement': '∁',
    '\\diagup': '╱',
    '\\diagdown': '╲',
    '\\blacktriangle': '▴',
    '\\blacktriangledown': '▾',
    '\\blacktriangleleft': '◀',
    '\\blacktriangleright': '▶',
    '\\diamond': '⋄',
    '\\Diamond': '◊',
    '\\lozenge': '◊',
    '\\blacklozenge': '◆',
    '\\bigstar': '★',
    '\\spadesuit': '♠',
    '\\heartsuit': '♥',
    '\\diamondsuit': '♦',
    '\\clubsuit': '♣',
    '\\flat': '♭',
    '\\natural': '♮',
    '\\sharp': '♯',
    '\\checkmark': '✓',
    '\\dag': '†',
    '\\ddag': '‡',
    '\\S': '§',
    '\\P': '¶',
    '\\copyright': '©',
    '\\pounds': '£',
    '\\euro': '€',
    '\\yen': '¥',
    '\\cent': '¢',
    '\\degree': '°',
    '\\textdegree': '°',
    '\\textcelsius': '℃',
    '\\textfahrenheit': '℉',
    '\\textmu': 'μ',
    '\\textohm': 'Ω',
    '\\textmho': '℧',
    '\\textperthousand': '‰',
    '\\textpertenthousand': '‱',
    '\\textbullet': '•',
    '\\textasteriskcentered': '⁎',
    '\\textdagger': '†',
    '\\textdaggerdbl': '‡',
    '\\textsection': '§',
    '\\textparagraph': '¶',
    '\\textpilcrow': '¶',
    '\\textbackslash': '\\',
    '\\textasciicircum': '^',
    '\\textasciigrave': '`',
    '\\textasciiacute': '´',
    '\\textasciidieresis': '¨',
    '\\textasciimacron': '¯',
    '\\textasciibreve': '˘',
    '\\textasciicaron': 'ˇ',
    '\\textasciidotaccent': '˙',
    '\\textasciiring': '˚',
    '\\textasciitilde': '˜'
  };
  
  Object.entries(mathSymbols).forEach(([latex, unicode]) => {
    html = html.replace(new RegExp(latex.replace(/\\/g, '\\\\'), 'g'), unicode);
  });
  
  // Handle parentheses and brackets
  html = html.replace(/\\left\(/g, '(');
  html = html.replace(/\\right\)/g, ')');
  html = html.replace(/\\left\[/g, '[');
  html = html.replace(/\\right\]/g, ']');
  html = html.replace(/\\left\{/g, '{');
  html = html.replace(/\\right\}/g, '}');
  
  // Handle spaces
  html = html.replace(/\\,/g, '&thinsp;');
  html = html.replace(/\\:/g, '&ensp;');
  html = html.replace(/\\;/g, '&emsp;');
  html = html.replace(/\\!/g, '&nbsp;');
  html = html.replace(/\\quad/g, '&emsp;');
  html = html.replace(/\\qquad/g, '&emsp;&emsp;');
  
  return html;
}

// Function to detect if text contains LaTeX expressions
export function containsLatex(text: string): boolean {
  if (!text) return false;
  return /\\\([^)]+\\\)|\\\[[^\]]+\\\]|\\[a-zA-Z]+/.test(text);
}

// Function to format answer text with proper structure and line breaks
export function formatAnswerText(text: string): string {
  if (!text) return text;
  
  let formatted = text;
  
  // MINIMAL APPROACH: Only add breaks where clearly beneficial
  
  // 1. Preserve existing line breaks from AI (replace single \n with placeholder)
  formatted = formatted.replace(/\n/g, '<<<LINEBREAK>>>');
  
  // 2. Add breaks before numbered steps at start of sentence
  // Pattern: ". 1) " or ". 1. " where 1 is any digit
  formatted = formatted.replace(/\.\s+(\d+)[\.\)]\s+/g, '.\n\n$1. ');
  
  // 3. Add breaks before key section headers when they follow a period
  formatted = formatted.replace(/\.\s+(Given|Solution|Final Answer|Therefore|Thus):/gi, '.\n\n$1:');
  
  // 4. Add breaks before sentences that start with key transition words
  const transitions = ['First', 'Second', 'Third', 'Given', 'Let', 'Critical points', 'Test intervals'];
  transitions.forEach(word => {
    const regex = new RegExp(`\\.\\s+(${word}[^.]{10,})`, 'g');
    formatted = formatted.replace(regex, `.\n\n$1`);
  });
  
  // 5. Restore preserved line breaks
  formatted = formatted.replace(/<<<LINEBREAK>>>/g, '\n');
  
  // 6. Clean up: remove excessive whitespace but preserve intentional breaks
  formatted = formatted.replace(/\n{3,}/g, '\n\n');
  formatted = formatted.replace(/[ \t]+/g, ' ');
  
  // 7. Trim
  formatted = formatted.trim();
  
  return formatted;
}

// Function to render formatted answer with proper HTML structure
export function renderFormattedAnswer(text: string): string {
  if (!text) return '';
  
  // First format the text structure
  const formattedText = formatAnswerText(text);
  
  // Split by double newlines (paragraph breaks)
  const paragraphs = formattedText.split('\n\n').filter(p => p.trim());
  
  // Render each paragraph
  const htmlParagraphs = paragraphs.map(para => {
    const trimmed = para.trim();
    const rendered = renderLatexToHtml(trimmed);
    
    // Detect if it's a numbered step (starts with digit followed by period/paren)
    if (/^\d+[\.\)]\s/.test(trimmed)) {
      return `<div class="answer-step">${rendered}</div>`;
    }
    
    // Detect section headers
    if (/(^|\s)(Solution|Given|Critical points|Test intervals|Final Answer|Therefore|Thus|First|Second):/i.test(trimmed)) {
      return `<div class="answer-step">${rendered}</div>`;
    }
    
    // Everything else as a paragraph with single newlines preserved as <br>
    const withBreaks = rendered.replace(/\n/g, '<br>');
    return `<p class="answer-paragraph">${withBreaks}</p>`;
  });
  
  return htmlParagraphs.join('');
}

// Function to safely render text that might contain LaTeX
export function safeRenderText(text: string): string {
  if (!text) return text;
  
  if (containsLatex(text)) {
    return renderLatexToHtml(text);
  }
  
  return text;
}

