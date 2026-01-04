import { Document, Paragraph, TextRun, Table, TableRow, TableCell, AlignmentType, UnderlineType, Packer, BorderStyle, WidthType, PageBreak, ShadingType, Footer } from 'docx';
import { GeneratedPaper } from '../types';
import { getTranslations, translateSectionName, translateInstruction, translateExamTitle, translateSubjectName, translateInstitutionName } from '../utils/languageTranslations';

// Helper function to detect and extract code blocks from text
interface CodeBlock {
  beforeCode: string;
  codeIntro: string;
  code: string;
  afterCode: string;
  hasCode: boolean;
}

function extractCodeBlock(text: string): CodeBlock {
  const codeMatch = text.match(/(Python\s+)?code[?:]\s*(.+?)(?=\s*(?:[A-D]\.|$))/is);

  if (codeMatch && codeMatch.index !== undefined) {
    const beforeCode = text.substring(0, codeMatch.index).trim();
    const codeIntro = (codeMatch[1] || '') + 'code:';
    let code = codeMatch[2].trim();
    const afterCode = text.substring(codeMatch.index + codeMatch[0].length).trim();

    // Format the code properly
    code = code
      .replace(/\s+(def\s+)/g, '\n$1')
      .replace(/\s+(return\s+)/g, '\n$1')
      .replace(/(\))\s+(print\s*\()/g, '$1\n$2')
      .replace(/(\w+)\s+(print\s*\()/g, '$1\n$2')
      .replace(/(\w+\([^)]*\))\s*:\s*(\w)/g, '$1:\n    $2')
      .replace(/(\.(?:append|extend|insert|remove|pop)\([^)]*\))\s+return/g, '$1\n    return')
      .replace(/\s{2,}/g, ' ')
      .trim();

    return { beforeCode, codeIntro, code, afterCode, hasCode: true };
  }

  return { beforeCode: text, codeIntro: '', code: '', afterCode: '', hasCode: false };
}

// Helper function to clean HTML tags and convert to plain text for DOCX
function cleanHTMLForDOCX(text: string): string {
  // Return empty string for null, undefined, or non-string values
  if (!text || typeof text !== 'string') return '';

  // First, convert HTML line breaks to actual line breaks
  let cleaned = text.replace(/<br\s*\/?>/gi, '\n');

  // Remove HTML tags but preserve content (including code block tags)
  cleaned = cleaned.replace(/<div[^>]*class="python-code-block"[^>]*>/gi, '\n[CODE_BLOCK_START]\n');
  cleaned = cleaned.replace(/<\/div>/gi, '\n[CODE_BLOCK_END]\n');
  cleaned = cleaned.replace(/<pre[^>]*>/gi, '');
  cleaned = cleaned.replace(/<\/pre>/gi, '');
  cleaned = cleaned.replace(/<code[^>]*>/gi, '');
  cleaned = cleaned.replace(/<\/code>/gi, '');
  cleaned = cleaned.replace(/<strong[^>]*>/gi, '');
  cleaned = cleaned.replace(/<\/strong>/gi, '');
  cleaned = cleaned.replace(/<[^>]*>/g, '');

  // Special handling for assertion-reason questions - simple formatting with line gap
  if (cleaned.includes('Assertion (A):') && cleaned.includes('Reason (R):')) {
    const reasonIndex = cleaned.indexOf('Reason (R):');
    if (reasonIndex > -1) {
      cleaned = cleaned.substring(0, reasonIndex) + '\n\n' + cleaned.substring(reasonIndex);
    }
  }

  // Clean up extra spaces but preserve line breaks
  cleaned = cleaned
    .replace(/[ \t]+/g, ' ')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .trim();

  return cleaned;
}

// Function to calculate the current academic year
const getAcademicYear = (): string => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1; // getMonth() returns 0-11, so add 1

  // Academic year runs from April 1st to March 31st
  // If current month is April (4) or later, we're in the academic year that started this year
  // If current month is before April, we're in the academic year that started last year
  if (currentMonth >= 4) {
    // We're in the academic year that started this year
    return `${currentYear}-${(currentYear + 1).toString().slice(-2)}`;
  } else {
    // We're in the academic year that started last year
    return `${currentYear - 1}-${currentYear.toString().slice(-2)}`;
  }
};

