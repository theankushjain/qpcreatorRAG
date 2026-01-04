import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { GeneratedPaper } from '../types';
import { getTranslations, translateSectionName, translateInstruction, translateExamTitle, translateSubjectName, translateInstitutionName } from '../utils/languageTranslations';

// Configuration for PDF compression
const PDF_COMPRESSION_CONFIG = {
  maxFileSizeMB: 5, // Target maximum file size in MB
  jpegQuality: 0.85, // Initial JPEG quality
  minJpegQuality: 0.6, // Minimum JPEG quality
  scale: 1.5, // Canvas scale
  minScale: 1.0 // Minimum scale
};

// Helper function to clean HTML tags and convert to plain text for PDF/DOCX
function cleanHTMLForPDF(text: string): string {
  // Return empty string for null, undefined, or non-string values
  if (!text || typeof text !== 'string') return '';

  // First, convert HTML line breaks to actual line breaks
  let cleaned = text.replace(/<br\s*\/?>/gi, '\n');

  // Remove HTML tags but preserve content
  cleaned = cleaned.replace(/<[^>]*>/g, '');

  // Special handling for assertion-reason questions - simple formatting with line gap
  if (cleaned.includes('Assertion (A):') && cleaned.includes('Reason (R):')) {
    // Simple approach: just add line breaks before "Reason (R):" for proper spacing
    const reasonIndex = cleaned.indexOf('Reason (R):');
    if (reasonIndex > -1) {
      // Insert line breaks before "Reason (R):" to create gap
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

// Helper function to render answers consistently with improved formatting
function renderAnswerForPDF(answer: any, question?: any): string {
  if (typeof answer === 'string') {
    let answerText = cleanHTMLForPDF(answer);

    // For MCQ questions, enhance the answer to include full option text
    if (question && question.type === 'mcq' && question.options && Array.isArray(question.options)) {
      const answerUpper = answerText.trim().toUpperCase();
      let optionIndex = -1;

      // Check if answer is a letter (A, B, C, D)
      if (answerUpper.length === 1 && answerUpper >= 'A' && answerUpper <= 'Z') {
        optionIndex = answerUpper.charCodeAt(0) - 65; // A=0, B=1, C=2, D=3
      } else {
        // Try to find option by matching text
        optionIndex = question.options.findIndex((opt: string) =>
          cleanHTMLForPDF(opt).trim().toLowerCase() === answerText.trim().toLowerCase()
        );
      }

      // If we found a valid option index, format as "A. [Full option text]"
      if (optionIndex >= 0 && optionIndex < question.options.length) {
        const optionLetter = String.fromCharCode(65 + optionIndex); // Convert to A, B, C, D
        const optionText = cleanHTMLForPDF(question.options[optionIndex]);
        answerText = `<strong>${optionLetter}.</strong> ${optionText}`;
      }
    }

    return answerText;
  }

  // Handle arrays (for competency and comprehension questions with multiple answers)
  if (Array.isArray(answer)) {
    // For comprehension questions with sub-questions, render with proper numbering
    if (question && question.type === 'comprehension') {
      return answer.map((ans, index) =>
        `<div style="margin-bottom: 12px; padding-left: 20px;">
          <div style="margin-bottom: 4px;"><strong>(${index + 1})</strong></div>
          <div style="padding-left: 20px; line-height: 1.6;">${cleanHTMLForPDF(ans)}</div>
        </div>`
      ).join('');
    }

    // For competency questions
    return answer.map((ans, index) =>
      `<div style="margin-bottom: 8px; padding-left: 20px;">
        <strong>${index + 1}.</strong> ${cleanHTMLForPDF(ans)}
      </div>`
    ).join('');
  }

  if (typeof answer === 'object' && answer !== null) {
    // If it has a final_answer property, use that
    if (answer.final_answer) {
      let result = `<div style="margin-bottom: 8px;">${answer.final_answer}</div>`;
      if (answer.explanation) {
        result += `<div style="margin-bottom: 8px; padding-left: 20px; font-style: italic; color: #000000;">
          <strong>Explanation:</strong> ${answer.explanation}
        </div>`;
      }
      return result;
    }

    // If it's an object with other properties, render them
    return Object.entries(answer).map(([key, value]) =>
      `<div style="margin-bottom: 4px;">
        <strong>${key.replace(/_/g, ' ')}:</strong> ${typeof value === 'object' ? JSON.stringify(value) : String(value)}
      </div>`
    ).join('');
  }

  return String(answer);
}

// Helper to generate HTML for a single page (question table)
function generateQuestionPageHTML(paper: GeneratedPaper, startIndex: number = 0, endIndex?: number, showHeader: boolean = true): string {
  const { config, questions } = paper;
  const questionsToShow = questions.slice(startIndex, endIndex);

  // Initialize translations for language subjects
  const t = getTranslations(config.subject || '');

  // Helper to group questions by section for the current range
  const groupQuestionsBySection = () => {
    const grouped: { [key: string]: { questions: any[], sectionInfo: any, showHeader: boolean } } = {};
    let currentQuestionIndex = 0;

    config.sections.forEach(section => {
      const totalQuestionsInSection = section.questionCount + (section.optionalQuestions || 0);
      const sectionStart = currentQuestionIndex;
      const sectionEnd = currentQuestionIndex + totalQuestionsInSection;

      // Only include sections that have questions in our current range
      if (sectionEnd > startIndex && sectionStart < (endIndex || questions.length)) {
        const sectionStartInRange = Math.max(sectionStart, startIndex);
        const sectionEndInRange = Math.min(sectionEnd, endIndex || questions.length);

        if (sectionStartInRange < sectionEndInRange) {
          const sectionQuestions = questions.slice(sectionStartInRange, sectionEndInRange);
          // Only show section header if this is the start of the section (not a continuation)
          const showHeader = sectionStartInRange === sectionStart;

          grouped[section.name] = {
            questions: sectionQuestions,
            sectionInfo: section,
            showHeader: showHeader
          };
        }
      }

      currentQuestionIndex += totalQuestionsInSection;
    });

    return grouped;
  };

  const groupedSections = groupQuestionsBySection();

  return `
    <div style="font-family: Arial, sans-serif; max-width: 800px; background: #fff; padding: 20px 0 20px 0; line-height: 1.5;">
      <div style="padding: 0 30px;">
        ${showHeader ? `
        <!-- Header -->
        <div style="text-align: center; margin-bottom: 24px;">
          ${config.institutionName && config.institutionName.trim() ? `
          <h1 style="text-transform: uppercase; font-size: 18px; margin: 0 0 12px 0; color: #000000; font-weight: bold;">
            ${translateInstitutionName(config.institutionName, config.subject || '')}
          </h1>
          ` : ''}
          <h2 style="text-transform: uppercase; font-size: 16px; margin: 0 0 12px 0; color: #000000; font-weight: bold;">
            ${translateSubjectName(config.subject, config.subject || '')}
          </h2>
          <h3 style="font-size: 14px; margin: 0 0 12px 0; color: #000000; font-weight: bold;">
            ${t.class}: ${config.className}
          </h3>
          <h4 style="font-size: 13px; margin: 0 0 16px 0; color: #000000; font-weight: bold;">
            ${translateExamTitle(config.paperTitle || '', config.subject || '')}
          </h4>
          <div style="display: flex; justify-content: space-between; margin-top: 24px; font-size: 12px;">
            <span style="font-weight: bold;">${t.time.toUpperCase()}: ${config.totalTime} ${(config.totalTime > 1 ? t.hours : t.hour).toUpperCase()}</span>
            <span style="font-weight: bold;">${t.maximumMarks.toUpperCase()} – ${config.totalMarks}</span>
          </div>
          <!-- Horizontal line separator -->
          <div style="border-bottom: 2px solid #000; margin-top: 24px; margin-bottom: 20px;"></div>
        </div>
        <!-- Instructions -->
        ${config.instructions && config.instructions.length > 0 ? `
          <div style="margin-bottom: 32px;">
            <h4 style="font-weight: bold; margin-bottom: 16px; text-decoration: underline; font-size: 14px;">${t.generalInstructions}:</h4>
            <ul style="padding-left: 20px; color: #000000; font-size: 12px; line-height: 1.8;">
              ${config.instructions.map((inst: string) => `<li style="margin-bottom: 8px;">${translateInstruction(inst, config.subject || '')}</li>`).join('')}
            </ul>
          </div>
          ` : ''}
        ` : ''}
        <!-- Questions Table -->
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 12px;">
          <thead>
            <tr style="background-color: #f8f9fa;">
              <th style="border: 1px solid #dee2e6; padding: 10px; text-align: center; width: 50px; font-weight: bold;">${t.questionNumber}</th>
              <th style="border: 1px solid #dee2e6; padding: 10px; text-align: center; font-weight: bold;">${t.questions.toUpperCase()}</th>
              <th style="border: 1px solid #dee2e6; padding: 10px; text-align: center; width: 50px; font-weight: bold;">${t.marks.toUpperCase()}</th>
            </tr>
          </thead>
          <tbody>
            ${(() => {
      const tableRows: string[] = [];
      let globalQuestionIndex = startIndex;

      config.sections.forEach(section => {
        const sectionData = groupedSections[section.name];
        if (sectionData) {
          // Add section header only if this is the start of the section
          if (sectionData.showHeader) {
            const hasOptionalQuestions = (section.optionalQuestions || 0) > 0;
            const totalQuestions = section.questionCount + (section.optionalQuestions || 0);

            // Check if this is an assertion-reason section
            const isAssertionReason = section.name.toLowerCase().includes('assertion reason');

            tableRows.push(`
                      <tr style="border-bottom: 2px solid #666666;">
                        <td colspan="3" style="padding: 16px; text-align: center;">
                          <h4 style="font-size: 14px; font-weight: bold; color: #000000; margin: 0 0 4px 0;">
                            ${translateSectionName(section.name, config.subject || '').toUpperCase()}
                          </h4>
                          <p style="font-size: 12px; color: #000000; margin: 0;">
                            ${hasOptionalQuestions ?
                `${t.attemptAny} ${section.questionCount} ${t.outOf} ${totalQuestions} ${t.questions} (${section.questionCount} ${t.questions} × ${section.marksPerQuestion} ${section.marksPerQuestion > 1 ? t.marks : 'mark'} each)` :
                `${t.questions} ${globalQuestionIndex + 1} to ${globalQuestionIndex + sectionData.questions.length} (${sectionData.questions.length} ${t.questions} × ${section.marksPerQuestion} ${section.marksPerQuestion > 1 ? t.marks : 'mark'} each)`
              }
                          </p>
                          ${isAssertionReason ? `
                            <div style="margin-top: 12px; padding: 12px; background-color: #f8f9fa; border: 1px solid #dee2e6; border-radius: 4px; text-align: left;">
                              <p style="font-size: 11px; color: #000000; margin: 0 0 8px 0; font-weight: bold;">${t.generalInstructions}:</p>
                              <p style="font-size: 10px; color: #000000; margin: 0 0 4px 0;">${t.assertionReasonInstruction}</p>
                              <p style="font-size: 10px; color: #000000; margin: 0 0 8px 0;">${t.selectAppropriateOption}:</p>
                              <div style="margin-left: 12px;">
                                <p style="font-size: 10px; color: #000000; margin: 0 0 2px 0;"><strong>A.</strong> ${t.assertionReasonOptionA}</p>
                                <p style="font-size: 10px; color: #000000; margin: 0 0 2px 0;"><strong>B.</strong> ${t.assertionReasonOptionB}</p>
                                <p style="font-size: 10px; color: #000000; margin: 0 0 2px 0;"><strong>C.</strong> ${t.assertionReasonOptionC}</p>
                                <p style="font-size: 10px; color: #000000; margin: 0 0 0 0;"><strong>D.</strong> ${t.assertionReasonOptionD}</p>
                              </div>
                            </div>
                          ` : ''}
                        </td>
                      </tr>
                    `);
          }

          // Add questions for this section
          sectionData.questions.forEach((question, localIndex) => {
            // Handle comprehension questions with passage and sub-questions
            if (question.type === 'comprehension') {
              tableRows.push(`
                        <tr>
                          <td style="border: 1px solid #dee2e6; padding: 10px; text-align: center; vertical-align: top; width: 50px; font-weight: bold;">${globalQuestionIndex + 1}</td>
                          <td style="border: 1px solid #dee2e6; padding: 10px; vertical-align: top; line-height: 1.5;">
                            <div style="margin-bottom: 12px;">
                              <strong>${cleanHTMLForPDF(question.question)}</strong>
                            </div>
                            ${question.passage ? `
                              <div style="margin: 12px 0; padding: 12px; border-left: 3px solid #6c757d; font-style: italic; color: #495057;">
                                ${cleanHTMLForPDF(question.passage)}
                              </div>
                            ` : ''}
                            ${question.subQuestions && question.subQuestions.length > 0 ? `
                              <div style="margin-top: 12px; margin-left: 20px;">
                                ${question.subQuestions.map((subQ: string, subIdx: number) => `
                                  <div style="margin-bottom: 8px;">
                                    <strong>(${subIdx + 1})</strong> ${cleanHTMLForPDF(subQ)}
                                  </div>
                                `).join('')}
                              </div>
                            ` : ''}
                            ${question.options && Array.isArray(question.options) && question.options.length > 0 && typeof question.options[0] === 'object' && question.options[0].q ? `
                              <div style="margin-top: 12px; margin-left: 20px;">
                                ${question.options.map((mcqOption: any, mcqIdx: number) => `
                                  <div style="margin-bottom: 12px;">
                                    <div style="margin-bottom: 4px;"><strong>(${mcqIdx + 1})</strong> ${cleanHTMLForPDF(mcqOption.q)}</div>
                                    <div style="margin-left: 20px;">
                                      ${mcqOption.opts.map((opt: string, optIdx: number) => `
                                        <div style="margin-bottom: 2px;">${String.fromCharCode(65 + optIdx)}. ${cleanHTMLForPDF(opt)}</div>
                                      `).join('')}
                                    </div>
                                  </div>
                                `).join('')}
                              </div>
                            ` : ''}
                          </td>
                          <td style="border: 1px solid #dee2e6; padding: 10px; text-align: center; vertical-align: top; width: 50px; font-weight: bold;">${question.marks}</td>
                        </tr>
                      `);
            } else {
              // Handle regular questions (MCQ, short, long, etc.)
              tableRows.push(`
                        <tr>
                          <td style="border: 1px solid #dee2e6; padding: 10px; text-align: center; vertical-align: top; width: 50px; font-weight: bold;">${globalQuestionIndex + 1}</td>
                          <td style="border: 1px solid #dee2e6; padding: 10px; vertical-align: top; line-height: 1.5;">
                            <div style="margin-bottom: 8px;">
                              <strong>${cleanHTMLForPDF(question.question)}</strong>
                            </div>
                            ${question.options && question.options.length > 0 ? `
                              <div style="margin-left: 20px;">
                                ${question.options.map((option: string, optIndex: number) => `
                                  <div style="margin-bottom: 4px;">
                                    ${String.fromCharCode(65 + optIndex)}. ${option}
                                  </div>
                                `).join('')}
                              </div>
                            ` : ''}
                          </td>
                          <td style="border: 1px solid #dee2e6; padding: 10px; text-align: center; vertical-align: top; width: 50px; font-weight: bold;">${question.marks}</td>
                        </tr>
                      `);
            }
            globalQuestionIndex++;
          });
        }
      });

      return tableRows.join('');
    })()}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// Helper to generate HTML for the answer key page with improved formatting
function generateAnswerKeyHTML(paper: GeneratedPaper, startIndex: number = 0, endIndex?: number): string {
  const { config, questions } = paper;
  const questionsToShow = questions.slice(startIndex, endIndex);

  // Initialize translations for language subjects
  const t = getTranslations(config.subject || '');

  return `
    <div style="font-family: Arial, sans-serif; max-width: 800px; background: #fff; padding: 20px 0 20px 0; line-height: 1.5;">
      <div style="padding: 0 30px;">
        <h2 style="font-size: 16px; margin-bottom: 24px; color: #000000; text-align: center; border-bottom: 2px solid #000000; padding-bottom: 10px;">${t.answerKey.toUpperCase()}</h2>
        <div style="font-size: 12px; color: #000000; line-height: 1.6;">
          ${questionsToShow.map((question, index) => `
            <div style="margin-bottom: 24px; padding: 16px; border-left: 3px solid #3498db; background-color: #f8f9fa; border-radius: 4px;">
              <div style="margin-bottom: 10px;">
                <strong style="font-size: 13px; color: #000000;">Q${startIndex + index + 1}.</strong>
              </div>
              <div style="padding-left: 20px;">
                ${renderAnswerForPDF(question.answer, question)}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

// Helper to calculate content height
async function calculateContentHeight(html: string): Promise<number> {
  const tempDiv = document.createElement('div');
  tempDiv.style.position = 'absolute';
  tempDiv.style.left = '-9999px';
  tempDiv.style.top = '-9999px';
  tempDiv.style.width = '800px';
  tempDiv.style.backgroundColor = 'white';
  tempDiv.style.fontFamily = 'Arial, sans-serif';
  tempDiv.style.fontSize = '13px';
  tempDiv.style.lineHeight = '1.5';
  tempDiv.innerHTML = html;
  document.body.appendChild(tempDiv);

  await new Promise(resolve => setTimeout(resolve, 100));

  const height = tempDiv.scrollHeight;
  document.body.removeChild(tempDiv);

  return height;
}

// Helper to find optimal page breaks based on question boundaries
async function findQuestionPageBreaks(paper: GeneratedPaper): Promise<number[]> {
  const { questions } = paper;
  const pageBreaks: number[] = [];

  // Calculate header height (subject, class, title, time/marks, instructions) - only for first page
  const headerHTML = generateQuestionPageHTML(paper, 0, 0, true);
  const headerHeight = await calculateContentHeight(headerHTML);

  // Calculate height for questions without header (subsequent pages)
  const questionOnlyHTML = generateQuestionPageHTML(paper, 0, 0, false);
  const questionOnlyHeight = await calculateContentHeight(questionOnlyHTML);

  // Calculate usable height per page (A4 - margins)
  const pageHeight = 297; // A4 height in mm
  const marginTop = 2; // Extremely minimal margins for maximum space utilization
  const marginBottom = 2;
  const usableHeight = pageHeight - marginTop - marginBottom;

  // Convert pixels to mm (approximate)
  const pxPerMm = 3.78; // Rough conversion
  const usableHeightPx = usableHeight * pxPerMm;

  // Calculate average question height to estimate how many fit per page
  let totalQuestionHeight = 0;
  for (let i = 0; i < Math.min(5, questions.length); i++) {
    const questionHTML = generateQuestionPageHTML(paper, i, i + 1, false);
    const questionHeight = await calculateContentHeight(questionHTML);
    totalQuestionHeight += questionHeight;
  }
  const avgQuestionHeight = totalQuestionHeight / Math.min(5, questions.length);

  // Estimate how many questions can fit per page
  const availableHeightForQuestions = usableHeightPx - headerHeight;
  const estimatedQuestionsPerPage = Math.floor(availableHeightForQuestions / avgQuestionHeight);

  // Use a much more aggressive approach - try to fit significantly more questions per page
  let currentPageStart = 0;
  let questionsOnCurrentPage = 0;

  for (let i = 0; i < questions.length; i++) {
    questionsOnCurrentPage++;

    // Only check for page breaks when we have at least 1 question on current page
    if (questionsOnCurrentPage >= 1 && i < questions.length - 1) {
      // Calculate actual height for current page
      const showHeader = currentPageStart === 0;
      const currentPageHTML = generateQuestionPageHTML(paper, currentPageStart, i + 1, showHeader);
      const currentPageHeight = await calculateContentHeight(currentPageHTML);

      // Use different thresholds based on question type
      let threshold = 0.999; // Default aggressive threshold

      // Check if the next question is a competency or comprehension question
      if (i + 1 < questions.length) {
        if (questions[i + 1].type === 'competency') {
          // For competency questions, use a more conservative threshold to ensure they fit
          threshold = 0.85; // 85% threshold for competency questions
        } else if (questions[i + 1].type === 'comprehension') {
          // For comprehension questions, use even more conservative threshold (passage + sub-questions)
          threshold = 0.75; // 75% threshold for comprehension questions
        }
      }

      // Use the appropriate threshold for maximum space utilization
      if (currentPageHeight > usableHeightPx * threshold) {
        pageBreaks.push(i);
        currentPageStart = i;
        questionsOnCurrentPage = 0;
      }
    }
  }

  // Additional check: if we have very few page breaks, try to fit even more questions
  if (pageBreaks.length < questions.length / 3) {
    // Recalculate with even more aggressive approach
    const newPageBreaks: number[] = [];
    currentPageStart = 0;
    questionsOnCurrentPage = 0;

    for (let i = 0; i < questions.length; i++) {
      questionsOnCurrentPage++;

      // Only break if we absolutely must (99.9% threshold)
      if (questionsOnCurrentPage >= 2 && i < questions.length - 1) {
        const showHeader = currentPageStart === 0;
        const currentPageHTML = generateQuestionPageHTML(paper, currentPageStart, i + 1, showHeader);
        const currentPageHeight = await calculateContentHeight(currentPageHTML);

        // Use different thresholds based on question type
        let threshold = 0.9995; // Default aggressive threshold

        // Check if the next question is a competency question
        if (i + 1 < questions.length && questions[i + 1].type === 'competency') {
          // For competency questions, use a more conservative threshold
          threshold = 0.9; // 90% threshold for competency questions
        }

        if (currentPageHeight > usableHeightPx * threshold) {
          newPageBreaks.push(i);
          currentPageStart = i;
          questionsOnCurrentPage = 0;
        }
      }
    }

    // Use the more aggressive page breaks if they result in fewer breaks
    if (newPageBreaks.length <= pageBreaks.length) {
      return newPageBreaks;
    }
  }

  // Final check: Ensure competency questions don't get cut off
  const finalPageBreaks: number[] = [];
  currentPageStart = 0;

  for (let i = 0; i < questions.length; i++) {
    // Check if this is a competency question
    if (questions[i].type === 'competency') {
      // Calculate height for just this competency question
      const showHeader = currentPageStart === 0;
      const competencyHTML = generateQuestionPageHTML(paper, i, i + 1, showHeader);
      const competencyHeight = await calculateContentHeight(competencyHTML);

      // If competency question is too tall for remaining space, break before it
      if (competencyHeight > usableHeightPx * 0.8) {
        if (i > currentPageStart) {
          finalPageBreaks.push(i);
          currentPageStart = i;
        }
      }
    }
  }

  // Merge with existing page breaks
  const allPageBreaks = [...new Set([...pageBreaks, ...finalPageBreaks])].sort((a, b) => a - b);

  return allPageBreaks;
}

// Helper to find optimal page breaks for answer key (ensure no splitting)
async function findAnswerKeyPageBreaks(paper: GeneratedPaper): Promise<number[]> {
  const { questions } = paper;
  const pageBreaks: number[] = [];

  // Calculate usable height per page (A4 - margins)
  const pageHeight = 297; // A4 height in mm
  const marginTop = 10;
  const marginBottom = 10;
  const usableHeight = pageHeight - marginTop - marginBottom;

  // Convert pixels to mm (approximate)
  const pxPerMm = 3.78; // Rough conversion
  const usableHeightPx = usableHeight * pxPerMm;

  // Calculate average answer height
  let totalAnswerHeight = 0;
  for (let i = 0; i < Math.min(5, questions.length); i++) {
    const answerHTML = generateAnswerKeyHTML(paper, i, i + 1);
    const answerHeight = await calculateContentHeight(answerHTML);
    totalAnswerHeight += answerHeight;
  }
  const avgAnswerHeight = totalAnswerHeight / Math.min(5, questions.length);

  // Estimate how many answers can fit per page
  const estimatedAnswersPerPage = Math.floor(usableHeightPx / avgAnswerHeight);

  // Use conservative approach for answer key to avoid splitting
  let currentPageStart = 0;
  let answersOnCurrentPage = 0;

  for (let i = 0; i < questions.length; i++) {
    answersOnCurrentPage++;

    // If we've reached the estimated limit, check if we need a page break
    if (answersOnCurrentPage >= estimatedAnswersPerPage && i < questions.length - 1) {
      // Calculate actual height for current page
      const currentPageHTML = generateAnswerKeyHTML(paper, currentPageStart, i + 1);
      const currentPageHeight = await calculateContentHeight(currentPageHTML);

      // Use conservative threshold for answer key to ensure no splitting
      if (currentPageHeight > usableHeightPx * 0.85) {
        pageBreaks.push(i);
        currentPageStart = i;
        answersOnCurrentPage = 0;
      }
    }
  }

  return pageBreaks;
}

// Helper to render HTML to canvas and add to PDF (single page only)
async function renderHTMLToPDFPage(html: string, pdf: jsPDF, addPage: boolean): Promise<void> {
  const tempDiv = document.createElement('div');
  tempDiv.style.position = 'absolute';
  tempDiv.style.left = '-9999px';
  tempDiv.style.top = '-9999px';
  tempDiv.style.width = '800px';
  tempDiv.style.backgroundColor = 'white';
  tempDiv.style.fontFamily = 'Arial, sans-serif';
  tempDiv.style.fontSize = '12px'; // Reduced from 13px to 12px
  tempDiv.style.lineHeight = '1.4'; // Reduced from 1.5 to 1.4
  tempDiv.style.padding = '10px'; // Add padding to prevent edge clipping
  tempDiv.innerHTML = html;
  document.body.appendChild(tempDiv);

  await new Promise(resolve => setTimeout(resolve, 100));

  const canvas = await html2canvas(tempDiv, {
    width: tempDiv.offsetWidth,
    height: tempDiv.scrollHeight,
    scale: PDF_COMPRESSION_CONFIG.scale,
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false, // Disable logging for better performance
    allowTaint: false,
    foreignObjectRendering: false // Disable for better compression
  });

  document.body.removeChild(tempDiv);

  // Use JPEG compression instead of PNG for much smaller file size
  const imgData = canvas.toDataURL('image/jpeg', PDF_COMPRESSION_CONFIG.jpegQuality);
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  const marginTop = 2; // Extremely minimal margins for maximum space utilization
  const marginBottom = 2;
  const marginLeft = 12;
  const marginRight = 12;
  const usableWidth = pageWidth - marginLeft - marginRight;
  const usableHeight = pageHeight - marginTop - marginBottom;

  const pxPerMm = canvas.width / usableWidth;
  const imgHeightMm = canvas.height / pxPerMm;

  // Add new page if requested
  if (addPage) pdf.addPage();

  // If content fits in one page, add it directly
  if (imgHeightMm <= usableHeight) {
    pdf.addImage(
      imgData,
      'PNG',
      marginLeft,
      marginTop,
      usableWidth,
      imgHeightMm
    );
  } else {
    // If content is too tall, we need to split it intelligently
    // This should not happen with our page break logic, but handle it gracefully
    // Add the image and let it overflow (better than duplication)
    pdf.addImage(
      imgData,
      'PNG',
      marginLeft,
      marginTop,
      usableWidth,
      imgHeightMm
    );
  }

  // Add watermark text at the bottom of the page
  pdf.saveGraphicsState();
  pdf.setTextColor(100, 100, 100); // Darker gray for better visibility
  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'bolditalic');
  const watermarkText = 'Created using qpcreator.com for free';
  const textWidth = pdf.getStringUnitWidth(watermarkText) * 10 / pdf.internal.scaleFactor;
  const x = (pageWidth - textWidth) / 2;
  const y = pageHeight - 10; // 10mm from bottom (safer for printing)
  pdf.text(watermarkText, x, y);
  pdf.restoreGraphicsState();
}

// Function to generate highly compressed PDF
export async function generateCompressedPDF(
  paper: GeneratedPaper,
  onProgress?: (progress: number, message?: string) => void
): Promise<Blob> {
  // Use more aggressive compression settings
  const originalConfig = { ...PDF_COMPRESSION_CONFIG };
  PDF_COMPRESSION_CONFIG.jpegQuality = 0.7;
  PDF_COMPRESSION_CONFIG.scale = 1.2;
  PDF_COMPRESSION_CONFIG.maxFileSizeMB = 3;

  try {
    const result = await generateUnicodePDF(paper, onProgress);
    return result;
  } finally {
    // Restore original config
    Object.assign(PDF_COMPRESSION_CONFIG, originalConfig);
  }
}

// Main function to generate Unicode PDF with proper page breaks
export async function generateUnicodePDF(
  paper: GeneratedPaper,
  onProgress?: (progress: number, message?: string) => void
): Promise<Blob> {
  if (onProgress) onProgress(0.1, 'Calculating page breaks...');

  // Find optimal page breaks
  const pageBreaks = await findQuestionPageBreaks(paper);

  if (onProgress) onProgress(0.2, 'Rendering question pages...');

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true, // Enable PDF compression
    precision: 2 // Reduce precision for smaller file size
  });
  const { questions } = paper;

  // Render question pages
  let startIndex = 0;
  for (let i = 0; i <= pageBreaks.length; i++) {
    const endIndex = i < pageBreaks.length ? pageBreaks[i] : questions.length;

    if (startIndex < endIndex) {
      const showHeader = i === 0; // Only show header on first page
      const html = generateQuestionPageHTML(paper, startIndex, endIndex, showHeader);
      await renderHTMLToPDFPage(html, pdf, i > 0);
    }

    startIndex = endIndex;
  }

  if (onProgress) onProgress(0.7, 'Rendering answer key...');

  // Find optimal page breaks for answer key (separate from question pages)
  const answerKeyPageBreaks = await findAnswerKeyPageBreaks(paper);

  // Render answer key pages
  startIndex = 0;
  for (let i = 0; i <= answerKeyPageBreaks.length; i++) {
    const endIndex = i < answerKeyPageBreaks.length ? answerKeyPageBreaks[i] : questions.length;

    if (startIndex < endIndex) {
      const html = generateAnswerKeyHTML(paper, startIndex, endIndex);
      await renderHTMLToPDFPage(html, pdf, true);
    }

    startIndex = endIndex;
  }

  if (onProgress) onProgress(0.95, 'Compressing PDF...');

  // Generate blob with compression options
  const pdfData = pdf.output('arraybuffer');
  const blob = new Blob([pdfData], { type: 'application/pdf' });

  // Check file size and optimize if necessary
  const fileSizeMB = blob.size / (1024 * 1024);
  if (fileSizeMB > PDF_COMPRESSION_CONFIG.maxFileSizeMB) {
  }

  // Create download link and trigger download
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${paper.config.paperTitle || 'Question Paper'}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return blob;
}

// For previewing in browser
export function createUnicodePreview(paper: GeneratedPaper): string {
  return generateQuestionPageHTML(paper) + '<div style="page-break-before: always"></div>' + generateAnswerKeyHTML(paper);
}

export default generateUnicodePDF;