export const generateDOCX = async (paper: GeneratedPaper): Promise<void> => {
  const { config, questions } = paper;
  if (!config.subject || !config.className || !config.paperTitle || !config.totalTime || !config.totalMarks || !config.instructions) {
    throw new Error('Missing required configuration fields for DOCX generation');
  }

  // Get translations for the subject
  const t = getTranslations(config.subject || '');

  // Create document sections with enhanced styling
  const children = [
    // Institution Name section (only if provided)
    ...(config.institutionName && config.institutionName.trim() ? [
      new Paragraph({
        children: [
          new TextRun({
            text: translateInstitutionName(config.institutionName, config.subject || '').toUpperCase(),
            bold: true,
            size: 36, // Institution name - larger heading
            font: 'Times New Roman'
          })
        ],
        alignment: AlignmentType.CENTER,
        spacing: { after: 300 } // Better spacing for print layout
      })
    ] : []),

    // Subject section with improved hierarchy and spacing
    new Paragraph({
      children: [
        new TextRun({
          text: translateSubjectName(config.subject, config.subject || '').toUpperCase(),
          bold: true,
          size: 32, // Subject - large heading
          font: 'Times New Roman'
        })
      ],
      alignment: AlignmentType.CENTER,
      spacing: { after: 300 } // Increased spacing
    }),

    new Paragraph({
      children: [
        new TextRun({
          text: `${t.class}: ${config.className.toUpperCase()} (${getAcademicYear()})`,
          bold: true,
          size: 28, // Class - medium heading
          font: 'Times New Roman'
        })
      ],
      alignment: AlignmentType.CENTER,
      spacing: { after: 300 } // Increased spacing
    }),

    new Paragraph({
      children: [
        new TextRun({
          text: translateExamTitle(config.paperTitle, config.subject || '').toUpperCase(),
          bold: true,
          size: 26, // Paper title - medium heading
          font: 'Times New Roman',
          underline: { type: UnderlineType.SINGLE }
        })
      ],
      alignment: AlignmentType.CENTER,
      spacing: { after: 400 } // More space before time/marks section
    }),

    // Time and Max Marks - Using table for proper left/right alignment
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      columnWidths: [5400, 5400], // 50% each - uses full page width
      rows: [
        new TableRow({
          children: [
            new TableCell({
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: `${t.time.toUpperCase()}: ${config.totalTime} ${(config.totalTime > 1 ? t.hours : t.hour).toUpperCase()}`,
                      bold: true,
                      size: 24,
                      font: 'Times New Roman'
                    })
                  ],
                  alignment: AlignmentType.LEFT
                })
              ],
              width: { size: 50, type: WidthType.PERCENTAGE },
              borders: {
                top: { style: BorderStyle.NONE },
                bottom: { style: BorderStyle.NONE },
                left: { style: BorderStyle.NONE },
                right: { style: BorderStyle.NONE }
              },
              margins: { top: 120, right: 120, bottom: 120, left: 120 } // Better margins for print
            }),
            new TableCell({
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: `${t.maximumMarks.toUpperCase()}: ${config.totalMarks}`,
                      bold: true,
                      size: 24,
                      font: 'Times New Roman'
                    })
                  ],
                  alignment: AlignmentType.RIGHT
                })
              ],
              width: { size: 50, type: WidthType.PERCENTAGE },
              borders: {
                top: { style: BorderStyle.NONE },
                bottom: { style: BorderStyle.NONE },
                left: { style: BorderStyle.NONE },
                right: { style: BorderStyle.NONE }
              },
              margins: { top: 120, right: 120, bottom: 120, left: 120 } // Better margins for print
            })
          ]
        })
      ],
      borders: {
        top: { style: BorderStyle.NONE },
        bottom: { style: BorderStyle.NONE },
        left: { style: BorderStyle.NONE },
        right: { style: BorderStyle.NONE },
        insideHorizontal: { style: BorderStyle.NONE },
        insideVertical: { style: BorderStyle.NONE }
      }
    }),

    // Horizontal line separator
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: '',
                      size: 1
                    })
                  ]
                })
              ],
              borders: {
                top: { style: BorderStyle.NONE },
                bottom: { style: BorderStyle.SINGLE, size: 2, color: '000000' },
                left: { style: BorderStyle.NONE },
                right: { style: BorderStyle.NONE }
              },
              margins: { top: 200, right: 0, bottom: 200, left: 0 }
            })
          ]
        })
      ],
      borders: {
        top: { style: BorderStyle.NONE },
        bottom: { style: BorderStyle.NONE },
        left: { style: BorderStyle.NONE },
        right: { style: BorderStyle.NONE },
        insideHorizontal: { style: BorderStyle.NONE },
        insideVertical: { style: BorderStyle.NONE }
      }
    }),

    // Fixed General Instructions - single heading with proper styling
    new Paragraph({
      children: [
        new TextRun({
          text: `${t.generalInstructions}:`,
          bold: true,
          size: 24,
          font: 'Times New Roman',
          underline: { type: UnderlineType.SINGLE }
        })
      ],
      spacing: { after: 200 }
    }),

    // Instructions as properly formatted bullet points
    ...config.instructions.map(instruction =>
      new Paragraph({
        children: [
          new TextRun({
            text: `• ${translateInstruction(instruction, config.subject || '')}`,
            size: 24,
            font: 'Times New Roman'
          })
        ],
        indent: { left: 360 },
        spacing: { after: 120 }
      })
    ),

    // Topics section
    ...(config.topics ? [
      new Paragraph({
        children: [
          new TextRun({
            text: 'Topics Covered:',
            bold: true,
            size: 24,
            font: 'Times New Roman',
            underline: { type: UnderlineType.SINGLE }
          })
        ],
        spacing: { after: 200 }
      })
    ] : []),

    // Topics as bullet points
    ...(config.topics ?
      (Array.isArray(config.topics) ? config.topics : config.topics.split(',').map(t => t.trim())).map(topic =>
        new Paragraph({
          children: [
            new TextRun({
              text: `• ${topic}`,
              size: 24,
              font: 'Times New Roman'
            })
          ],
          indent: { left: 360 },
          spacing: { after: 120 }
        })
      ) : []
    ),

    // Spacer before questions
    new Paragraph({
      text: '',
      spacing: { after: 360 }
    }),

    // Questions table with enhanced formatting and borders - Mobile optimized
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      columnWidths: [1080, 8640, 1080], // 10% Q.NO, 80% Question, 10% Marks - uses full page width
      rows: [
        // Enhanced header row
        new TableRow({
          children: [
            new TableCell({
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: t.questionNumber,
                      bold: true,
                      size: 28, // Table header - larger
                      font: 'Times New Roman'
                    })
                  ],
                  alignment: AlignmentType.CENTER
                })
              ],
              width: { size: 10, type: WidthType.PERCENTAGE },
              shading: { fill: 'E5E5E5' }, // Light gray for header
              verticalAlign: 'center',
              margins: { top: 120, right: 120, bottom: 120, left: 120 } // Better margins for print
            }),
            new TableCell({
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: t.questions.toUpperCase(),
                      bold: true,
                      size: 28, // Table header - larger
                      font: 'Times New Roman'
                    })
                  ],
                  alignment: AlignmentType.CENTER
                })
              ],
              width: { size: 80, type: WidthType.PERCENTAGE },
              shading: { fill: 'E5E5E5' },
              verticalAlign: 'center',
              margins: { top: 120, right: 120, bottom: 120, left: 120 } // Better margins for print
            }),
            new TableCell({
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: t.marks.toUpperCase(),
                      bold: true,
                      size: 28, // Table header - larger
                      font: 'Times New Roman'
                    })
                  ],
                  alignment: AlignmentType.CENTER
                })
              ],
              width: { size: 10, type: WidthType.PERCENTAGE },
              shading: { fill: 'E5E5E5' },
              verticalAlign: 'center',
              margins: { top: 120, right: 120, bottom: 120, left: 120 } // Better margins for print
            })
          ]
        }),

        // Enhanced question rows with section headers and alternating row colors
        ...(() => {
          const tableRows: any[] = [];
          let globalQuestionIndex = 0;

          config.sections.forEach(section => {
            // Add section header row
            tableRows.push(
              new TableRow({
                children: [
                  new TableCell({
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({
                            text: translateSectionName(section.name, config.subject || '').toUpperCase(),
                            bold: true,
                            size: 24,
                            font: 'Times New Roman'
                          })
                        ],
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 120 }
                      }),
                      new Paragraph({
                        children: [
                          new TextRun({
                            text: (() => {
                              const hasOptionalQuestions = (section.optionalQuestions || 0) > 0;
                              const totalQuestions = section.questionCount + (section.optionalQuestions || 0);

                              if (hasOptionalQuestions) {
                                return `Attempt ${section.questionCount} out of ${totalQuestions} questions (${section.questionCount} questions × ${section.marksPerQuestion} mark${section.marksPerQuestion > 1 ? 's' : ''} each)`;
                              } else {
                                return `Questions ${globalQuestionIndex + 1} to ${globalQuestionIndex + section.questionCount} (${section.questionCount} questions × ${section.marksPerQuestion} mark${section.marksPerQuestion > 1 ? 's' : ''} each)`;
                              }
                            })(),
                            size: 24,
                            font: 'Times New Roman'
                          })
                        ],
                        alignment: AlignmentType.CENTER
                      }),
                      // Add assertion-reason instructions if this is an assertion-reason section
                      ...(section.name.toLowerCase().includes('assertion reason') ? [
                        new Paragraph({
                          children: [
                            new TextRun({
                              text: 'Instructions:',
                              bold: true,
                              size: 20,
                              font: 'Times New Roman'
                            })
                          ],
                          alignment: AlignmentType.LEFT,
                          spacing: { before: 200, after: 120 }
                        }),
                        new Paragraph({
                          children: [
                            new TextRun({
                              text: 'The following questions consist of two statements – Assertion (A) and Reason (R).',
                              size: 18,
                              font: 'Times New Roman'
                            })
                          ],
                          alignment: AlignmentType.LEFT,
                          spacing: { after: 120 }
                        }),
                        new Paragraph({
                          children: [
                            new TextRun({
                              text: 'Answer these questions by selecting the appropriate option given below:',
                              size: 18,
                              font: 'Times New Roman'
                            })
                          ],
                          alignment: AlignmentType.LEFT,
                          spacing: { after: 120 }
                        }),
                        new Paragraph({
                          children: [
                            new TextRun({
                              text: 'A. Both A and R are true, and R is the correct explanation of A.',
                              size: 18,
                              font: 'Times New Roman'
                            })
                          ],
                          alignment: AlignmentType.LEFT,
                          spacing: { after: 60 }
                        }),
                        new Paragraph({
                          children: [
                            new TextRun({
                              text: 'B. Both A and R are true, and R is not the correct explanation of A.',
                              size: 18,
                              font: 'Times New Roman'
                            })
                          ],
                          alignment: AlignmentType.LEFT,
                          spacing: { after: 60 }
                        }),
                        new Paragraph({
                          children: [
                            new TextRun({
                              text: 'C. A is true but R is false.',
                              size: 18,
                              font: 'Times New Roman'
                            })
                          ],
                          alignment: AlignmentType.LEFT,
                          spacing: { after: 60 }
                        }),
                        new Paragraph({
                          children: [
                            new TextRun({
                              text: 'D. A is false but R is true.',
                              size: 18,
                              font: 'Times New Roman'
                            })
                          ],
                          alignment: AlignmentType.LEFT,
                          spacing: { after: 200 }
                        })
                      ] : [])
                    ],
                    columnSpan: 3,
                    verticalAlign: 'center',
                    margins: { top: 200, right: 200, bottom: 200, left: 200 }
                  })
                ]
              })
            );

            // Add questions for this section (including optional questions)
            const totalQuestionsInSection = section.questionCount + (section.optionalQuestions || 0);
            const sectionQuestions = questions.slice(globalQuestionIndex, globalQuestionIndex + totalQuestionsInSection);
            sectionQuestions.forEach((question, localIndex) => {
              const actualIndex = globalQuestionIndex + localIndex;
              tableRows.push(
                new TableRow({
                  children: [
                    new TableCell({
                      children: [
                        new Paragraph({
                          children: [
                            new TextRun({
                              text: (actualIndex + 1).toString(),
                              bold: true,
                              size: 24,
                              font: 'Times New Roman'
                            })
                          ],
                          alignment: AlignmentType.CENTER
                        })
                      ],
                      width: { size: 10, type: WidthType.PERCENTAGE },
                      shading: { fill: actualIndex % 2 === 0 ? 'F2F2F2' : 'FFFFFF' },
                      verticalAlign: 'center'
                    }),
                    new TableCell({
                      children: (() => {
                        const paragraphs: Paragraph[] = [];

                        // Handle comprehension questions specially
                        if (question.type === 'comprehension') {
                          // Add the comprehension title
                          paragraphs.push(new Paragraph({
                            children: [
                              new TextRun({
                                text: cleanHTMLForDOCX(question.question),
                                size: 24,
                                font: 'Times New Roman',
                                bold: true
                              })
                            ],
                            spacing: { after: 200 }
                          }));

                          // Add the passage if available
                          if (question.passage) {
                            paragraphs.push(new Paragraph({
                              children: [
                                new TextRun({
                                  text: cleanHTMLForDOCX(question.passage),
                                  size: 24,
                                  font: 'Times New Roman',
                                  italics: true
                                })
                              ],
                              spacing: { after: 200 },
                              indent: { left: 360, right: 360 }
                            }));
                          }

                          // Add sub-questions
                          if (question.subQuestions && Array.isArray(question.subQuestions)) {
                            // Short answer sub-questions
                            question.subQuestions.forEach((subQ, subIndex) => {
                              paragraphs.push(new Paragraph({
                                children: [
                                  new TextRun({
                                    text: `(${subIndex + 1}) ${cleanHTMLForDOCX(subQ)}`,
                                    size: 24,
                                    font: 'Times New Roman'
                                  })
                                ],
                                indent: { left: 360 },
                                spacing: { after: 120 }
                              }));
                            });
                          } else if (question.options && Array.isArray(question.options)) {
                            // MCQ sub-questions - options is an array of objects with 'q' and 'opts'
                            question.options.forEach((optionObj: any, subIndex) => {
                              if (typeof optionObj === 'object' && optionObj.q) {
                                // This is an MCQ sub-question
                                paragraphs.push(new Paragraph({
                                  children: [
                                    new TextRun({
                                      text: `(${subIndex + 1}) ${cleanHTMLForDOCX(optionObj.q)}`,
                                      size: 24,
                                      font: 'Times New Roman'
                                    })
                                  ],
                                  indent: { left: 360 },
                                  spacing: { after: 80 }
                                }));

                                // Add MCQ options for this sub-question
                                if (optionObj.opts && Array.isArray(optionObj.opts)) {
                                  optionObj.opts.forEach((opt: string, optIdx: number) => {
                                    paragraphs.push(new Paragraph({
                                      children: [
                                        new TextRun({
                                          text: `${String.fromCharCode(65 + optIdx)}. ${cleanHTMLForDOCX(opt)}`,
                                          size: 22,
                                          font: 'Times New Roman'
                                        })
                                      ],
                                      indent: { left: 720 },
                                      spacing: { after: 60 }
                                    }));
                                  });
                                }

                                // Add spacing after each sub-question
                                paragraphs.push(new Paragraph({
                                  children: [],
                                  spacing: { after: 120 }
                                }));
                              }
                            });
                          }
                        } else {
                          // Regular question handling (non-comprehension)
                          const codeBlock = extractCodeBlock(question.question);

                          if (codeBlock.hasCode) {
                            // Add text before code
                            if (codeBlock.beforeCode) {
                              paragraphs.push(new Paragraph({
                                children: [
                                  new TextRun({
                                    text: cleanHTMLForDOCX(codeBlock.beforeCode),
                                    size: 24,
                                    font: 'Times New Roman'
                                  })
                                ],
                                spacing: { after: 120 }
                              }));
                            }

                            // Add code intro
                            paragraphs.push(new Paragraph({
                              children: [
                                new TextRun({
                                  text: codeBlock.codeIntro,
                                  size: 24,
                                  font: 'Times New Roman',
                                  bold: true
                                })
                              ],
                              spacing: { after: 80 }
                            }));

                            // Add code block with monospace font and gray background
                            paragraphs.push(new Paragraph({
                              children: [
                                new TextRun({
                                  text: codeBlock.code,
                                  size: 22,
                                  font: 'Consolas'
                                })
                              ],
                              indent: { left: 360 },
                              spacing: { after: 120, before: 80 },
                              shading: { fill: 'F7F7F9', type: ShadingType.SOLID }
                            }));

                            // Add text after code
                            if (codeBlock.afterCode) {
                              paragraphs.push(new Paragraph({
                                children: [
                                  new TextRun({
                                    text: cleanHTMLForDOCX(codeBlock.afterCode),
                                    size: 24,
                                    font: 'Times New Roman'
                                  })
                                ],
                                spacing: { after: 120 }
                              }));
                            }
                          } else {
                            // No code block, render normally
                            paragraphs.push(new Paragraph({
                              children: [
                                new TextRun({
                                  text: cleanHTMLForDOCX(question.question),
                                  size: 24,
                                  font: 'Times New Roman'
                                })
                              ],
                              spacing: { after: 120 }
                            }));
                          }

                          // Add options if present (for regular MCQ questions, not comprehension)
                          if (question.options && !question.type.includes('comprehension')) {
                            question.options.forEach((option, optIndex) => {
                              paragraphs.push(new Paragraph({
                                children: [
                                  new TextRun({
                                    text: `${String.fromCharCode(65 + optIndex)}. ${option}`,
                                    size: 24,
                                    font: 'Times New Roman'
                                  })
                                ],
                                indent: { left: 360 },
                                spacing: { after: 80 }
                              }));
                            });
                          }
                        }

                        return paragraphs;
                      })(),
                      width: { size: 80, type: WidthType.PERCENTAGE },
                      shading: { fill: actualIndex % 2 === 0 ? 'F2F2F2' : 'FFFFFF' },
                      verticalAlign: 'top'
                    }),
                    new TableCell({
                      children: [
                        new Paragraph({
                          children: [
                            new TextRun({
                              text: question.marks.toString(),
                              bold: true,
                              size: 24,
                              font: 'Times New Roman'
                            })
                          ],
                          alignment: AlignmentType.CENTER
                        })
                      ],
                      width: { size: 10, type: WidthType.PERCENTAGE },
                      shading: { fill: actualIndex % 2 === 0 ? 'F2F2F2' : 'FFFFFF' },
                      verticalAlign: 'center'
                    })
                  ]
                })
              );
            });

            globalQuestionIndex += totalQuestionsInSection;
          });

          return tableRows;
        })()
      ],
      borders: {
        top: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
        bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
        left: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
        right: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 3, color: '666666' },
        insideVertical: { style: BorderStyle.SINGLE, size: 3, color: '666666' }
      }
    }),

    // Page break before Answer Key section to ensure it starts on a new page
    new Paragraph({
      children: [new PageBreak()],
      spacing: { after: 0 }
    }),

    // Enhanced Answer key section - CBSE 2025-26 Format
    new Paragraph({
      text: '',
      spacing: { after: 480 }
    }),

    new Paragraph({
      children: [
        new TextRun({
          text: 'MARKING SCHEME',
          bold: true,
          size: 36, // Larger heading for marking scheme
          font: 'Times New Roman'
        })
      ],
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 }
    }),

    new Paragraph({
      children: [
        new TextRun({
          text: t.answerKey,
          bold: false,
          size: 26,
          font: 'Times New Roman',
          color: '666666'
        })
      ],
      alignment: AlignmentType.CENTER,
      spacing: { after: 400 }
    }),

    // Answer key with CBSE-compliant formatting
    ...questions.map((question, index) => {
      const isMCQ = question.type === 'mcq';
      const isAssertionReason = question.type === 'assertion-reason';
      const isCompetency = question.type === 'competency' || (Array.isArray(question.answer) && question.answer.length > 1);
      const isComprehension = question.type === 'comprehension';

      // Handle comprehension questions specially
      if (isComprehension) {
        const answerArray = Array.isArray(question.answer)
          ? question.answer.map((ans: any) => cleanHTMLForDOCX(ans)) as string[]
          : [];

        return [
          // Question header with marks
          new Paragraph({
            children: [
              new TextRun({
                text: `Q.${index + 1}`,
                bold: true,
                size: 24,
                font: 'Times New Roman'
              }),
              ...(question.marks ? [
                new TextRun({
                  text: ` [${question.marks} ${question.marks === 1 ? 'mark' : 'marks'}]`,
                  bold: false,
                  size: 22,
                  font: 'Times New Roman',
                  color: '666666'
                })
              ] : [])
            ],
            spacing: { after: 160 },
            indent: { left: 0 },
            border: {
              bottom: {
                color: 'CCCCCC',
                space: 1,
                size: 6,
                style: BorderStyle.SINGLE
              }
            }
          }),
          // Individual sub-answers with proper numbering
          ...answerArray.map((ans, ansIndex) =>
            new Paragraph({
              children: [
                new TextRun({
                  text: `(${ansIndex + 1}) `,
                  bold: true,
                  size: 24,
                  font: 'Times New Roman'
                }),
                new TextRun({
                  text: ans,
                  size: 24,
                  font: 'Times New Roman'
                })
              ],
              spacing: { after: ansIndex === answerArray.length - 1 ? 300 : 120 },
              indent: { left: 400 },
              alignment: AlignmentType.LEFT
            })
          )
        ];
      }

      // Handle competency questions with array answers differently
      if (isCompetency && question.type === 'competency') {
        const answerArray = Array.isArray(question.answer)
          ? question.answer.map((ans: any) => cleanHTMLForDOCX(ans)) as string[]
          : [];

        return [
          // Question header with marks
          new Paragraph({
            children: [
              new TextRun({
                text: `Q.${index + 1}`,
                bold: true,
                size: 24,
                font: 'Times New Roman'
              }),
              ...(question.marks ? [
                new TextRun({
                  text: ` [${question.marks} ${question.marks === 1 ? 'mark' : 'marks'}]`,
                  bold: false,
                  size: 22,
                  font: 'Times New Roman',
                  color: '666666'
                })
              ] : [])
            ],
            spacing: { after: 160 },
            indent: { left: 0 },
            border: {
              bottom: {
                color: 'CCCCCC',
                space: 1,
                size: 6,
                style: BorderStyle.SINGLE
              }
            }
          }),
          // Individual sub-answers with proper numbering
          ...answerArray.map((ans, ansIndex) =>
            new Paragraph({
              children: [
                new TextRun({
                  text: `(${ansIndex + 1}) `,
                  bold: true,
                  size: 24,
                  font: 'Times New Roman'
                }),
                new TextRun({
                  text: ans,
                  size: 24,
                  font: 'Times New Roman'
                })
              ],
              spacing: { after: ansIndex === answerArray.length - 1 ? 300 : 120 },
              indent: { left: 400 },
              alignment: AlignmentType.LEFT
            })
          )
        ];
      } else {
        // For regular questions, format with improved structure
        let answerText = '';
        let explanationText = '';

        if (typeof question.answer === 'string') {
          answerText = cleanHTMLForDOCX(question.answer);

          // For MCQ questions, enhance the answer to include full option text
          if (isMCQ && question.options && Array.isArray(question.options)) {
            const answerUpper = answerText.trim().toUpperCase();
            let optionIndex = -1;

            // Check if answer is a letter (A, B, C, D)
            if (answerUpper.length === 1 && answerUpper >= 'A' && answerUpper <= 'Z') {
              optionIndex = answerUpper.charCodeAt(0) - 65;
            } else {
              optionIndex = question.options.findIndex(opt =>
                cleanHTMLForDOCX(opt).trim().toLowerCase() === answerText.trim().toLowerCase()
              );
            }

            // Format as "A. [Full option text]"
            if (optionIndex >= 0 && optionIndex < question.options.length) {
              const optionLetter = String.fromCharCode(65 + optionIndex);
              const optionText = cleanHTMLForDOCX(question.options[optionIndex]);
              answerText = `${optionLetter}. ${optionText}`;
            }
          }
        } else if (Array.isArray(question.answer)) {
          answerText = cleanHTMLForDOCX(question.answer[0] || 'Answer not available');
        } else if (typeof question.answer === 'object' && question.answer !== null) {
          if (question.answer.final_answer) {
            answerText = cleanHTMLForDOCX(question.answer.final_answer);
            if (question.answer.explanation) {
              explanationText = cleanHTMLForDOCX(question.answer.explanation);
            }
          } else {
            answerText = Object.entries(question.answer)
              .map(([key, value]) => `${key.replace(/_/g, ' ')}: ${typeof value === 'object' ? JSON.stringify(value) : String(value)}`)
              .join(', ');
          }
        } else {
          answerText = cleanHTMLForDOCX(String(question.answer));
        }

        const paragraphs = [];

        // Question header with marks
        paragraphs.push(
          new Paragraph({
            children: [
              new TextRun({
                text: `Q.${index + 1}`,
                bold: true,
                size: 24,
                font: 'Times New Roman'
              }),
              ...(question.marks ? [
                new TextRun({
                  text: ` [${question.marks} ${question.marks === 1 ? 'mark' : 'marks'}]`,
                  bold: false,
                  size: 22,
                  font: 'Times New Roman',
                  color: '666666'
                })
              ] : [])
            ],
            spacing: { after: 120 },
            indent: { left: 0 },
            border: {
              bottom: {
                color: 'CCCCCC',
                space: 1,
                size: 6,
                style: BorderStyle.SINGLE
              }
            }
          })
        );

        // Answer text - with special formatting for MCQ/Assertion-Reason
        if (isMCQ || isAssertionReason) {
          paragraphs.push(
            new Paragraph({
              children: [
                new TextRun({
                  text: answerText,
                  bold: true,
                  size: 24,
                  font: 'Times New Roman'
                })
              ],
              spacing: { after: explanationText ? 120 : 300 },
              indent: { left: 400 },
              alignment: AlignmentType.LEFT,
              shading: {
                fill: 'EBF5FF',
                type: ShadingType.CLEAR
              }
            })
          );
        } else {
          // Short/Long answer format
          paragraphs.push(
            new Paragraph({
              children: [
                new TextRun({
                  text: answerText,
                  size: 24,
                  font: 'Times New Roman'
                })
              ],
              spacing: { after: explanationText ? 120 : 240 },
              indent: { left: 400 },
              alignment: AlignmentType.LEFT
            })
          );

          // Add note for long answers
          if (question.marks && question.marks > 2) {
            paragraphs.push(
              new Paragraph({
                children: [
                  new TextRun({
                    text: 'Note: Award marks for any valid relevant points as per CBSE marking scheme.',
                    italics: true,
                    size: 20,
                    font: 'Times New Roman',
                    color: '666666'
                  })
                ],
                spacing: { after: 300 },
                indent: { left: 400 },
                alignment: AlignmentType.LEFT
              })
            );
          }
        }

        // Add explanation if available
        if (explanationText) {
          paragraphs.push(
            new Paragraph({
              children: [
                new TextRun({
                  text: `Explanation: `,
                  bold: true,
                  size: 22,
                  font: 'Times New Roman'
                }),
                new TextRun({
                  text: explanationText,
                  size: 22,
                  font: 'Times New Roman'
                })
              ],
              spacing: { after: 300 },
              indent: { left: 600 },
              alignment: AlignmentType.LEFT
            })
          );
        }

        return paragraphs;
      }
    }).flat(),

    // Important notes for evaluators
    new Paragraph({
      text: '',
      spacing: { after: 240 }
    }),

    new Paragraph({
      children: [
        new TextRun({
          text: 'Important Notes for Evaluators:',
          bold: true,
          size: 24,
          font: 'Times New Roman'
        })
      ],
      spacing: { after: 160 },
      shading: {
        fill: 'F5F5F5',
        type: ShadingType.CLEAR
      }
    }),

    new Paragraph({
      children: [
        new TextRun({
          text: '• Accept any other valid approach or answer as per CBSE guidelines',
          size: 22,
          font: 'Times New Roman'
        })
      ],
      spacing: { after: 80 },
      indent: { left: 200 }
    }),

    new Paragraph({
      children: [
        new TextRun({
          text: '• For numerical answers, allow minor variations due to rounding off',
          size: 22,
          font: 'Times New Roman'
        })
      ],
      spacing: { after: 80 },
      indent: { left: 200 }
    }),

    new Paragraph({
      children: [
        new TextRun({
          text: '• Give credit for partial attempts in long answer questions',
          size: 22,
          font: 'Times New Roman'
        })
      ],
      spacing: { after: 360 },
      indent: { left: 200 }
    }),

    // Footer section
    new Paragraph({
      text: '',
      spacing: { after: 240 }
    }),

    new Paragraph({
      children: [
        new TextRun({
          text: 'Question Paper Generator',
          size: 24,
          font: 'Times New Roman',
          color: '999999'
        })
      ],
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 }
    })
  ];

  // Split children into questions and answer key sections
  // Find the index where the page break before answer key is inserted
  const answerKeyStartIndex = children.findIndex((child, index) => {
    if (child instanceof Paragraph) {
      const paragraph = child as any;
      // Look for the page break paragraph (contains PageBreak)
      if (paragraph.children && paragraph.children.length > 0) {
        return paragraph.children.some((child: any) => child instanceof PageBreak);
      }
    }
    return false;
  });

  const questionChildren = children.slice(0, answerKeyStartIndex);
  const answerKeyChildren = children.slice(answerKeyStartIndex);

  // Create document with two sections - Questions and Answer Key on separate pages
  const doc = new Document({
    sections: [
      // Questions section
      {
        properties: {
          page: {
            margin: {
              top: 720,     // 0.5 inch - reduced for mobile
              right: 720,   // 0.5 inch - reduced for mobile
              bottom: 720,  // 0.5 inch - reduced for mobile
              left: 720     // 0.5 inch - reduced for mobile
            },
            size: {
              width: 12240,  // A4 width in twips
              height: 15840  // A4 height in twips
            }
          }
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: 'Created using qpcreator.com for free',
                    size: 24, // Increased to 12pt
                    color: '444444', // Darker gray for better visibility
                    font: 'Times New Roman',
                    bold: true, // Made bold
                    italics: true
                  })
                ],
                alignment: AlignmentType.CENTER,
                spacing: { before: 200 }
              })
            ]
          })
        },
        children: questionChildren
      },
      // Answer Key section (separate page)
      {
        properties: {
          page: {
            margin: {
              top: 720,     // 0.5 inch - reduced for mobile
              right: 720,   // 0.5 inch - reduced for mobile
              bottom: 720,  // 0.5 inch - reduced for mobile
              left: 720     // 0.5 inch - reduced for mobile
            },
            size: {
              width: 12240,  // A4 width in twips
              height: 15840  // A4 height in twips
            }
          }
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: 'Created using qpcreator.com for free',
                    size: 24, // Increased to 12pt
                    color: '444444', // Darker gray for better visibility
                    font: 'Times New Roman',
                    bold: true, // Made bold
                    italics: true
                  })
                ],
                alignment: AlignmentType.CENTER,
                spacing: { before: 200 }
              })
            ]
          })
        },
        children: answerKeyChildren
      }
    ]
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `${config.subject}_${config.className}_Question_Paper.docx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

