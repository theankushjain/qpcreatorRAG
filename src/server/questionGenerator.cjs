/**
* QUESTION GENERATOR MODULE
* 
* This module is the core AI engine of QPCreator. It handles the generation 
* of educational questions using Large Language Models (LLMs) via OpenRouter.
* 
* CORE RESPONSIBILITIES:
* 1. Prompt Engineering: Constructs detailed, context-aware prompts for various question types (MCQ, Competency, Assertion-Reason, etc.).
* 2. LLM Interaction: Manages API calls, handles rate limits, and implements a robust fallback mechanism with multiple API keys.
* 3. JSON Enforcement: Ensures the AI output is strictly formatted as valid JSON, using aggressive repair strategies for malformed responses.
* 4. Streaming Response: Implements a generator function to stream progress updates to the frontend during long-running generation tasks.
* 5. Bloom's Taxonomy: Distributes questions across cognitive levels (Remember, Understand, Apply, Analyze, Evaluate, Create) based on educational board standards.
* 
* KEY FEATURES:
* - "Whole Syllabus" Mode: Intelligently selects diverse topics to cover the entire curriculum.
* - Competency Question Support: Generates complex case-based questions with 5 sub-questions.
* - Deduplication: Uses Jaccard similarity to prevent repetitive questions.
* - API Key Rotation: Automatically switches keys on rate limits or errors.
*/
// OpenRouter API configuration
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

// Helper function to generate unique IDs
const generateUniqueId = (prefix, sectionName, questionNumber) => {
  return `${prefix}-${sectionName}-${questionNumber}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

// Fallback API keys system
const FALLBACK_API_KEYS = [
  // Environment variables (for production flexibility)
  process.env.OPENROUTER_API_KEY,
  process.env.OPENROUTER_API_KEY_2,
  process.env.OPENROUTER_API_KEY_3,
  process.env.OPENROUTER_API_KEY_4,
  process.env.OPENROUTER_API_KEY_5,
  process.env.OPENROUTER_API_KEY_6,
  process.env.OPENROUTER_API_KEY_7,
  process.env.OPENROUTER_API_KEY_8,
  process.env.OPENROUTER_API_KEY_9,
  process.env.OPENROUTER_API_KEY_10,
  process.env.OPENROUTER_API_KEY_11,
  process.env.OPENROUTER_API_KEY_12,
  process.env.OPENROUTER_API_KEY_13
].filter(Boolean); // Remove undefined values

// Function to get API keys with environment-based priority
const getApiKeysWithPriority = () => {
  // Filter out undefined keys and return only valid ones
  const validKeys = FALLBACK_API_KEYS.filter(key => key && key.trim().length > 0);


  return validKeys;
};

// Initialize API Key Manager
const FirestoreApiKeyManager = require('./firestoreApiKeyManager.cjs');
const keyManager = FirestoreApiKeyManager.getInstance();

// Initialize keys on startup
let keysInitialized = false;
const initializeKeys = async () => {
  if (!keysInitialized) {
    const allKeys = getApiKeysWithPriority();
    await keyManager.initializeKeys(allKeys);
    keysInitialized = true;
  }
};

// Function to get API keys that are not currently rate limited
const getWorkingApiKeys = async () => {
  await initializeKeys();

  // Get prioritized active keys from database (excludes rate-limited and invalid keys)
  const activeKeys = await keyManager.getPrioritizedActiveKeys();




  if (activeKeys.length > 0) {
    return activeKeys;
  }

  // Fallback: If no active keys in database, do basic format validation on all keys

  const allKeys = getApiKeysWithPriority();


  const workingKeys = [];

  for (const key of allKeys) {
    try {
      // Simple test - just check if key exists and is valid format
      const isValid = key && key.startsWith('sk-or-v1-') && key.length > 20;
      if (isValid) {
        workingKeys.push(key);
      }
    } catch (error) {

    }
  }


  return workingKeys;
};

// Bloom's Taxonomy Distribution based on Board (as per latest sample papers)
const BLOOMS_TAXONOMY_DISTRIBUTION = {
  'CBSE': {
    // Based on CBSE Competency-Based Sample Papers 2024-25
    remember: 20,    // Remembering/Knowledge - 20%
    understand: 25,  // Understanding/Comprehension - 25%
    apply: 30,       // Application - 30%
    analyze: 15,     // Analysis - 15%
    evaluate: 7,     // Evaluation - 7%
    create: 3        // Creation - 3%
  },
  'ICSE': {
    // Based on ICSE/ISC Latest Curriculum 2024
    remember: 15,    // Knowledge - 15%
    understand: 20,  // Understanding - 20%
    apply: 35,       // Application - 35%
    analyze: 20,     // Analysis - 20%
    evaluate: 7,     // Evaluation - 7%
    create: 3        // Synthesis/Creation - 3%
  },
  'State Board': {
    // General State Board Pattern
    remember: 25,    // Knowledge - 25%
    understand: 30,  // Understanding - 30%
    apply: 25,       // Application - 25%
    analyze: 12,     // Analysis - 12%
    evaluate: 5,     // Evaluation - 5%
    create: 3        // Creation - 3%
  },
  'IB': {
    // International Baccalaureate Focus
    remember: 10,    // Knowledge - 10%
    understand: 15,  // Comprehension - 15%
    apply: 25,       // Application - 25%
    analyze: 25,     // Analysis - 25%
    evaluate: 15,    // Evaluation - 15%
    create: 10       // Synthesis - 10%
  },
  'Cambridge': {
    // Cambridge Assessment Pattern
    remember: 12,    // Knowledge - 12%
    understand: 18,  // Understanding - 18%
    apply: 30,       // Application - 30%
    analyze: 22,     // Analysis - 22%
    evaluate: 12,    // Evaluation - 12%
    create: 6        // Innovation - 6%
  }
};

// Function to get Bloom's level distribution for a board
const getBloomsDistribution = (board) => {
  const normalizedBoard = board?.toUpperCase() || 'CBSE';

  // Check for exact match
  if (BLOOMS_TAXONOMY_DISTRIBUTION[board]) {
    return BLOOMS_TAXONOMY_DISTRIBUTION[board];
  }

  // Check for partial matches
  if (normalizedBoard.includes('CBSE') || normalizedBoard.includes('NCERT')) {
    return BLOOMS_TAXONOMY_DISTRIBUTION['CBSE'];
  }
  if (normalizedBoard.includes('ICSE') || normalizedBoard.includes('ISC')) {
    return BLOOMS_TAXONOMY_DISTRIBUTION['ICSE'];
  }
  if (normalizedBoard.includes('STATE')) {
    return BLOOMS_TAXONOMY_DISTRIBUTION['State Board'];
  }
  if (normalizedBoard.includes('IB') || normalizedBoard.includes('INTERNATIONAL')) {
    return BLOOMS_TAXONOMY_DISTRIBUTION['IB'];
  }
  if (normalizedBoard.includes('CAMBRIDGE') || normalizedBoard.includes('IGCSE')) {
    return BLOOMS_TAXONOMY_DISTRIBUTION['Cambridge'];
  }

  // Default to CBSE
  return BLOOMS_TAXONOMY_DISTRIBUTION['CBSE'];
};

// Function to distribute questions across Bloom's levels
const distributeBloomsLevels = (totalQuestions, board) => {
  const distribution = getBloomsDistribution(board);
  const result = {};

  let remaining = totalQuestions;
  const levels = ['remember', 'understand', 'apply', 'analyze', 'evaluate', 'create'];

  // Calculate actual counts for each level
  levels.forEach((level, index) => {
    if (index === levels.length - 1) {
      // Last level gets remaining questions
      result[level] = remaining;
    } else {
      const count = Math.round((distribution[level] / 100) * totalQuestions);
      result[level] = count;
      remaining -= count;
    }
  });

  return result;
};

// Function to get the next available API key from working keys only
const getNextAvailableApiKey = async () => {
  const workingKeys = await getWorkingApiKeys();

  // If we have working keys, cycle through them
  if (workingKeys.length > 0) {
    // Simple round-robin selection
    const currentIndex = Math.floor(Math.random() * workingKeys.length);
    return workingKeys[currentIndex];
  }

  // Fallback to first key if no working keys found
  const prioritizedKeys = getApiKeysWithPriority();
  return prioritizedKeys[0];
};

// Function to assign API keys to sections for parallel processing
const assignKeysToSections = async (sections) => {
  // Get prioritized active keys from database (sorted by performance)
  const keyManager = require('./firestoreApiKeyManager.cjs').getInstance();
  const activeKeys = await keyManager.getPrioritizedActiveKeys();

  if (activeKeys.length === 0) {

    return sections.map(section => ({ ...section, assignedKey: null }));
  }



  return sections.map((section, index) => {
    // Assign keys in round-robin fashion from active keys only
    const assignedKey = activeKeys[index % activeKeys.length];
    const keyEnd = assignedKey.slice(-8);



    return {
      ...section,
      assignedKey,
      keyEnd
    };
  });
};

// Function to mark an API key as rate limited (now uses database)
const markApiKeyRateLimited = async (apiKey, errorMessage) => {
  await keyManager.markKeyRateLimited(apiKey, errorMessage);
};

// Function to clear all rate limits (now uses database)
const clearAllRateLimits = async () => {
  await keyManager.clearAllRateLimits();
};

// Log API key status on startup
const prioritizedKeys = getApiKeysWithPriority();

/**
 * Creates an OpenRouter client with built-in resilience and fallback mechanisms.
 * 
 * STRATEGY:
 * 1. Initializes with a pool of API keys (from Env + Fallbacks).
 * 2. Prioritizes keys based on their health status (tracked in Firestore).
 * 3. Implements automatic rotation: If a key fails (429 Rate Limit, 402 No Credit), it is marked as such and the next key is tried immediately.
 * 4. Retries: Silent retries ensure the user rarely sees an API error unless ALL keys are exhausted.
 * 
 * @returns {Object} An object with a chat.completions.create method that handles the complexity.
 */
const makeClient = async () => {
  const fetch = (await import('node-fetch')).default;

  const makeRequest = async (apiKey, params) => {
    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://qpapercreator.com',
        'X-Title': 'QPCreator Question Paper Generator'
      },
      body: JSON.stringify(params)
    });

    if (!response.ok) {
      const errorText = await response.text();

      // Handle different error types and update database accordingly
      if (response.status === 429) {
        await keyManager.markKeyRateLimited(apiKey, `Rate limited: ${errorText}`);
        throw new Error('RATE_LIMIT');
      }
      if (response.status === 402) {
        await keyManager.markKeyInsufficientCredit(apiKey, `Insufficient credit: ${errorText}`);
        throw new Error('INSUFFICIENT_CREDIT');
      }
      if (response.status === 401 || response.status === 403) {
        await keyManager.markKeyInvalid(apiKey, `Invalid key: ${errorText}`);
        throw new Error('INVALID_KEY');
      }

      // For other errors, mark as error but don't rate limit
      await keyManager.updateKeyStatus(apiKey, 'error');
      throw new Error(`API_ERROR_${response.status}: ${errorText}`);
    }

    return await response.json();
  };

  return {
    chat: {
      completions: {
        create: async (params) => {
          // Get only working API keys upfront
          const workingKeys = await getWorkingApiKeys();

          if (workingKeys.length === 0) {
            throw new Error('No working API keys available. Please try again later.');
          }

          let lastError = null;

          // Try each working API key (much faster than trying all keys)
          for (let attempt = 0; attempt < workingKeys.length; attempt++) {
            const apiKey = workingKeys[attempt];

            try {
              const result = await makeRequest(apiKey, params);

              // Mark key as successful in database
              await keyManager.markKeySuccess(apiKey);

              return result;
            } catch (error) {
              lastError = error;

              if (error.message.includes('RATE_LIMIT')) {
                // mark already performed in makeRequest; proceed to next
                continue;
              }
              if (error.message.includes('INSUFFICIENT_CREDIT')) {
                continue;
              }
              // For other errors, stop and surface
              throw error;
            }
          }

          // If we get here, all working keys are now rate limited
          throw new Error('All working API keys are currently rate limited. Please try again later.');
        }
      }
    }
  };
};

// Helper function to calculate Jaccard similarity between two texts
const calculateJaccardSimilarity = (text1, text2) => {
  const words1 = new Set(text1.toLowerCase().split(/\s+/));
  const words2 = new Set(text2.toLowerCase().split(/\s+/));

  const intersection = new Set([...words1].filter(x => words2.has(x)));
  const union = new Set([...words1, ...words2]);

  return intersection.size / union.size;
};

// Helper function to check if a question has high similarity with existing questions
const hasHighSimilarity = (questionText, existingTexts, threshold = 0.6) => {
  return existingTexts.some(existingText =>
    calculateJaccardSimilarity(questionText, existingText) > threshold
  );
};

/**
 * JSON REPAIR & CLEANING STRATEGY
 * 
 * LLMs often struggle to output perfect JSON, especially for complex structures.
 * This function acts as a robust sanitation layer:
 * 1. Markdown Removal: Strips ```json code blocks.
 * 2. Unicode Normalization: Replaces smart quotes and problematic characters.
 * 3. Aggressive Repair (via repairJson):
 *    - Fixes incomplete arrays (common in streaming interruption).
 *    - Repairs broken competency question formats.
 *    - Reconstructs valid JSON from truncated responses.
 * 
 * @param {string} content - The raw string response from the LLM.
 * @returns {string} Cleaned and valid JSON string (or best effort).
 */
const cleanJsonResponse = (content) => {
  // Remove markdown code blocks if present
  let cleaned = content.trim();

  // Remove ```json and ``` if present
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.substring(7);
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.substring(3);
  }

  if (cleaned.endsWith('```')) {
    cleaned = cleaned.substring(0, cleaned.length - 3);
  }

  // Remove any remaining backticks
  cleaned = cleaned.replace(/^`+|`+$/g, '');

  // Handle Unicode characters that might cause issues
  // Replace problematic Unicode characters with safe equivalents
  cleaned = cleaned
    .replace(/[""]/g, '"')  // Replace smart quotes
    .replace(/['']/g, "'")  // Replace smart apostrophes
    .replace(/â€¦/g, '...')   // Replace ellipsis
    .replace(/â€“/g, '-')     // Replace en dash
    .replace(/â€”/g, '--');   // Replace em dash

  // Handle the specific case where JSON starts with ```json
  if (cleaned.includes('```json')) {
    const jsonStart = cleaned.indexOf('```json') + 7;
    const jsonEnd = cleaned.lastIndexOf('```');
    if (jsonEnd > jsonStart) {
      cleaned = cleaned.substring(jsonStart, jsonEnd);
    }
  }

  // Enhanced JSON repair for common AI response issues
  cleaned = repairJson(cleaned);

  return cleaned.trim();
};

// Advanced JSON repair function
const repairJson = (jsonString) => {
  let repaired = jsonString.trim();

  // âœ… CRITICAL FIX: Try parsing FIRST before any "repairs"
  // The AI usually provides valid JSON - don't break it!
  try {
    JSON.parse(repaired);
    return repaired; // JSON is valid, return as-is
  } catch (e) {
    // JSON is broken, continue with repairs
  }

  // âŒ REMOVED: LaTeX double-escaping - this was breaking valid LaTeX!
  // The AI already provides properly escaped JSON
  // Do NOT add extra backslashes - it creates \\f\\frac instead of \frac

  // âŒ DISABLED: ALL REPAIR STRATEGIES - They were FALSE-POSITIVE destroying valid JSON!
  // The problem: Strategy 2 checks for `'], "answer"'` but AI sends `"], "answer"` (no space!)
  // This caused valid `"options": ["A","B","C","D"]` to be replaced with `[]`
  // And valid `"answer": "A"` to be replaced with `"answer": "Answer not available"`

  // If JSON parsing failed above, it means it's genuinely broken
  // In that case, return the original and let the calling code handle the error

  return repaired;

  // Strategy 6: Handle incomplete answer arrays in new competency format
  if (repaired.includes('"answer": [') && repaired.includes('"options": [')) {
    // This is a competency question with incomplete answer array
    try {
      // Find the answer array and check if it's properly closed
      const answerArrayStart = repaired.indexOf('"answer": [') + 10;
      const answerArrayEnd = repaired.indexOf(']', answerArrayStart);

      // Check if answer array is incomplete or not properly closed
      if (answerArrayEnd === -1 || answerArrayEnd < answerArrayStart) {
        // Answer array is not properly closed, try to fix it
        const optionsArrayStart = repaired.indexOf('"options": [') + 12;
        const optionsArrayEnd = repaired.indexOf(']', optionsArrayStart);

        if (optionsArrayEnd > optionsArrayStart) {
          // Extract the options to count how many answers we need
          const optionsContent = repaired.substring(optionsArrayStart, optionsArrayEnd + 1);
          const optionsCount = (optionsContent.match(/"/g) || []).length / 2; // Count quoted strings

          // Find where the answer array content starts
          const answerContentStart = repaired.indexOf('"', answerArrayStart);
          const answerContent = repaired.substring(answerContentStart);

          // Extract existing answers
          const existingAnswers = [];
          const answerMatches = [...answerContent.matchAll(/"([^"]*(?:"[^"]*)*[^"]*?)"/g)];

          for (const match of answerMatches) {
            if (match[1] && match[1].trim()) {
              existingAnswers.push(match[1].trim());
            }
          }

          // Fill missing answers with placeholders
          while (existingAnswers.length < optionsCount) {
            existingAnswers.push("Answer not available - please regenerate");
          }

          // Reconstruct the answer array
          const answerArray = existingAnswers.map(ans => `"${ans.replace(/"/g, '\\"')}"`).join(', ');

          // Replace the incomplete answer array
          const beforeAnswer = repaired.substring(0, answerArrayStart);
          const afterAnswer = repaired.substring(answerArrayStart + repaired.substring(answerArrayStart).indexOf(']') + 1);
          repaired = beforeAnswer + `[${answerArray}]` + afterAnswer;
        }
      } else {
        // Answer array exists but might be incomplete - check if it has enough answers
        const optionsArrayStart = repaired.indexOf('"options": [') + 12;
        const optionsArrayEnd = repaired.indexOf(']', optionsArrayStart);

        if (optionsArrayEnd > optionsArrayStart) {
          // Count options
          const optionsContent = repaired.substring(optionsArrayStart, optionsArrayEnd + 1);
          const optionsCount = (optionsContent.match(/"/g) || []).length / 2;

          // Count answers in the existing array
          const answerContent = repaired.substring(answerArrayStart, answerArrayEnd + 1);
          const answerCount = (answerContent.match(/"/g) || []).length / 2;

          // If we have fewer answers than options, fill the missing ones
          if (answerCount < optionsCount) {
            const existingAnswers = [];
            const answerMatches = [...answerContent.matchAll(/"([^"]*(?:"[^"]*)*[^"]*?)"/g)];

            for (const match of answerMatches) {
              if (match[1] && match[1].trim()) {
                existingAnswers.push(match[1].trim());
              }
            }

            // Fill missing answers with placeholders
            while (existingAnswers.length < optionsCount) {
              existingAnswers.push("Answer not available - please regenerate");
            }

            // Reconstruct the answer array
            const answerArray = existingAnswers.map(ans => `"${ans.replace(/"/g, '\\"')}"`).join(', ');

            // Replace the incomplete answer array
            const beforeAnswer = repaired.substring(0, answerArrayStart);
            const afterAnswer = repaired.substring(answerArrayEnd + 1);
            repaired = beforeAnswer + `[${answerArray}]` + afterAnswer;
          }
        }
      }
    } catch (e) {
    }
  }

  // Strategy 7: Handle completely truncated JSON responses
  if (repaired.includes('"answer": [') && repaired.includes('"options": [')) {
    // Check if the JSON is completely truncated (no closing braces)
    const openBraces = (repaired.match(/\{/g) || []).length;
    const closeBraces = (repaired.match(/\}/g) || []).length;

    if (openBraces > closeBraces) {
      // JSON is incomplete, try to complete it
      try {
        const optionsArrayStart = repaired.indexOf('"options": [') + 12;
        const optionsArrayEnd = repaired.indexOf(']', optionsArrayStart);

        if (optionsArrayEnd > optionsArrayStart) {
          // Count options
          const optionsContent = repaired.substring(optionsArrayStart, optionsArrayEnd + 1);
          const optionsCount = (optionsContent.match(/"/g) || []).length / 2;

          // Find the answer array start
          const answerArrayStart = repaired.indexOf('"answer": [') + 10;
          const answerContent = repaired.substring(answerArrayStart);

          // Extract any existing answers
          const existingAnswers = [];
          const answerMatches = [...answerContent.matchAll(/"([^"]*(?:"[^"]*)*[^"]*?)"/g)];

          for (const match of answerMatches) {
            if (match[1] && match[1].trim()) {
              existingAnswers.push(match[1].trim());
            }
          }

          // Fill missing answers with placeholders
          while (existingAnswers.length < optionsCount) {
            existingAnswers.push("Answer not available - please regenerate");
          }

          // Reconstruct the complete JSON
          const answerArray = existingAnswers.map(ans => `"${ans.replace(/"/g, '\\"')}"`).join(', ');

          // Find where to cut off the incomplete content
          const cutPoint = repaired.indexOf('"answer": [') + 10;
          const beforeAnswer = repaired.substring(0, cutPoint);

          // Complete the JSON structure
          repaired = beforeAnswer + `[${answerArray}], "marks": 1, "section": "General", "type": "competency", "topics": ["General"]}`;
        }
      } catch (e) {
      }
    }
  }

  // Strategy 7: Handle competency questions with string answers instead of array
  if (repaired.includes('"answer": "') && repaired.includes('"options": [')) {
    // This is a competency question but answer is a string instead of array
    try {
      // Find the answer string and convert it to an array
      const answerStringMatch = repaired.match(/"answer":\s*"([^"]*(?:\\.[^"]*)*)"/);
      if (answerStringMatch) {
        const answerString = answerStringMatch[1];
        // Try to split by common separators or create 5 placeholder answers
        let answers = [];

        // Try to split by numbered patterns (1., 2., etc.)
        const numberedSplit = answerString.split(/\d+\.\s*/).filter(s => s.trim());
        if (numberedSplit.length >= 4) {
          answers = numberedSplit.map(ans => ans.trim()).filter(ans => ans);
        } else {
          // Create 5 placeholder answers if we can't parse
          answers = [
            "Answer not available - please regenerate",
            "Answer not available - please regenerate",
            "Answer not available - please regenerate",
            "Answer not available - please regenerate",
            "Answer not available - please regenerate"
          ];
        }

        // Replace the string answer with array
        const answerArray = JSON.stringify(answers);
        repaired = repaired.replace(/"answer":\s*"([^"]*(?:\\.[^"]*)*)"/, `"answer": ${answerArray}`);
      }
    } catch (fixError) {
    }
  }

  // Strategy 7.5: Fix competency questions that have sub-questions in the question field
  if (repaired.includes('"type": "competency"') && repaired.includes('"question":') && !repaired.includes('"options": [')) {
    try {
      const parsed = JSON.parse(repaired);
      if (parsed.type === 'competency' && parsed.question && !parsed.options) {



        // Try to extract sub-questions from the question field
        const questionText = parsed.question;
        const subQuestions = [];

        // Look for numbered patterns (1., 2., 3., etc.)
        const numberedMatches = questionText.match(/\d+\.\s*[^0-9]+?(?=\d+\.|$)/g);
        if (numberedMatches && numberedMatches.length >= 4) {
          // Extract the scenario (everything before the first numbered question)
          const scenarioMatch = questionText.match(/^([^0-9]+?)(?=\d+\.)/);
          const scenario = scenarioMatch ? scenarioMatch[1].trim() : "Scenario not available - please regenerate";

          // Extract sub-questions
          numberedMatches.forEach(match => {
            const cleanQuestion = match.replace(/^\d+\.\s*/, '').trim();
            if (cleanQuestion.length > 10) {
              subQuestions.push(cleanQuestion);
            }
          });

          if (subQuestions.length >= 4) {
            // Create proper competency format
            const fixedQuestion = {
              question: scenario,
              options: subQuestions.slice(0, 5),
              answer: parsed.answer || ["Answer not available - please regenerate", "Answer not available - please regenerate", "Answer not available - please regenerate", "Answer not available - please regenerate", "Answer not available - please regenerate"],
              marks: parsed.marks || 1,
              section: parsed.section || "Competency Based Questions",
              type: "competency",
              topics: parsed.topics || ["General"]
            };
            return JSON.stringify(fixedQuestion);
          }
        }
      }
    } catch (fixError) {

    }
  }

  // Strategy 8: BULLETPROOF competency answer parsing - handle ANY format (ONLY for competency questions)
  if (repaired.includes('"answer":') && repaired.includes('"options": [') && repaired.includes('"type": "competency"')) {
    try {
      const parsed = JSON.parse(repaired);
      if (parsed.answer && parsed.options && Array.isArray(parsed.options) && parsed.type === 'competency') {
        let finalAnswers = [];

        // Case 1: Answer is a string (single combined answer)
        if (typeof parsed.answer === 'string') {
          const answerText = parsed.answer;


          // Try multiple splitting strategies
          let splitAnswers = [];

          // Strategy A: Split by numbered patterns (1., 2., 3., etc.)
          const numberedSplit = answerText.split(/(?=\d+\.\s*)/).filter(s => s.trim());
          if (numberedSplit.length >= 4) {
            splitAnswers = numberedSplit.map(ans => ans.replace(/^\d+\.\s*/, '').trim()).filter(ans => ans.length > 10);
          }

          // Strategy B: Split by question patterns (Q1, Q2, etc.)
          if (splitAnswers.length < 4) {
            const questionSplit = answerText.split(/(?=Q\d+)/i).filter(s => s.trim());
            if (questionSplit.length >= 4) {
              splitAnswers = questionSplit.map(ans => ans.replace(/^Q\d+\s*/i, '').trim()).filter(ans => ans.length > 10);
            }
          }

          // Strategy C: Split by sentence patterns (look for complete sentences)
          if (splitAnswers.length < 4) {
            const sentences = answerText.split(/\.\s+(?=[A-Z])/).filter(s => s.trim());
            if (sentences.length >= 4) {
              splitAnswers = sentences.map(s => s.trim()).filter(s => s.length > 20);
            }
          }

          // Strategy D: Split by paragraph breaks
          if (splitAnswers.length < 4) {
            const paragraphs = answerText.split(/\n\s*\n/).filter(s => s.trim());
            if (paragraphs.length >= 4) {
              splitAnswers = paragraphs.map(p => p.trim()).filter(p => p.length > 20);
            }
          }

          // Use the best split result
          if (splitAnswers.length >= 4) {
            finalAnswers = splitAnswers.slice(0, 5);

          } else {
            // Create 5 placeholder answers
            finalAnswers = [
              "Answer not available - please regenerate",
              "Answer not available - please regenerate",
              "Answer not available - please regenerate",
              "Answer not available - please regenerate",
              "Answer not available - please regenerate"
            ];

          }
        }

        // Case 2: Answer is an array but first element contains all answers
        else if (Array.isArray(parsed.answer) && parsed.answer.length >= 1) {
          const firstAnswer = parsed.answer[0];
          if (typeof firstAnswer === 'string' && firstAnswer.length > 200) {


            // Try the same splitting strategies as above
            let splitAnswers = [];

            // Strategy A: Split by numbered patterns
            const numberedSplit = firstAnswer.split(/(?=\d+\.\s*)/).filter(s => s.trim());
            if (numberedSplit.length >= 4) {
              splitAnswers = numberedSplit.map(ans => ans.replace(/^\d+\.\s*/, '').trim()).filter(ans => ans.length > 10);
            }

            // Strategy B: Split by question patterns
            if (splitAnswers.length < 4) {
              const questionSplit = firstAnswer.split(/(?=Q\d+)/i).filter(s => s.trim());
              if (questionSplit.length >= 4) {
                splitAnswers = questionSplit.map(ans => ans.replace(/^Q\d+\s*/i, '').trim()).filter(ans => ans.length > 10);
              }
            }

            // Strategy C: Split by sentence patterns
            if (splitAnswers.length < 4) {
              const sentences = firstAnswer.split(/\.\s+(?=[A-Z])/).filter(s => s.trim());
              if (sentences.length >= 4) {
                splitAnswers = sentences.map(s => s.trim()).filter(s => s.length > 20);
              }
            }

            if (splitAnswers.length >= 4) {
              finalAnswers = splitAnswers.slice(0, 5);

            } else {
              // Use existing array if it has enough elements
              if (parsed.answer.length >= 5) {
                finalAnswers = parsed.answer.slice(0, 5);

              } else {
                // Create placeholders
                finalAnswers = [
                  "Answer not available - please regenerate",
                  "Answer not available - please regenerate",
                  "Answer not available - please regenerate",
                  "Answer not available - please regenerate",
                  "Answer not available - please regenerate"
                ];

              }
            }
          } else {
            // Array is already properly formatted
            finalAnswers = parsed.answer.slice(0, 5);

          }
        }

        // Case 3: Answer is not an array or string
        else {

          finalAnswers = [
            "Answer not available - please regenerate",
            "Answer not available - please regenerate",
            "Answer not available - please regenerate",
            "Answer not available - please regenerate",
            "Answer not available - please regenerate"
          ];
        }

        // Ensure we have exactly 5 answers
        while (finalAnswers.length < 5) {
          finalAnswers.push("Answer not available - please regenerate");
        }
        finalAnswers = finalAnswers.slice(0, 5);

        // Update the parsed object
        parsed.answer = finalAnswers;
        repaired = JSON.stringify(parsed);

      }
    } catch (fixError) {

    }
  }

  // Strategy 8: Handle malformed JSON structure
  try {
    JSON.parse(repaired);
    return repaired;
  } catch (e) {
    // Try a more aggressive approach for competency questions - convert old format to new format
    if (repaired.includes('"scenario"') && repaired.includes('"questions"')) {
      try {
        // Extract scenario text more aggressively
        const scenarioStart = repaired.indexOf('"scenario": "') + 12;
        const questionsStart = repaired.indexOf('"questions": [');

        if (scenarioStart > 11 && questionsStart > scenarioStart) {
          const scenarioText = repaired.substring(scenarioStart, questionsStart).trim();
          // Clean up the scenario text
          const cleanScenario = scenarioText.replace(/",\s*$/, '').replace(/^\s*"/, '').replace(/"\s*$/, '');

          // Try to extract any valid questions from the malformed response
          const questionsArrayStart = repaired.indexOf('"questions": [') + 13;
          const questionsContent = repaired.substring(questionsArrayStart);

          let extractedQuestions = [];
          let extractedAnswers = [];

          try {
            // First try to extract complete question-answer pairs
            const completeMatches = [...questionsContent.matchAll(/\{\s*"question":\s*"([^"]*(?:"[^"]*)*[^"]*?)",\s*"answer":\s*"([^"]*(?:"[^"]*)*[^"]*?)"/g)];

            for (const match of completeMatches) {
              if (match[1] && match[2]) {
                extractedQuestions.push(match[1].trim());
                extractedAnswers.push(match[2].trim());
              }
            }

            // If we have fewer than 5 questions, try to extract partial questions (question only)
            if (extractedQuestions.length < 5) {
              const partialMatches = [...questionsContent.matchAll(/"question":\s*"([^"]*(?:"[^"]*)*[^"]*?)"/g)];

              for (const match of partialMatches) {
                if (match[1]) {
                  const questionText = match[1].trim();
                  // Check if this question is already extracted as a complete pair
                  const alreadyExists = extractedQuestions.includes(questionText);
                  if (!alreadyExists && extractedQuestions.length < 5) {
                    extractedQuestions.push(questionText);
                    extractedAnswers.push("Answer not available - please regenerate");
                  }
                }
              }
            }
          } catch (extractError) {

          }

          // If still very few questions, try to extract any text that looks like questions
          if (extractedQuestions.length < 3) {
            try {
              // Look for any text patterns that might be questions
              const textMatches = [...questionsContent.matchAll(/"([^"]*(?:question|calculate|find|determine|what|how|why|when|where)[^"]*?)"/gi)];

              for (const match of textMatches) {
                if (match[1] && extractedQuestions.length < 5) {
                  const potentialQuestion = match[1].trim();
                  // Check if this looks like a question and isn't already extracted
                  const alreadyExists = extractedQuestions.some(q =>
                    q.includes(potentialQuestion) || potentialQuestion.includes(q)
                  );
                  if (!alreadyExists && potentialQuestion.length > 10) {
                    extractedQuestions.push(potentialQuestion);
                    extractedAnswers.push("Answer not available - please regenerate");
                  }
                }
              }
            } catch (textError) {

            }
          }

          // Fill remaining slots with placeholders
          while (extractedQuestions.length < 5) {
            extractedQuestions.push(`Question ${extractedQuestions.length + 1} - Please regenerate`);
            extractedAnswers.push("Answer not available");
          }

          // Convert to new competency format
          return JSON.stringify({
            question: cleanScenario || "Scenario not available - please regenerate",
            options: extractedQuestions.slice(0, 5), // Array of 5 sub-questions
            answer: extractedAnswers.slice(0, 5), // Array of 5 answers
            marks: 1,
            section: "General",
            type: "competency",
            topics: ["General"]
          });
        }
      } catch (extractError) {

      }
    }

    // If still invalid, try to extract competency question or regular question
    if (repaired.includes('"scenario"')) {
      // Try to extract competency question components
      const scenarioMatch = repaired.match(/"scenario":\s*"([^"]*(?:"[^"]*)*[^"]*?)(?=\s*[,}])/);
      if (scenarioMatch) {
        const scenarioText = scenarioMatch[1];
        return JSON.stringify({
          scenario: scenarioText,
          questions: [
            { "question": "Question 1 - Please regenerate", "answer": "Answer not available" },
            { "question": "Question 2 - Please regenerate", "answer": "Answer not available" },
            { "question": "Question 3 - Please regenerate", "answer": "Answer not available" },
            { "question": "Question 4 - Please regenerate", "answer": "Answer not available" },
            { "question": "Question 5 - Please regenerate", "answer": "Answer not available" }
          ],
          marks: 1,
          section: "General",
          type: "competency",
          topics: ["General"]
        });
      }
    }

    // Try to extract regular question
    const questionMatch = repaired.match(/"question":\s*"([^"]*)/);
    if (questionMatch) {
      const questionText = questionMatch[1];
      return JSON.stringify({
        question: questionText,
        options: [],
        answer: "Answer not available",
        marks: 1,
        section: "General",
        type: "short",
        topics: ["General"]
      });
    }

    // Last resort: return a basic question structure
    return JSON.stringify({
      question: "Question generation failed - please try again",
      options: [],
      answer: "Answer not available",
      marks: 1,
      section: "General",
      type: "short",
      topics: ["General"]
    });
  }
};
const fmtOut = (item) => {
  if (typeof item === 'string') {
    // Handle LaTeX expressions
    let processed = item;

    // FIRST: Strip letter prefixes from options (A., B., C., D., A), B), etc.)
    // This ensures MCQ options don't have double letters
    processed = processed.replace(/^[A-D]\s*[\)\.]\s*/i, '').trim();

    // Detect LaTeX expressions (both inline \( \) and display \[ \])
    const latexPattern = /\\\(([^)]+)\\\)|\\\[([^\]]+)\\\]/g;

    if (latexPattern.test(processed)) {
      // For now, preserve LaTeX expressions as-is for frontend rendering
      // The frontend will handle the actual math rendering

    }

    // Handle superscript formatting - match ALL patterns:
    // Process in order from most specific to least specific to avoid conflicts
    processed = processed.replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>');    // LaTeX: ^{2x}, ^{1/3}
    processed = processed.replace(/\^\(([^)]+)\)/g, '<sup>$1</sup>');    // Math: ^(1/3)
    processed = processed.replace(/\^([a-zA-Z0-9]+)/g, '<sup>$1</sup>'); // Simple: ^x, ^2, ^2x (multi-char)

    return processed;
  }
  if (typeof item === 'object' && item !== null) {
    if (item.final_answer) {
      // Helper function to convert all superscript patterns
      const convertSuperscripts = (text) => {
        if (!text) return text;
        let result = text;
        // Process in order from most specific to least specific
        result = result.replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>');    // LaTeX: ^{2x}, ^{1/3}
        result = result.replace(/\^\(([^)]+)\)/g, '<sup>$1</sup>');    // Math: ^(1/3)
        result = result.replace(/\^([a-zA-Z0-9]+)/g, '<sup>$1</sup>'); // Simple: ^x, ^2, ^2x
        return result;
      };

      return {
        ...item,
        final_answer: convertSuperscripts(item.final_answer),
        steps: item.steps?.map(step => convertSuperscripts(step)),
        explanation: convertSuperscripts(item.explanation)
      };
    }
  }
  return item;
};

// In-memory cache for syllabus topics (cleared on server restart)
const syllabusTopicsCache = new Map();

/**
 * WHOLE SYLLABUS TOPIC GENERATOR
 * 
 * Instead of relying on random selection, this function asks the AI to generate
 * a comprehensive list of topics covering the entire syllabus for the specific class/subject.
 * 
 * MECHANISM:
 * 1. Prompts AI for a JSON array of curriculum topics.
 * 2. Caches the result in memory (syllabusTopicsCache) to avoid repeated API calls.
 * 3. Ensures distribution: If the AI returns too few topics, it distributes them to match the requested question count.
 * 
 * @param {string} className 
 * @param {string} subject 
 * @param {number} questionCount 
 * @returns {Promise<string[]>} Array of topics to be used for question generation.
 */
const generateWholeSyllabusTopics = async (className, subject, questionCount) => {
  // Check cache first - cache key includes class, subject, and questionCount
  const cacheKey = `${className}-${subject}-${questionCount}`;
  if (syllabusTopicsCache.has(cacheKey)) {

    return syllabusTopicsCache.get(cacheKey);
  }



  const prompt = `You are an expert curriculum analyst for ${className} ${subject} education.

TASK: Generate a comprehensive list of ALL major topics/chapters from the complete syllabus for Class ${className} ${subject}.

REQUIREMENTS:
- Give Priority to practical topics but include some theoretical topics as well
- Ensure comprehensive coverage of the subject
- Return exactly ${questionCount} topics for equal distribution

FORMAT: Return as a simple JSON array of topic names:
["Topic 1", "Topic 2", "Topic 3", ...]

EXAMPLE FORMAT:
["Real Numbers", "Polynomials", "Pair of Linear Equations", "Quadratic Equations", "Arithmetic Progressions", "Triangles", "Coordinate Geometry", "Introduction to Trigonometry", "Some Applications of Trigonometry", "Circles", "Constructions", "Areas Related to Circles", "Surface Areas and Volumes", "Statistics", "Probability"]

IMPORTANT:
- Return ONLY the JSON array, no other text
- Use exact topic names from the curriculum
- Ensure topics are appropriate for Class ${className}
- Cover the the most important concepts from mentioned topics comprehensively`;

  try {
    // Use makeClient which has built-in API key rotation and retry logic
    const client = await makeClient();
    const response = await client.chat.completions.create({
      model: 'tngtech/deepseek-r1t2-chimera:free',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 1000,
      temperature: 0.3
    });

    const content = response.choices[0]?.message?.content?.trim();
    if (!content) throw new Error('No content received from AI');

    // Parse the JSON response
    let topics;
    try {
      topics = JSON.parse(content.trim());
    } catch (parseError) {




      // Return fallback topics instead of throwing error
      return ['General Topics'];
    }

    if (!Array.isArray(topics)) {

      return ['General Topics'];
    }

    // Ensure we have enough topics, pad with generic topics if needed
    while (topics.length < questionCount) {
      topics.push(`General Topic ${topics.length + 1}`);
    }

    // If we have more topics than questions, distribute evenly
    if (topics.length > questionCount) {
      const step = Math.floor(topics.length / questionCount);
      const distributedTopics = [];
      for (let i = 0; i < questionCount; i++) {
        const index = Math.min(i * step, topics.length - 1);
        distributedTopics.push(topics[index]);
      }
      // Cache the result before returning
      syllabusTopicsCache.set(cacheKey, distributedTopics);

      return distributedTopics;
    }

    // Cache the result before returning
    syllabusTopicsCache.set(cacheKey, topics);

    return topics;
  } catch (error) {


    // Fallback: Generate generic topics based on class and subject
    const fallbackTopics = generateFallbackTopics(className, subject, questionCount);

    // Cache fallback too to avoid repeated failures
    syllabusTopicsCache.set(cacheKey, fallbackTopics);

    return fallbackTopics;
  }
};

// Fallback function to generate topics when AI fails
const generateFallbackTopics = (className, subject, questionCount) => {
  const commonTopics = {
    'mathematics': ['Algebra', 'Geometry', 'Trigonometry', 'Statistics', 'Probability', 'Calculus', 'Number Theory', 'Coordinate Geometry', 'Arithmetic', 'Functions', 'Sequences', 'Series', 'Limits', 'Derivatives', 'Integrals', 'Vectors', 'Matrices', 'Determinants', 'Complex Numbers', 'Permutations', 'Combinations', 'Binomial Theorem', 'Linear Programming'],
    'science': ['Physics', 'Chemistry', 'Biology', 'Environmental Science', 'Laboratory Work', 'Scientific Method', 'Natural Phenomena', 'Energy', 'Matter', 'Forces', 'Motion', 'Light', 'Sound', 'Heat', 'Electricity', 'Magnetism', 'Atoms', 'Molecules', 'Cells', 'Genetics', 'Evolution', 'Ecology', 'Human Body', 'Plant Life', 'Animal Kingdom', 'Microorganisms', 'Biotechnology'],
    'physics': ['Mechanics', 'Thermodynamics', 'Waves', 'Electricity', 'Magnetism', 'Optics', 'Modern Physics', 'Laboratory Skills', 'Motion', 'Forces', 'Energy', 'Work', 'Power', 'Heat', 'Temperature', 'Sound', 'Light', 'Electromagnetic Waves', 'Quantum Physics', 'Nuclear Physics', 'Semiconductors', 'Measurement', 'Units', 'Vectors', 'Kinematics', 'Dynamics', 'Fluids', 'Oscillations'],
    'chemistry': ['Atomic Structure', 'Chemical Bonding', 'Reactions', 'Organic Chemistry', 'Inorganic Chemistry', 'Physical Chemistry', 'Laboratory Techniques', 'Periodic Table', 'Acids', 'Bases', 'Salts', 'Solutions', 'Electrochemistry', 'Thermodynamics', 'Kinetics', 'Equilibrium', 'Redox Reactions', 'Hydrocarbons', 'Functional Groups', 'Biomolecules', 'Polymers', 'Environmental Chemistry', 'Industrial Chemistry', 'Analytical Chemistry'],
    'biology': ['Cell Biology', 'Genetics', 'Evolution', 'Ecology', 'Human Biology', 'Plant Biology', 'Microbiology', 'Biotechnology', 'Anatomy', 'Physiology', 'Biochemistry', 'Molecular Biology', 'Immunology', 'Endocrinology', 'Reproduction', 'Development', 'Behavior', 'Conservation', 'Biodiversity', 'Ecosystems', 'Photosynthesis', 'Respiration', 'Digestion', 'Circulation', 'Excretion', 'Nervous System', 'Endocrine System'],
    'english': ['Literature', 'Grammar', 'Comprehension', 'Writing Skills', 'Poetry', 'Prose', 'Drama', 'Language Skills', 'Vocabulary', 'Reading', 'Speaking', 'Listening', 'Critical Thinking', 'Analysis', 'Interpretation', 'Communication', 'Creative Writing', 'Technical Writing', 'Essay Writing', 'Letter Writing', 'Report Writing', 'Speech Writing', 'Debate', 'Discussion', 'Research Skills', 'Media Literacy'],
    'social science': ['History', 'Geography', 'Civics', 'Economics', 'Political Science', 'Sociology', 'Psychology', 'Environmental Studies', 'Culture', 'Society', 'Government', 'Democracy', 'Rights', 'Duties', 'Constitution', 'Law', 'Justice', 'Development', 'Globalization', 'Climate', 'Resources', 'Population', 'Urbanization', 'Rural Development', 'International Relations', 'Human Rights', 'Gender Studies', 'Education', 'Health', 'Technology', 'Media'],
    'hindi': ['à¤µà¥à¤¯à¤¾à¤•à¤°à¤£', 'à¤¸à¤¾à¤¹à¤¿à¤¤à¥à¤¯', 'à¤•à¤µà¤¿à¤¤à¤¾', 'à¤—à¤¦à¥à¤¯', 'à¤¨à¤¿à¤¬à¤‚à¤§', 'à¤ªà¤¤à¥à¤° à¤²à¥‡à¤–à¤¨', 'à¤…à¤¨à¥à¤µà¤¾à¤¦', 'à¤­à¤¾à¤·à¤¾ à¤•à¥Œà¤¶à¤²', 'à¤µà¤¾à¤šà¤¨', 'à¤²à¥‡à¤–à¤¨', 'à¤¸à¥à¤¨à¤¨à¤¾', 'à¤¬à¥‹à¤²à¤¨à¤¾', 'à¤¶à¤¬à¥à¤¦à¤¾à¤µà¤²à¥€', 'à¤µà¤¾à¤•à¥à¤¯ à¤°à¤šà¤¨à¤¾', 'à¤…à¤²à¤‚à¤•à¤¾à¤°', 'à¤›à¤‚à¤¦', 'à¤°à¤¸', 'à¤­à¤¾à¤µ', 'à¤•à¤¾à¤µà¥à¤¯', 'à¤¨à¤¾à¤Ÿà¤•', 'à¤•à¤¹à¤¾à¤¨à¥€', 'à¤‰à¤ªà¤¨à¥à¤¯à¤¾à¤¸', 'à¤†à¤²à¥‹à¤šà¤¨à¤¾', 'à¤¸à¤¾à¤¹à¤¿à¤¤à¥à¤¯à¤¿à¤• à¤µà¤¿à¤§à¤¾à¤à¤‚', 'à¤­à¤¾à¤·à¤¾ à¤•à¤¾ à¤ªà¥à¤°à¤¯à¥‹à¤—', 'à¤¸à¤‚à¤šà¤¾à¤°', 'à¤®à¥€à¤¡à¤¿à¤¯à¤¾', 'à¤¸à¤¾à¤¹à¤¿à¤¤à¥à¤¯ à¤•à¤¾ à¤‡à¤¤à¤¿à¤¹à¤¾à¤¸', 'à¤¸à¤¾à¤‚à¤¸à¥à¤•à¥ƒà¤¤à¤¿à¤• à¤…à¤§à¥à¤¯à¤¯à¤¨']
  };

  const subjectKey = subject.toLowerCase();
  let topics = commonTopics[subjectKey] || commonTopics['mathematics'];

  // Ensure we have enough topics
  while (topics.length < questionCount) {
    topics.push(`${subject} Topic ${topics.length + 1}`);
  }

  // Distribute topics with better diversity
  if (topics.length > questionCount) {
    // Shuffle topics for better randomness
    const shuffledTopics = [...topics];
    for (let i = shuffledTopics.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledTopics[i], shuffledTopics[j]] = [shuffledTopics[j], shuffledTopics[i]];
    }

    // Select diverse topics with spacing to avoid clustering
    const distributedTopics = [];
    const step = Math.ceil(topics.length / questionCount);

    for (let i = 0; i < questionCount; i++) {
      const index = (i * step) % topics.length;
      distributedTopics.push(shuffledTopics[index]);
    }

    return distributedTopics;
  }

  return topics.slice(0, questionCount);
};

// Helper function to assign difficulty levels based on distribution
const assignDifficultyLevels = (questionCount, questionType = 'short') => {
  const difficulties = [];

  if (questionType === 'competency') {
    // Competency questions only at high difficulty levels (7-10)
    const highDifficultyCount = Math.round(questionCount * 0.6); // 60% at level 8.5
    const veryHighDifficultyCount = questionCount - highDifficultyCount; // 40% at level 9.5

    for (let i = 0; i < highDifficultyCount; i++) difficulties.push(8.5);
    for (let i = 0; i < veryHighDifficultyCount; i++) difficulties.push(9.5);
  } else {
    // Regular questions with balanced distribution
    // 25% easy (level 3), 50% moderate (level 5), 25% challenging (level 8)
    const level3Count = Math.round(questionCount * 0.25); // 25% at level 3 (EASY)
    const level5Count = Math.round(questionCount * 0.50); // 50% at level 5 (MODERATE)
    const level8Count = questionCount - level3Count - level5Count; // 25% at level 8 (CHALLENGING)






    // Add difficulties
    for (let i = 0; i < level3Count; i++) difficulties.push(3);
    for (let i = 0; i < level5Count; i++) difficulties.push(5);
    for (let i = 0; i < level8Count; i++) difficulties.push(8);
  }

  // Shuffle the array to randomize distribution
  for (let i = difficulties.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [difficulties[i], difficulties[j]] = [difficulties[j], difficulties[i]];
  }

  return difficulties;
};

// --- Similarity and diversity helpers to reduce repetitive questions ---
const normalizeForSimilarity = (text) => {
  if (!text) return '';
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

const jaccardSimilarity = (a, b) => {
  const setA = new Set(normalizeForSimilarity(a).split(' '));
  const setB = new Set(normalizeForSimilarity(b).split(' '));
  if (setA.size === 0 && setB.size === 0) return 1;
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
};

const isTooSimilarToAny = (text, existingTexts, threshold = 0.6) => {
  for (const t of existingTexts) {
    if (jaccardSimilarity(text, t) >= threshold) return true;
  }
  return false;
};

// Generate questions for a specific section with fallback API keys
const generateSectionWithDedicatedKey = async (section, config, preferredTopics = [], assignedKey = null) => {
  const { name: sectionName, questionCount: want, marksPerQuestion: marks, keyEnd } = section;
  const { additionalDetails } = config;

  // Get prioritized active keys from database (sorted by performance)
  const keyManager = require('./firestoreApiKeyManager.cjs').getInstance();
  const activeKeys = await keyManager.getPrioritizedActiveKeys();

  if (activeKeys.length === 0) {

    return createPlaceholderQuestionsForSection(section);
  }

  // If no assigned key, try all active keys
  const keysToTry = assignedKey ? [assignedKey, ...activeKeys.filter(key => key !== assignedKey)] : activeKeys;

  // OPTIMIZATION: Limit attempts to 5 keys per section for better performance
  const maxAttempts = Math.min(5, keysToTry.length);
  const limitedKeysToTry = keysToTry.slice(0, maxAttempts);



  let lastError = null;

  for (let i = 0; i < limitedKeysToTry.length; i++) {
    const currentKey = limitedKeysToTry[i];
    const keyEnd = currentKey.slice(-8);

    try {


      // Create a dedicated client for this key
      const client = await makeClientWithDedicatedKey(currentKey);

      // Try to generate questions with this key
      const questions = await generateSectionInternal(section, config, preferredTopics, client);



      // Track successful key usage for performance optimization
      await keyManager.trackKeySuccess(currentKey);

      return questions;

    } catch (error) {
      lastError = error;


      // If it's a rate limit or credit issue, try next key
      if (error.message.includes('RATE_LIMIT') || error.message.includes('INSUFFICIENT_CREDIT')) {

        continue;
      }

      // If it's a different error, still try next key

    }
  }

  // If all keys failed, return placeholder questions

  return createPlaceholderQuestionsForSection(section);
};

// Create a client with a dedicated API key
const makeClientWithDedicatedKey = async (assignedKey) => {
  const fetch = (await import('node-fetch')).default;

  const makeRequest = async (apiKey, params) => {
    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://qpapercreator.com',
        'X-Title': 'QPCreator Question Paper Generator'
      },
      body: JSON.stringify(params)
    });

    if (!response.ok) {
      const errorText = await response.text();

      // Handle different error types and update database accordingly
      if (response.status === 429) {
        await keyManager.markKeyRateLimited(apiKey, `Rate limited: ${errorText}`);
        throw new Error('RATE_LIMIT');
      }
      if (response.status === 402) {
        await keyManager.markKeyInsufficientCredit(apiKey, `Insufficient credit: ${errorText}`);
        throw new Error('INSUFFICIENT_CREDIT');
      }
      if (response.status === 401 || response.status === 403) {
        await keyManager.markKeyInvalid(apiKey, `Invalid key: ${errorText}`);
        throw new Error('INVALID_KEY');
      }

      // For other errors, mark as error but don't rate limit
      await keyManager.updateKeyStatus(apiKey, 'error');
      throw new Error(`API_ERROR_${response.status}: ${errorText}`);
    }

    return await response.json();
  };

  return {
    chat: {
      completions: {
        create: async (params) => {
          if (!assignedKey) {
            throw new Error('No API key assigned to this section');
          }

          try {
            const result = await makeRequest(assignedKey, params);

            // Mark key as successful in database
            await keyManager.markKeySuccess(assignedKey);

            return result;
          } catch (error) {
            throw error;
          }
        }
      }
    }
  };
};

// Create placeholder questions for a section when generation fails
const createPlaceholderQuestionsForSection = (section) => {
  const questions = [];
  for (let i = 0; i < section.questionCount; i++) {
    questions.push({
      id: generateUniqueId('section', section.name, i + 1),
      question: `Question ${i + 1} not available - please regenerate`,
      options: section.name.toLowerCase().includes('mcq') ? ['Option A', 'Option B', 'Option C', 'Option D'] : undefined,
      answer: section.name.toLowerCase().includes('competency') ?
        ['Answer will be generated when question is created.', 'Answer will be generated when question is created.', 'Answer will be generated when question is created.', 'Answer will be generated when question is created.', 'Answer will be generated when question is created.'] :
        'Answer will be generated when question is created.',
      marks: section.marksPerQuestion,
      section: section.name,
      type: section.name.toLowerCase().includes('mcq') ? 'mcq' :
        section.name.toLowerCase().includes('competency') ? 'competency' : 'short',
      topics: ['General Topics'],
      isPlaceholder: true
    });
  }
  return questions;
};

// Internal function to generate section (extracted from original generateSection)
const generateSectionInternal = async (section, config, preferredTopics = [], client) => {
  const { name: sectionName, questionCount: want, marksPerQuestion: marks, optionalQuestions = 0, customPrompt } = section;
  const { additionalDetails } = config;


  if (customPrompt) {

  }

  // Include optional questions in the total count
  const totalQuestions = want + optionalQuestions;

  // Determine question type based on section name
  let questionType = 'short';
  if (sectionName.toLowerCase().includes('mcq') || sectionName.toLowerCase().includes('multiple choice')) {
    questionType = 'mcq';
  } else if (sectionName.toLowerCase().includes('long')) {
    questionType = 'long';
  } else if (sectionName.toLowerCase().includes('competency')) {
    questionType = 'competency';
  } else if (sectionName.toLowerCase().includes('assertion reason')) {
    questionType = 'assertion-reason';
  } else if (sectionName.toLowerCase().includes('comprehension')) {
    questionType = 'comprehension';
  }

  console.log('ðŸ” Detected question type:', questionType, 'from section name:', sectionName);


  // Assign difficulty levels for this section
  const difficultyLevels = assignDifficultyLevels(totalQuestions, questionType);











  const className = config.className;
  const subject = config.subject;
  const board = config.board || 'CBSE'; // Default to CBSE if not provided

  // Get Bloom's taxonomy distribution for this board
  const bloomsDistribution = distributeBloomsLevels(totalQuestions, board);
  const bloomsDistributionText = `
BLOOM'S TAXONOMY DISTRIBUTION (as per ${board} latest sample papers):
- Remember/Knowledge: ${bloomsDistribution.remember} questions (${Math.round((bloomsDistribution.remember / totalQuestions) * 100)}%) - Recall facts, terms, basic concepts
- Understand/Comprehension: ${bloomsDistribution.understand} questions (${Math.round((bloomsDistribution.understand / totalQuestions) * 100)}%) - Explain ideas, summarize, interpret
- Apply: ${bloomsDistribution.apply} questions (${Math.round((bloomsDistribution.apply / totalQuestions) * 100)}%) - Use knowledge in new situations, solve problems
- Analyze: ${bloomsDistribution.analyze} questions (${Math.round((bloomsDistribution.analyze / totalQuestions) * 100)}%) - Break down information, examine relationships
- Evaluate: ${bloomsDistribution.evaluate} questions (${Math.round((bloomsDistribution.evaluate / totalQuestions) * 100)}%) - Make judgments, critique, assess
- Create: ${bloomsDistribution.create} questions (${Math.round((bloomsDistribution.create / totalQuestions) * 100)}%) - Generate new ideas, design solutions

ðŸš¨ CRITICAL: Generate questions strictly following this distribution to match ${board} exam pattern!`;

  // Detect if this is a language subject and get target language
  const detectLanguage = (subjectName) => {
    const s = (subjectName || '').toLowerCase();
    if (s.includes('hindi') || s.includes('à¤¹à¤¿à¤¨à¥à¤¦à¥€') || s.includes('à¤¹à¤¿à¤‚à¤¦à¥€')) return 'Hindi';
    if (s.includes('sanskrit') || s.includes('à¤¸à¤‚à¤¸à¥à¤•à¥ƒà¤¤')) return 'Sanskrit';
    if (s.includes('urdu') || s.includes('à¤‰à¤°à¥à¤¦à¥‚')) return 'Urdu';
    if (s.includes('tamil') || s.includes('à®¤à®®à®¿à®´à¯')) return 'Tamil';
    if (s.includes('telugu') || s.includes('à°¤à±†à°²à±à°—à±')) return 'Telugu';
    return null;
  };
  const targetLanguage = detectLanguage(subject);

  // Check if whole syllabus option is selected (robust detection)
  const configTopicsArr = Array.isArray(config.topics)
    ? config.topics
    : (typeof config.topics === 'string' ? [config.topics] : []);
  const combinedTopicsFlagSource = [...(preferredTopics || []), ...configTopicsArr];
  const isWholeSyllabus = combinedTopicsFlagSource.some(topic =>
    topic && typeof topic === 'string' && topic.toLowerCase().includes('complete') && topic.toLowerCase().includes('syllabus')
  );

  // Generate topics for whole syllabus mode
  let perQuestionTopics = [];
  if (isWholeSyllabus) {
    perQuestionTopics = generateWholeSyllabusTopics(totalQuestions, questionType, className, subject);

  }

  // Build custom prompt section if provided
  const customPromptSection = customPrompt ? `

=== SECTION-SPECIFIC CUSTOM INSTRUCTIONS (HIGHEST PRIORITY) ===
${customPrompt}

ðŸš¨ CRITICAL: These custom instructions for this specific section have the HIGHEST PRIORITY and MUST be followed exactly.
They override all other general requirements. If they specify particular topics, question styles, difficulty levels, 
or formatting requirements, implement them precisely for ALL questions in this section.
` : '';

  // Build the prompt (same as original generateSection)
  let prompt = '';
  if (questionType === 'mcq') {
    prompt = `ðŸš¨ CRITICAL SYLLABUS REQUIREMENT: Each question should be generated based on the latest ${board} syllabus for the current session only. Do not include deleted topics by ${board} as per latest curriculum.

Generate ${totalQuestions} multiple choice questions for class ${className} ${subject} exam.
${customPromptSection}
${targetLanguage ? `ðŸš¨ LANGUAGE REQUIREMENT: Generate ALL content (questions, options, and answers) in ${targetLanguage} language. This is a ${targetLanguage} subject exam paper.` : ''}
SUBJECT: ${subject}
CLASS: ${className}
QUESTION TYPE: Multiple Choice Questions (MCQ)
TOTAL QUESTIONS: ${totalQuestions}
MARKS PER QUESTION: ${marks}

${isWholeSyllabus ? `TOPICS: Use complete syllabus topics for class ${className} ${subject}. Ensure variety across different chapters and concepts.` : `TOPICS: ${preferredTopics.join(', ')}`}

${bloomsDistributionText}

=== DIFFICULTY LEVELS (CRITICAL REQUIREMENT) ===
${difficultyLevels.map((d, i) => {
      const level = d <= 3 ? 'EASY - Basic concepts, simple recall, straightforward answers' :
        d <= 5 ? 'MODERATE - Understanding and application with some analysis' :
          d <= 7 ? 'CHALLENGING - Complex analysis, critical thinking, advanced concepts' :
            'EXPERT - Advanced analysis, evaluation, synthesis, expert-level knowledge';
      return `Question ${i + 1}: Difficulty ${d}/10 (${level})`;
    }).join('\n')}

ðŸš¨ CRITICAL: Each question MUST match its assigned difficulty level EXACTLY. This is the highest priority requirement.

REQUIREMENTS:
- Each question must have EXACTLY 4 options (A, B, C, D)
- Mark the correct answer as a SINGLE STRING (not array)
- Answer format: "A", "B", "C", "D", or the exact text of the correct option
- Questions should be unique and educational
- Use appropriate difficulty for class ${className}
- Include relevant topics in "topics" array (as a separate field, NOT in question text)
- Ensure questions are from specified topics
- Each question must be distinct and not similar to others
- Do NOT include or require diagrams, flowcharts, or tables; keep questions and answers text-only
- ðŸš¨ DO NOT include "Topics: [...]" text at the end of questions - topics go in the separate "topics" JSON field

ðŸš¨ CRITICAL: MCQ OPTIONS MUST BE RELEVANT AND RELATED
- ALL 4 options must be plausible and DIRECTLY RELATED to the question topic
- âŒ NEVER include completely unrelated, random, or irrelevant options
- âœ… All options should be from the same domain/subject area as the question
- âœ… Create REALISTIC DISTRACTORS:
  * Options should be common misconceptions or partially correct concepts
  * Options should relate to similar topics or closely related concepts
  * Options can be alternative correct answers from different contexts (but one is the BEST answer)
  * Example: If question is about photosynthesis, all options should relate to biology/plants, NOT random topics
- âœ… GOOD OPTION PATTERN: One correct answer + three plausible alternatives from the same topic
- âŒ BAD PATTERN: One correct answer + three random, unrelated options
- Example of GOOD MCQ:
  Q: "What is the main gas produced during photosynthesis?"
  âœ… Options: "Oxygen", "Carbon dioxide", "Nitrogen", "Hydrogen" (all gases, all related to photosynthesis)
  âŒ Bad: "Oxygen", "Potatoes", "Guitar", "Tokyo" (completely unrelated)

FORMAT: Return as clean NDJSON (NO markdown formatting, NO code blocks, NO backticks, one JSON object per line):
{"question": "Question text WITHOUT topics", "options": ["Option 1", "Option 2", "Option 3", "Option 4"], "answer": "Correct answer (SINGLE STRING)", "marks": ${marks}, "section": "${sectionName}", "type": "${questionType}", "topics": ["topic1", "topic2"]}

ðŸš¨ CRITICAL MCQ OPTIONS FORMATTING:
- Each option in the "options" array must be JUST the text WITHOUT any letter prefix
- âŒ WRONG: "options": ["A. First option", "B. Second option", "C. Third option", "D. Fourth option"]
- âŒ WRONG: "options": ["A) First option", "B) Second option", "C) Third option", "D) Fourth option"]
- âœ… CORRECT: "options": ["First option", "Second option", "Third option", "Fourth option"]
- The letters A, B, C, D will be added automatically during display
- Do NOT include A., B., C., D. or A), B), C), D) prefixes in your options

ðŸš¨ FINAL VALIDATION BEFORE SUBMISSION:
Before returning your response, verify EVERY MCQ question has:
1. âœ… One clearly correct answer
2. âœ… ALL 4 options are TOPIC-RELATED and PLAUSIBLE
3. âœ… No random, unrelated, or nonsensical options
4. âœ… Options represent common misconceptions or related concepts (not completely different domains)
5. âœ… Clean JSON format with no markdown or code blocks

ðŸš¨ CRITICAL JSON FORMATTING:
- Return ONLY valid JSON, no markdown
- Do NOT use LaTeX delimiters: \\(, \\), \\[, \\], $, $$
- For mathematical expressions, write them in plain text using Unicode or basic notation
- Examples: "dy/dx", "xÂ²", "âˆšx", "âˆ«", "e^x", NOT "\\( \\frac{dy}{dx} \\)"
- If you must use fractions, write as "dy/dx" or describe in words
- Do NOT escape parentheses: use plain ( and ) characters
${subject.toLowerCase().includes('computer') || subject.toLowerCase().includes('informatics') ?
        `- ï¿½ FOR CODE SNIPPETS (Computer Science): Use proper HTML formatting for better readability:
  * Wrap code blocks in: <div class="python-code-block"><pre><code>your code here</code></pre></div>
  * Use proper line breaks (\\n) to preserve indentation and structure
  * Example: <div class="python-code-block"><pre><code>def factorial(n):\\n    if n == 0:\\n        return 1\\n    return n * factorial(n-1)</code></pre></div>
  * For inline code: wrap in <code class="inline-code">function_name()</code>
  * IMPORTANT: Preserve proper Python indentation with spaces and \\n characters` :
        `- ðŸš¨ ABSOLUTELY NO HTML TAGS: Do NOT include ANY HTML tags in question text (no <code>, <div>, <span>, class= attributes, etc.)`}`;
  } else if (questionType === 'competency') {
    prompt = `ðŸš¨ CRITICAL SYLLABUS REQUIREMENT: Each question should be generated based on the latest ${board} syllabus for the current session only. Do not include deleted topics by ${board} as per latest curriculum.

You are an expert question generator for ${className} ${subject} education.
${customPromptSection}
${targetLanguage ? `ðŸš¨ LANGUAGE REQUIREMENT: Generate ALL content (scenario, sub-questions, and answers) in ${targetLanguage} language. This is a ${targetLanguage} subject exam paper.` : ''}

${bloomsDistributionText}

ðŸš¨ CRITICAL FORMAT REQUIREMENT ðŸš¨
You MUST generate competency questions with this EXACT structure:
- "question" field: ONLY the scenario/paragraph (100-150 words)
- "options" field: Array of 5 sub-questions
- "answer" field: Array of 5 detailed answers
DO NOT put sub-questions in the "question" field!

âš ï¸ COMMON MISTAKES TO AVOID:
- DO NOT put "1. How can..." in the question field
- DO NOT put "Question 1: How can..." in the question field
- The question field should ONLY contain the scenario story
- The sub-questions go in the options array
- Each sub-question should be a separate string in the options array

EXAMPLE OF CORRECT FORMAT:
{"question": "Rohan is designing a rectangular garden for his school project. The length of the garden is 2 meters more than its width, and the area is 15 square meters. He needs to determine the dimensions of the garden to plan the layout and purchase materials.", "options": ["How can Rohan set up a quadratic equation to represent the area of the garden?", "Why is it important to check the discriminant before solving the quadratic equation?", "How does Rohan solve the quadratic equation to find the possible values for the width?", "Why must Rohan discard one of the solutions from the quadratic equation in this context?", "How can Rohan verify that his final dimensions correctly satisfy the area condition?"], "answer": ["Detailed answer 1...", "Detailed answer 2...", "Detailed answer 3...", "Detailed answer 4...", "Detailed answer 5..."], "marks": ${marks}, "section": "${sectionName}", "type": "competency", "topics": ["Quadratic Equations"]}

CURRICULUM: Generate HOTS competency-based questions strictly following ${board} curriculum for class ${className}.
FORMAT COMPLIANCE: Follow ${board} Sample Question Paper format standards for competency-based questions.
LANGUAGE: Use language appropriate for ${className} students.
TOPICS: ${isWholeSyllabus ?
        `DISTRIBUTE questions EQUALLY across ALL major topics from the complete ${board} syllabus for Class ${className} ${subject}. Use these specific topics: ${JSON.stringify(preferredTopics)}. Each question should focus on ONE specific topic from this list.` :
        preferredTopics.length ? `STRICTLY use ONLY these topics/chapters: ${JSON.stringify(preferredTopics)}. Do NOT use any other topics. Include these exact topics in the "topics" field.` :
          `Use appropriate topics from ${board} curriculum for class ${className}.`}

Generate ${totalQuestions} competency-based question${totalQuestions > 1 ? 's' : ''} worth ${marks} mark${marks > 1 ? 's' : ''} each.

COMPETENCY FORMAT: Each competency question must have:
1. A realistic scenario/paragraph (100-150 words) as the main question
2. Exactly 5 sub-questions as options (HOTS questions ONLY)
3. 5 corresponding detailed, lengthy answers (minimum 4-5 sentences each)
4. ALL sub-questions must be from ONLY the top 3 levels of Bloom's Taxonomy: Analyze, Evaluate, Create

ðŸš¨ CRITICAL FORMAT REQUIREMENTS ðŸš¨
- The "question" field must contain ONLY the scenario/paragraph (NOT the sub-questions)
- The "options" field must contain the 5 sub-questions as an array
- The "answer" field must contain the 5 detailed answers as an array
- DO NOT put sub-questions in the "question" field
- DO NOT put the scenario in the "options" field

ðŸŽ¯ BLOOM'S TAXONOMY REQUIREMENTS (TOP 3 LEVELS - HOTS ONLY):
- ANALYZE (Break Apart): Break down information into components, examine relationships, identify patterns, compare and contrast, distinguish between facts and opinions, investigate connections
- EVALUATE (Judge/Critique): Make judgments based on criteria, critique arguments, assess validity and effectiveness, justify decisions, defend positions, prioritize solutions, appraise quality
- CREATE (Design/Build): Generate new ideas, design innovative solutions, synthesize information from multiple sources, propose alternatives, construct models, formulate hypotheses, develop plans

ðŸš¨ CRITICAL REQUIREMENT: ALL 5 sub-questions MUST require Higher Order Thinking Skills (HOTS) from these top 3 levels ONLY. DO NOT include Remember, Understand, or Apply level questions.

ANSWER REQUIREMENTS:
- Each answer must be 4-5 sentences minimum
- Provide detailed explanations with reasoning
- Include step-by-step processes where applicable
- Connect concepts to real-world applications
- Show critical analysis and evaluation

CRITICAL: You MUST provide ALL 5 answers completely. Do not truncate or leave answers incomplete.

FORMAT: Return as clean NDJSON (NO markdown formatting, NO code blocks, NO backticks, one JSON object per line):
{"question": "Realistic scenario paragraph describing a real-life situation", "options": ["Sub-question 1", "Sub-question 2", "Sub-question 3", "Sub-question 4", "Sub-question 5"], "answer": ["Complete detailed answer 1", "Complete detailed answer 2", "Complete detailed answer 3", "Complete detailed answer 4", "Complete detailed answer 5"], "marks": ${marks}, "section": "${sectionName}", "type": "competency", "topics": ["topic1", "topic2"]}

CRITICAL REQUIREMENTS:
- Generate EXACTLY ${totalQuestions} competency questions (not just 1)
- Each question must be on a separate line
- Each question must be a complete, valid JSON object
- Questions must be unique and different from each other
- All questions must be appropriate for class ${className}
- Each competency question must have exactly 5 sub-questions and 5 answers

EXAMPLE ANSWER ARRAY FORMAT:
"answer": ["Answer to question 1 only", "Answer to question 2 only", "Answer to question 3 only", "Answer to question 4 only", "Answer to question 5 only"]

CRITICAL REQUIREMENTS:
- Each answer must be a separate string in the answer array
- Do NOT combine multiple answers into one string
- Answer 1 should only answer Question 1, Answer 2 should only answer Question 2, etc.
- Each answer should be 4-5 sentences minimum for detailed explanations
- NEVER use placeholder answers like "Answer not available" or "Please regenerate"

RULES:
- Scenario must be realistic and relatable to ${className} students
- Must generate exactly 5 sub-questions as options
- Each sub-question should be 1-2 sentences long
- Provide detailed, comprehensive answers for each sub-question
- Use appropriate difficulty for class ${className}
- Ensure scenarios are unique and educational
- IMPORTANT: Complete ALL 5 answers fully - do not truncate responses
- Each answer should be 2-3 sentences with clear explanations
- ALWAYS provide complete, valid answers - never use placeholders

ðŸš¨ FINAL REMINDER FOR COMPETENCY QUESTIONS ðŸš¨
- The "question" field must contain ONLY the scenario story (like the Rohan garden example)
- The "options" field must contain the 5 sub-questions as an array
- The "answer" field must contain the 5 detailed answers as an array
- DO NOT mix the scenario with the sub-questions in the "question" field
- Follow the exact format shown in the example above

ðŸš¨ CRITICAL JSON FORMATTING:
- Return ONLY valid JSON, no markdown
- Do NOT use LaTeX delimiters: \\(, \\), \\[, \\], $, $$
- For mathematical expressions, write them in plain text using Unicode or basic notation
- Examples: "dy/dx", "xÂ²", "âˆšx", "âˆ«", "e^x", NOT "\\( \\frac{dy}{dx} \\)"
- If you must use fractions, write as "dy/dx" or describe in words
- Do NOT escape parentheses: use plain ( and ) characters
${subject.toLowerCase().includes('computer') || subject.toLowerCase().includes('informatics') ?
        `- ï¿½ FOR CODE SNIPPETS (Computer Science): Use proper HTML formatting for better readability:
  * Wrap code blocks in: <div class="python-code-block"><pre><code>your code here</code></pre></div>
  * Use proper line breaks (\\n) to preserve indentation and structure
  * Example: <div class="python-code-block"><pre><code>def factorial(n):\\n    if n == 0:\\n        return 1\\n    return n * factorial(n-1)</code></pre></div>
  * For inline code: wrap in <code class="inline-code">function_name()</code>
  * IMPORTANT: Preserve proper Python indentation with spaces and \\n characters` :
        `- ðŸš¨ ABSOLUTELY NO HTML TAGS: Do NOT include ANY HTML tags in question text (no <code>, <div>, <span>, class= attributes, etc.)`}`;
  } else if (questionType === 'comprehension') {
    // Get comprehension-specific configuration from section object
    const subQuestionCount = section.subQuestionCount || 5;
    const subQuestionType = section.subQuestionType || 'short';

    console.log('ðŸ” Comprehension config:', { subQuestionCount, subQuestionType, section });

    prompt = `ðŸš¨ CRITICAL SYLLABUS REQUIREMENT: Each question should be generated based on the latest ${board} syllabus for the current session only. Do not include deleted topics by ${board} as per latest curriculum.

You are an expert question generator for ${className} ${subject} education.
${customPromptSection}
${targetLanguage ? `ðŸš¨ LANGUAGE REQUIREMENT: Generate ALL content (passage, sub-questions, and answers) in ${targetLanguage} language. This is a ${targetLanguage} subject exam paper.` : ''}

${bloomsDistributionText}

ðŸš¨ CRITICAL FORMAT REQUIREMENT ðŸš¨
You MUST generate comprehension questions with this EXACT structure:
- "question" field: Brief title ONLY (e.g., "Comprehension: Topic Name") - NOT the passage!
- "passage" field: The unseen passage text (150-250 words) - THIS IS MANDATORY!
- "${subQuestionType === 'mcq' ? 'options' : 'subQuestions'}" field: Array of ${subQuestionCount} ${subQuestionType === 'mcq' ? 'MCQ objects' : 'sub-question strings'}
- "answer" field: Array of ${subQuestionCount} ${subQuestionType === 'mcq' ? 'correct option letters (A/B/C/D)' : 'detailed answer strings'}
DO NOT put the passage text in the "question" field!

âš ï¸ COMMON MISTAKES TO AVOID:
- DO NOT put the passage in the "question" field
- DO NOT put "Passage: ..." in the question field
- The question field should ONLY contain a brief title like "Comprehension: Topic Name"
- The passage goes in the "passage" field
- Each sub-question should be a separate string in the ${subQuestionType === 'mcq' ? 'options' : 'subQuestions'} array

${subQuestionType === 'mcq' ? `EXAMPLE OF CORRECT MCQ FORMAT:
{"question": "Comprehension: Photosynthesis", "passage": "Photosynthesis is the process by which green plants and certain other organisms transform light energy into chemical energy. During photosynthesis in green plants, light energy is captured and used to convert water, carbon dioxide, and minerals into oxygen and energy-rich organic compounds. The process occurs in two stages: the light-dependent reactions and the light-independent reactions (Calvin cycle). Chlorophyll, the green pigment in plants, absorbs light energy which is then used to split water molecules, releasing oxygen as a byproduct.", "options": [{"q": "What is the primary source of energy for photosynthesis?", "opts": ["Chemical energy", "Light energy", "Heat energy", "Electrical energy"]}, {"q": "What is released as a byproduct of photosynthesis?", "opts": ["Carbon dioxide", "Nitrogen", "Oxygen", "Hydrogen"]}, {"q": "Which pigment captures light energy?", "opts": ["Carotene", "Xanthophyll", "Chlorophyll", "Anthocyanin"]}, {"q": "What are the two main stages called?", "opts": ["Respiration and fermentation", "Light reactions and Calvin cycle", "Glycolysis and Krebs cycle", "Oxidation and reduction"]}, {"q": "What do plants convert light energy into?", "opts": ["Mechanical energy", "Sound energy", "Chemical energy", "Nuclear energy"]}], "answer": ["B", "C", "C", "B", "C"], "marks": ${marks}, "section": "${sectionName}", "type": "comprehension", "subQuestionType": "mcq", "topics": ["Photosynthesis"]}` :
        `EXAMPLE OF CORRECT SHORT ANSWER FORMAT:
{"question": "Comprehension: Water Cycle", "passage": "The water cycle, also known as the hydrological cycle, describes the continuous movement of water on, above, and below the surface of the Earth. Water evaporates from oceans, lakes, and rivers due to heat from the sun. This water vapor rises into the atmosphere where it cools and condenses to form clouds. When the droplets become heavy enough, they fall back to Earth as precipitation in the form of rain, snow, or hail. This water then flows back into water bodies or seeps into the ground, completing the cycle.", "subQuestions": ["What is the primary source of energy that drives the water cycle?", "Describe the process of evaporation in the water cycle.", "What happens to water vapor when it rises into the atmosphere?", "What are the different forms of precipitation mentioned?", "How does water return to water bodies after precipitation?"], "answer": ["The primary source of energy that drives the water cycle is heat from the sun. The sun's energy causes water to evaporate from various water bodies on Earth's surface.", "Evaporation is the process where water changes from liquid to gas (water vapor) due to heat from the sun. This occurs when water molecules gain enough energy to escape from the surface of water bodies into the atmosphere.", "When water vapor rises into the atmosphere, it cools down due to lower temperatures at higher altitudes. As it cools, the water vapor condenses to form tiny water droplets that come together to create clouds.", "The different forms of precipitation mentioned in the passage are rain, snow, and hail. These are the various ways water falls back to Earth from the atmosphere.", "After precipitation, water returns to water bodies through surface runoff, where it flows over land into rivers, lakes, and oceans. Some water also seeps into the ground and gradually makes its way back to water bodies."], "marks": ${marks}, "section": "${sectionName}", "type": "comprehension", "subQuestionType": "short", "topics": ["Water Cycle"]}`}

CURRICULUM: Generate comprehension-based questions strictly following ${board} curriculum for class ${className}.
FORMAT COMPLIANCE: Follow ${board} Sample Question Paper format standards for comprehension-based questions.
LANGUAGE: Use language appropriate for ${className} students.
TOPICS: ${isWholeSyllabus ?
        `DISTRIBUTE questions EQUALLY across ALL major topics from the complete ${board} syllabus for Class ${className} ${subject}. Use these specific topics: ${JSON.stringify(preferredTopics)}. Each passage should focus on ONE specific topic from this list.` :
        preferredTopics.length ? `STRICTLY use ONLY these topics/chapters: ${JSON.stringify(preferredTopics)}. Do NOT use any other topics. Include these exact topics in the "topics" field.` :
          `Use appropriate topics from ${board} curriculum for class ${className}.`}

Generate ${totalQuestions} comprehension-based question${totalQuestions > 1 ? 's' : ''} worth ${marks} mark${marks > 1 ? 's' : ''} each.

COMPREHENSION FORMAT: Each comprehension question must have:
1. A brief title as the "question" field (e.g., "Comprehension: Topic Name")
2. An unseen passage (150-250 words) in the "passage" field
3. Exactly ${subQuestionCount} ${subQuestionType === 'mcq' ? 'MCQ sub-questions' : 'short answer sub-questions'}
4. ${subQuestionCount} corresponding ${subQuestionType === 'mcq' ? 'correct option letters' : 'detailed answers'}

ðŸš¨ CRITICAL FORMAT REQUIREMENTS ðŸš¨
- The "question" field contains ONLY a brief title (NOT the passage)
- The "passage" field contains the 150-250 word unseen passage
- The "${subQuestionType === 'mcq' ? 'options' : 'subQuestions'}" field contains ${subQuestionCount} ${subQuestionType === 'mcq' ? 'MCQ objects, each with 4 options' : 'sub-question strings'}
- The "answer" field contains ${subQuestionCount} ${subQuestionType === 'mcq' ? 'correct option letters (A/B/C/D)' : 'detailed answer strings'} as an array
- DO NOT put the passage in the "question" field

PASSAGE REQUIREMENTS:
- Must be an UNSEEN passage (not from textbook)
- 150-250 words in length
- Relevant to the subject and class level
- Clear, well-structured, and engaging
- Should provide context for the sub-questions

${subQuestionType === 'mcq' ? `MCQ SUB-QUESTIONS FORMAT:
- Each MCQ must be in this format: {"q": "Question text?", "opts": ["Option A text", "Option B text", "Option C text", "Option D text"]}
- The "options" field should contain an array of exactly ${subQuestionCount} MCQ objects
- Each MCQ must have exactly 4 options
- Questions should test comprehension, analysis, and inference from the passage

ANSWER FORMAT FOR MCQ:
- Provide correct option letters as an array: ["A", "C", "B", "D", "A"]
- Must have exactly ${subQuestionCount} answers matching the ${subQuestionCount} sub-questions
- Use ONLY capital letters: A, B, C, or D` :
        `SHORT ANSWER SUB-QUESTIONS FORMAT:
- Each sub-question should be clear and specific
- Questions should test understanding, analysis, and application
- Should require answers of 2-4 sentences
- Must be answerable based on the passage
- The "subQuestions" field should contain an array of ${subQuestionCount} question strings

ANSWER REQUIREMENTS FOR SHORT:
- Each answer must be 2-4 sentences
- Provide detailed explanations with reasoning
- Connect concepts from the passage
- Each answer should be a separate string in the answer array
- IMPORTANT: Complete ALL ${subQuestionCount} answers fully - do not truncate responses`}

CRITICAL REQUIREMENTS:
- Generate EXACTLY ${totalQuestions} comprehension questions (not just 1)
- Each question must be on a separate line
- Each question must be a complete, valid JSON object
- Each must have a unique passage (different topics/contexts)
- Each must have exactly ${subQuestionCount} sub-questions
- Each must have exactly ${subQuestionCount} answers
- All passages must be UNSEEN (not from textbook)
- Passages must be appropriate for class ${className}
- Questions must test comprehension, analysis, and inference

ðŸš¨ FINAL REMINDER FOR COMPREHENSION QUESTIONS ðŸš¨
- The "question" field must contain ONLY a brief title (like "Comprehension: Topic Name")
- The "passage" field must contain the 150-250 word unseen passage
- The "${subQuestionType === 'mcq' ? 'options' : 'subQuestions'}" field must contain the ${subQuestionCount} ${subQuestionType === 'mcq' ? 'MCQ objects' : 'sub-questions'}
- The "answer" field must contain the ${subQuestionCount} ${subQuestionType === 'mcq' ? 'correct letters' : 'detailed answers'}
- Follow the exact format shown in the example above

FORMAT: Return as clean NDJSON (NO markdown formatting, NO code blocks, NO backticks, one JSON object per line):
${subQuestionType === 'mcq' ?
        `{"question": "Comprehension: Topic Name", "passage": "Unseen passage 150-250 words here...", "options": [{"q": "Question 1?", "opts": ["A", "B", "C", "D"]}, {"q": "Question 2?", "opts": ["A", "B", "C", "D"]}, {"q": "Question 3?", "opts": ["A", "B", "C", "D"]}, {"q": "Question 4?", "opts": ["A", "B", "C", "D"]}, {"q": "Question 5?", "opts": ["A", "B", "C", "D"]}], "answer": ["B", "C", "A", "D", "B"], "marks": ${marks}, "section": "${sectionName}", "type": "comprehension", "subQuestionType": "mcq", "topics": ["topic1"]}` :
        `{"question": "Comprehension: Topic Name", "passage": "Unseen passage 150-250 words here...", "subQuestions": ["Question 1?", "Question 2?", "Question 3?", "Question 4?", "Question 5?"], "answer": ["Detailed answer 1", "Detailed answer 2", "Detailed answer 3", "Detailed answer 4", "Detailed answer 5"], "marks": ${marks}, "section": "${sectionName}", "type": "comprehension", "subQuestionType": "short", "topics": ["topic1"]}`}

ðŸš¨ CRITICAL JSON FORMATTING:
- Return ONLY valid JSON, no markdown
- Do NOT use LaTeX delimiters: \\(, \\), \\[, \\], $, $$
- For mathematical expressions, write them in plain text using Unicode or basic notation
- Examples: "dy/dx", "xÂ²", "âˆšx", "âˆ«", "e^x", NOT "\\( \\frac{dy}{dx} \\)"
- If you must use fractions, write as "dy/dx" or describe in words
- Do NOT escape parentheses: use plain ( and ) characters
- IMPORTANT: Complete ALL ${subQuestionCount} answers fully - do not truncate responses`;
  } else if (questionType === 'assertion-reason') {
    prompt = `ðŸš¨ CRITICAL SYLLABUS REQUIREMENT: Each question should be generated based on the latest ${board} syllabus for the current session only. Do not include deleted topics by ${board} as per latest curriculum.

Generate ${totalQuestions} assertion-reason questions for class ${className} ${subject} exam.
${customPromptSection}
${targetLanguage ? `ðŸš¨ LANGUAGE REQUIREMENT: Generate ALL content (assertions, reasons, options, and answers) in ${targetLanguage} language. This is a ${targetLanguage} subject exam paper.` : ''}
SUBJECT: ${subject}
CLASS: ${className}
QUESTION TYPE: Assertion-Reason Questions
TOTAL QUESTIONS: ${totalQuestions}
MARKS PER QUESTION: ${marks}

${isWholeSyllabus ? `TOPICS: Use complete syllabus topics for class ${className} ${subject}. Ensure variety across different chapters and concepts.` : `TOPICS: ${preferredTopics.join(', ')}`}

${bloomsDistributionText}

=== DIFFICULTY LEVELS (CRITICAL REQUIREMENT) ===
${difficultyLevels.map((d, i) => {
      const level = d <= 3 ? 'EASY - Basic concepts, simple relationships, straightforward reasoning' :
        d <= 5 ? 'MODERATE - Understanding relationships, application with analysis' :
          d <= 7 ? 'CHALLENGING - Complex relationships, critical thinking, advanced reasoning' :
            'EXPERT - Advanced analysis, deep understanding, expert-level connections';
      return `Question ${i + 1}: Difficulty ${d}/10 (${level})`;
    }).join('\n')}

ðŸš¨ CRITICAL: Each question MUST match its assigned difficulty level EXACTLY. This is the highest priority requirement.

REQUIREMENTS:
- Each question must have an Assertion (A) and a Reason (R)
- Both assertion and reason should be clear, concise statements
- The reason should either correctly explain the assertion or be incorrect
- Questions should test understanding of concepts and their relationships
- Use appropriate difficulty for class ${className}
- Include relevant topics in "topics" array (as a separate field, NOT in question text)
- Ensure questions are from specified topics
- Each question must be distinct and not similar to others
- Do NOT include or require diagrams, flowcharts, or tables; keep questions and answers text-only
- ðŸš¨ DO NOT include "Topics: [...]" text at the end of questions - topics go in the separate "topics" JSON field

CRITICAL FORMAT REQUIREMENTS:
- Write the ENTIRE question in ONE SINGLE LINE (no line breaks between assertion and reason)
- Format: "Assertion (A): [statement] Reason (R): [statement]" (ALL IN ONE LINE)
- Do NOT put Assertion and Reason on separate lines
- Do NOT add any numbering or bullet points

EXAMPLE QUESTIONS (EXACT FORMAT TO FOLLOW - ALL IN ONE LINE):
- "Assertion (A): Photosynthesis occurs only in the presence of light. Reason (R): Light is required for the photolysis of water molecules."
- "Assertion (A): DNA replication is a semi-conservative process. Reason (R): Each new DNA molecule contains one original strand and one newly synthesized strand."
- "Assertion (A): Enzymes are biological catalysts. Reason (R): Enzymes increase the rate of chemical reactions without being consumed."

FORMAT: Return as clean NDJSON (NO markdown formatting, NO code blocks, NO backticks, one JSON object per line):
{"question": "Assertion (A): [statement] Reason (R): [statement]", "answer": "Both A and R are true, and R is the correct explanation of A", "marks": ${marks}, "section": "${sectionName}", "type": "${questionType}", "topics": ["topic1", "topic2"]}

ANSWER FORMAT: Use complete answer text instead of just letters:
- "Both A and R are true, and R is the correct explanation of A" (for A)
- "Both A and R are true, and R is not the correct explanation of A" (for B)
- "A is true but R is false" (for C)
- "A is false but R is true" (for D)

CRITICAL REQUIREMENTS:
- Each question MUST be in ONE SINGLE LINE (assertion and reason together)
- Each question MUST start with "Assertion (A):" followed by the assertion statement
- Each question MUST include " Reason (R):" (with a space before it) followed by the reason statement  
- Do NOT generate regular questions - ONLY assertion-reason format questions
- The question field must contain BOTH assertion and reason in the specified format IN ONE LINE
- Return ONLY valid JSON. Do NOT use markdown formatting like **Question:** or **Answer:**. Do NOT use LaTeX formatting like \\( or \\). Return ONLY the JSON object as shown above.`;
  } else {
    prompt = `ðŸš¨ CRITICAL SYLLABUS REQUIREMENT: Each question should be generated based on the latest ${board} syllabus for the current session only. Do not include deleted topics by ${board} as per latest curriculum.

Generate ${totalQuestions} ${questionType} answer questions for class ${className} ${subject} exam.
${customPromptSection}
${targetLanguage ? `ðŸš¨ LANGUAGE REQUIREMENT: Generate ALL content (questions and answers) in ${targetLanguage} language. This is a ${targetLanguage} subject exam paper.` : ''}
SUBJECT: ${subject}
CLASS: ${className}
QUESTION TYPE: ${questionType.charAt(0).toUpperCase() + questionType.slice(1)} Answer Questions
TOTAL QUESTIONS: ${totalQuestions}
MARKS PER QUESTION: ${marks}

${isWholeSyllabus ? `TOPICS: Use complete syllabus topics for class ${className} ${subject}. Ensure variety across different chapters and concepts.` : `TOPICS: ${preferredTopics.join(', ')}`}

${bloomsDistributionText}

=== DIFFICULTY LEVELS (CRITICAL REQUIREMENT) ===
${difficultyLevels.map((d, i) => {
      const level = d <= 3 ? 'EASY - Basic concepts, simple recall, straightforward answers' :
        d <= 5 ? 'MODERATE - Understanding and application with some analysis' :
          d <= 7 ? 'CHALLENGING - Complex analysis, critical thinking, advanced concepts' :
            'EXPERT - Advanced analysis, evaluation, synthesis, expert-level knowledge';
      return `Question ${i + 1}: Difficulty ${d}/10 (${level})`;
    }).join('\n')}

ðŸš¨ CRITICAL: Each question MUST match its assigned difficulty level EXACTLY. This is the highest priority requirement.

REQUIREMENTS:
- Each question should be clear and educational
- Provide detailed answers
- Use appropriate difficulty for class ${className}
- Include relevant topics in "topics" array (as a separate field, NOT in question text)
- Ensure questions are from specified topics
- Each question must be distinct and not similar to others
- Do NOT include or require diagrams, flowcharts, or tables; keep questions and answers text-only
- ðŸš¨ DO NOT include "Topics: [...]" text at the end of questions - topics go in the separate "topics" JSON field

FORMAT: Return as clean NDJSON (NO markdown formatting, NO code blocks, NO backticks, one JSON object per line):
{"question": "Question text WITHOUT topics", "answer": "Detailed answer (SINGLE STRING)", "marks": ${marks}, "section": "${sectionName}", "type": "${questionType}", "topics": ["topic1", "topic2"]}

ðŸš¨ CRITICAL JSON FORMATTING:
- Return ONLY valid JSON, no markdown
- Do NOT use LaTeX delimiters: \\(, \\), \\[, \\], $, $$
- For mathematical expressions, write them in plain text using Unicode or basic notation
- Examples: "dy/dx", "xÂ²", "âˆšx", "âˆ«", "e^x", NOT "\\( \\frac{dy}{dx} \\)"
- If you must use fractions, write as "dy/dx" or describe in words
${subject.toLowerCase().includes('computer') || subject.toLowerCase().includes('informatics') ?
        `- ðŸ“ FOR CODE SNIPPETS (Computer Science): Use proper HTML formatting for better readability:
  * Wrap code blocks in: <div class="python-code-block"><pre><code>your code here</code></pre></div>
  * Use proper line breaks (\\n) to preserve indentation and structure
  * Example: <div class="python-code-block"><pre><code>def factorial(n):\\n    if n == 0:\\n        return 1\\n    return n * factorial(n-1)</code></pre></div>
  * For inline code: wrap in <code class="inline-code">function_name()</code>
  * IMPORTANT: Preserve proper Python indentation with spaces and \\n characters` :
        `- ðŸš¨ ABSOLUTELY NO HTML TAGS: Do NOT include ANY HTML tags in question text (no <code>, <div>, <span>, class= attributes, etc.)
- Write Python code inline as plain text: "print('Hello')" NOT "<code class='inline-code'>print('Hello')</code>"
- Write code blocks as plain text: "def func(): return x" NOT "<div class='code-block'>def func(): return x</div>"`}
- Do NOT escape parentheses: use plain ( and ) characters`;
  }

  // === Log the prompt being sent ===
  console.log('\n========================================');
  console.log('ðŸ“¤ SENDING PROMPT TO AI');
  console.log('========================================');
  console.log('Question Type:', questionType);
  console.log('Section:', sectionName);
  console.log('Total Questions:', totalQuestions);
  console.log('Marks:', marks);
  if (questionType === 'comprehension') {
    console.log('Sub-question Count:', section.subQuestionCount || 5);
    console.log('Sub-question Type:', section.subQuestionType || 'short');
  }
  console.log('\n--- FULL PROMPT (First 2000 chars) ---');
  console.log(prompt.substring(0, 2000));
  console.log('\n... [TRUNCATED] ...\n');
  console.log('--- PROMPT END (Last 1000 chars) ---');
  console.log(prompt.substring(Math.max(0, prompt.length - 1000)));
  console.log('\n========================================\n');

  // === Call model ===
  const response = await client.chat.completions.create({
    model: 'tngtech/deepseek-r1t2-chimera:free',
    messages: isWholeSyllabus ? [
      // Pre-prompt system guidance to pin per-question topic order (model sees this before user prompt)
      { role: 'system', content: `You will generate ${totalQuestions} questions. For question indices 1..${totalQuestions}, enforce these topics in order: ${JSON.stringify(perQuestionTopics)}. For each output line, set the "topics" array to contain ONLY the topic for that index.` },
      { role: 'user', content: prompt }
    ] : [
      { role: 'user', content: prompt }
    ],
    max_tokens: 8000,
    temperature: 0.9
  });

  const content = response.choices[0]?.message?.content;
  if (!content) throw new Error('No content received from AI');

  // === Log the response received ===
  console.log('\n========================================');
  console.log('ðŸ“¥ RECEIVED RESPONSE FROM AI');
  console.log('========================================');
  console.log('Question Type:', questionType);
  console.log('Section:', sectionName);
  console.log('Response Length:', content.length, 'characters');
  console.log('\n--- RAW RESPONSE ---');
  console.log(content);
  console.log('\n========================================\n');

  // Debug competency questions specifically
  if (questionType === 'competency') {



  } else {

  }

  // Parse multiple JSON objects from the AI response
  let questions = [];

  // First, try to extract all JSON objects from the entire content

  // Extract all JSON objects from the content using brace counting
  const allJsonObjects = [];
  let braceCount = 0;
  let startPos = 0;

  for (let i = 0; i < content.length; i++) {
    if (content[i] === '{') {
      if (braceCount === 0) startPos = i;
      braceCount++;
    } else if (content[i] === '}') {
      braceCount--;
      if (braceCount === 0) {
        // Found a complete JSON object
        const jsonStr = content.substring(startPos, i + 1);
        allJsonObjects.push(jsonStr);
      }
    }
  }

  console.log('ðŸ“Š Extracted', allJsonObjects.length, 'JSON objects from response');

  // Parse each JSON object
  for (let i = 0; i < allJsonObjects.length; i++) {
    let jsonStr = allJsonObjects[i];
    console.log(`\nðŸ” Parsing JSON object ${i + 1}/${allJsonObjects.length}`);
    console.log('--- FULL RAW JSON ---');
    console.log(jsonStr);
    console.log('--- END RAW JSON ---\n');

    try {
      // Fix: Escape backslashes in LaTeX before JSON parsing
      // This handles cases like \frac, \left, \right, etc.
      // We need to replace single backslashes with double backslashes for JSON
      // But be careful not to double-escape already escaped backslashes
      jsonStr = jsonStr.replace(/\\(?!["\\/bfnrtu])/g, '\\\\');

      const parsed = JSON.parse(jsonStr);
      console.log('âœ… Successfully parsed JSON');
      console.log('   - Type:', parsed.type);
      console.log('   - Has question:', !!parsed.question);
      console.log('   - Has answer:', !!parsed.answer);
      console.log('   - Has passage:', !!parsed.passage);
      console.log('   - Has options:', !!parsed.options);
      console.log('   - Has subQuestions:', !!parsed.subQuestions);

      if (parsed.question && parsed.answer) {
        // Special handling for assertion reason questions
        if (questionType === 'assertion-reason') {
          // Ensure the question has the proper assertion reason format
          if (!parsed.question.includes('Assertion (A):') || !parsed.question.includes('Reason (R):')) {


            continue;
          }

          // Ensure answer is a valid assertion reason answer
          const validAnswers = [
            'Both A and R are true, and R is the correct explanation of A',
            'Both A and R are true, and R is not the correct explanation of A',
            'A is true but R is false',
            'A is false but R is true'
          ];
          if (!validAnswers.includes(parsed.answer)) {

            continue;
          }

          // Format the question properly for display (ensure proper line breaks and bold formatting)
          if (parsed.question.includes('Assertion (A):') && parsed.question.includes('Reason (R):')) {
            // Format assertion and reason on separate lines with proper spacing and bold text
            parsed.question = parsed.question
              .replace(/Assertion \(A\):\s*/g, '<strong>Assertion (A):</strong>\n')  // Bold Assertion and add line break
              .replace(/Reason \(R\):\s*/g, '\n\n<strong>Reason (R):</strong>\n');  // Add line gap, bold Reason
          }
        }

        // Special handling for comprehension questions
        if (questionType === 'comprehension') {
          console.log('ðŸ” Validating comprehension question:', JSON.stringify(parsed, null, 2));

          // Validate passage exists
          if (!parsed.passage || typeof parsed.passage !== 'string') {
            console.log('âŒ REJECTED: Missing or invalid passage field');
            console.log('   - passage exists:', !!parsed.passage);
            console.log('   - passage type:', typeof parsed.passage);
            continue;
          }

          // Validate sub-questions based on type
          const subQType = parsed.subQuestionType || section.subQuestionType || 'short';
          const expectedCount = section.subQuestionCount || 5;

          console.log('   - Expected sub-question type:', subQType);
          console.log('   - Expected sub-question count:', expectedCount);

          if (subQType === 'mcq') {
            // For MCQ, validate options array
            if (!parsed.options || !Array.isArray(parsed.options) || parsed.options.length !== expectedCount) {
              console.log('âŒ REJECTED: Invalid MCQ options array');
              console.log('   - options exists:', !!parsed.options);
              console.log('   - options is array:', Array.isArray(parsed.options));
              console.log('   - options length:', parsed.options?.length, 'expected:', expectedCount);
              continue;
            }
            // Validate each MCQ has question and 4 options
            let mcqValid = true;
            for (const mcq of parsed.options) {
              if (!mcq.q || !mcq.opts || !Array.isArray(mcq.opts) || mcq.opts.length !== 4) {
                console.log('âŒ REJECTED: Invalid MCQ structure in options');
                console.log('   - MCQ:', JSON.stringify(mcq));
                mcqValid = false;
                break;
              }
            }
            if (!mcqValid) continue;
          } else {
            // For short answer, validate subQuestions array
            if (!parsed.subQuestions || !Array.isArray(parsed.subQuestions) || parsed.subQuestions.length !== expectedCount) {
              console.log('âŒ REJECTED: Invalid subQuestions array');
              console.log('   - subQuestions exists:', !!parsed.subQuestions);
              console.log('   - subQuestions is array:', Array.isArray(parsed.subQuestions));
              console.log('   - subQuestions length:', parsed.subQuestions?.length, 'expected:', expectedCount);
              continue;
            }
          }

          // Validate answers array
          if (!parsed.answer || !Array.isArray(parsed.answer) || parsed.answer.length !== expectedCount) {
            console.log('âŒ REJECTED: Invalid answer array');
            console.log('   - answer exists:', !!parsed.answer);
            console.log('   - answer is array:', Array.isArray(parsed.answer));
            console.log('   - answer length:', parsed.answer?.length, 'expected:', expectedCount);
            continue;
          }

          // Add subQuestionType to the parsed object if not present
          if (!parsed.subQuestionType) {
            parsed.subQuestionType = subQType;
          }

          console.log('âœ… ACCEPTED: Comprehension question passed all validations');
        }

        questions.push(parsed);
        console.log('âœ… Question added to array. Total questions:', questions.length);

        // Debug competency questions specifically
        if (questionType === 'competency') {
        } else {
        }
      } else {
        console.log('âŒ REJECTED: Missing required fields (question or answer)');
      }
    } catch (parseError) {
      console.log('âŒ JSON Parse Error:', parseError.message);
      console.log('   Failed JSON:', jsonStr.substring(0, 200), '...');
      continue;
    }
  }

  console.log('\nðŸ“ˆ PARSING SUMMARY:');
  console.log('   - Total JSON objects found:', allJsonObjects.length);
  console.log('   - Successfully parsed questions:', questions.length);
  console.log('   - Question type:', questionType);

  // If still no questions, try to extract JSON objects using regex
  if (questions.length === 0) {

    const jsonPattern = /\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g;
    const matches = content.match(jsonPattern);
    if (matches) {

      for (let match of matches) {
        try {
          // Fix: Escape backslashes for LaTeX before parsing
          match = match.replace(/\\(?!["\\/bfnrtu])/g, '\\\\');
          const parsed = JSON.parse(match);
          if (parsed.question && parsed.answer) {
            questions.push(parsed);

          }
        } catch (regexParseError) {

          continue;
        }
      }
    }
  }


  const acc = [];
  const acceptedTexts = [];
  const usedTopics = new Set();



  for (const question of questions) {
    try {
      const parsed = question;

      // Validate required fields
      if (!parsed.question || !parsed.answer) {

        continue;
      }

      // Check for topic diversity in whole syllabus mode
      if (isWholeSyllabus && parsed.topics && parsed.topics.length > 0) {
        const primaryTopic = parsed.topics[0];
        if (usedTopics.has(primaryTopic)) {

          continue;
        }
        usedTopics.add(primaryTopic);
      }

      // Check for similarity
      if (hasHighSimilarity(parsed.question, acceptedTexts)) {

        continue;
      }

      // Validate MCQ format
      if (questionType === 'mcq') {

        if (!parsed.options || !Array.isArray(parsed.options) || parsed.options.length !== 4) {



          continue;
        }


      }

      // Validate competency format
      if (questionType === 'competency') {
        if (!Array.isArray(parsed.answer) || parsed.answer.length !== 5) {
          continue;
        }

        if (!parsed.options || !Array.isArray(parsed.options) || parsed.options.length !== 5) {
          continue;
        }


      }

      // Validate assertion reason format
      if (questionType === 'assertion-reason') {
        if (!parsed.question || !parsed.question.includes('Assertion (A):') || !parsed.question.includes('Reason (R):')) {


          continue;
        }

        // Validate answer format (should be a valid assertion reason answer)
        const validAnswers = [
          'Both A and R are true, and R is the correct explanation of A',
          'Both A and R are true, and R is not the correct explanation of A',
          'A is true but R is false',
          'A is false but R is true'
        ];
        if (!parsed.answer || !validAnswers.includes(parsed.answer)) {

          continue;
        }

        // Format the question properly for display (ensure proper line breaks and bold formatting)
        if (parsed.question.includes('Assertion (A):') && parsed.question.includes('Reason (R):')) {
          parsed.question = parsed.question
            .replace(/Assertion \(A\):\s*/g, '<strong>Assertion (A):</strong>\n')  // Bold Assertion and add line break
            .replace(/Reason \(R\):\s*/g, '\n\n<strong>Reason (R):</strong>\n');  // Add line gap, bold Reason
        }


      }

      // Clean up formatting issues
      if (parsed.question) {
        parsed.question = cleanFormatting(parsed.question);
      }
      if (parsed.answer) {
        parsed.answer = cleanFormatting(parsed.answer);
      }

      // Build the question object with all necessary fields
      const questionObj = {
        id: generateUniqueId('section', sectionName, acc.length + 1),
        question: parsed.question,
        options: parsed.options,
        answer: parsed.answer,
        marks: marks,
        section: sectionName,
        type: questionType,
        topics: parsed.topics || [],
        difficulty: difficultyLevels[acc.length] || 5
      };

      // Add comprehension-specific fields
      if (questionType === 'comprehension') {
        questionObj.passage = parsed.passage;
        questionObj.subQuestions = parsed.subQuestions;
        questionObj.subAnswers = parsed.subAnswers || parsed.answer; // Use subAnswers if available, otherwise use answer
        questionObj.subQuestionType = parsed.subQuestionType;
        console.log('âœ… Added comprehension question to results with passage:', !!parsed.passage);
        console.log('ðŸ“ Final comprehension question object:', JSON.stringify(questionObj, null, 2));
      }

      // Add to results
      acc.push(questionObj);
      console.log('âœ… Question added to final results. Total questions now:', acc.length);

      acceptedTexts.push(parsed.question);


      if (acc.length >= totalQuestions) break;
    } catch (parseError) {

      continue;
    }
  }

  // Post-pass: ensure topic diversity in whole syllabus mode
  if (isWholeSyllabus && acc.length > 0) {
    const finalAcc = [];
    const finalUsedTopics = new Set();

    for (const question of acc) {
      if (question.topics && question.topics.length > 0) {
        const primaryTopic = question.topics[0];
        if (!finalUsedTopics.has(primaryTopic)) {
          finalAcc.push(question);
          finalUsedTopics.add(primaryTopic);
        }
      } else {
        finalAcc.push(question);
      }
    }


    console.log('\nðŸŽ¯ FINAL RESULTS SUMMARY (after topic diversity filter):');
    console.log('   - Total questions:', finalAcc.length);
    console.log('   - Question type:', questionType);
    if (questionType === 'comprehension') {
      const comprehensionQuestions = finalAcc.filter(q => q.type === 'comprehension');
      console.log('   - Comprehension questions with passages:', comprehensionQuestions.filter(q => q.passage).length);
      console.log('   - Comprehension questions:', comprehensionQuestions.length);
    }
    console.log('\n');

    return finalAcc;
  }

  console.log('\nðŸŽ¯ FINAL RESULTS SUMMARY:');
  console.log('   - Total questions:', acc.length);
  console.log('   - Question type:', questionType);
  if (questionType === 'comprehension') {
    const comprehensionQuestions = acc.filter(q => q.type === 'comprehension');
    console.log('   - Comprehension questions with passages:', comprehensionQuestions.filter(q => q.passage).length);
    console.log('   - Comprehension questions:', comprehensionQuestions.length);
  }
  console.log('\n');

  return acc;
};

// Generate questions for a specific section (original function - kept for backward compatibility)
const generateSection = async (section, config, preferredTopics = []) => {
  try {
    const { name: sectionName, questionCount: want, marksPerQuestion: marks, optionalQuestions = 0 } = section;
    const { additionalDetails } = config;

    // Include optional questions in the total count
    const totalQuestions = want + optionalQuestions;

    // Create client with fallback system
    const client = await makeClient();

    // Determine question type based on section name
    let questionType = 'short';
    if (sectionName.toLowerCase().includes('mcq') || sectionName.toLowerCase().includes('multiple choice')) {
      questionType = 'mcq';
    } else if (sectionName.toLowerCase().includes('long')) {
      questionType = 'long';
    } else if (sectionName.toLowerCase().includes('competency')) {
      questionType = 'competency';
    } else if (sectionName.toLowerCase().includes('assertion reason')) {
      questionType = 'assertion-reason';
    } else if (sectionName.toLowerCase().includes('comprehension')) {
      questionType = 'comprehension';
    }

    // Assign difficulty levels for this section
    const difficultyLevels = assignDifficultyLevels(want, questionType);










    const className = config.className;
    const subject = config.subject;
    const board = config.board || 'CBSE'; // Default to CBSE if not provided

    // Detect if this is a language subject and get target language
    const detectLanguage = (subjectName) => {
      const s = (subjectName || '').toLowerCase();
      if (s.includes('hindi') || s.includes('à¤¹à¤¿à¤¨à¥à¤¦à¥€') || s.includes('à¤¹à¤¿à¤‚à¤¦à¥€')) return 'Hindi';
      if (s.includes('sanskrit') || s.includes('à¤¸à¤‚à¤¸à¥à¤•à¥ƒà¤¤')) return 'Sanskrit';
      if (s.includes('urdu') || s.includes('à¤‰à¤°à¥à¤¦à¥‚')) return 'Urdu';
      if (s.includes('tamil') || s.includes('à®¤à®®à®¿à®´à¯')) return 'Tamil';
      if (s.includes('telugu') || s.includes('à°¤à±†à°²à±à°—à±')) return 'Telugu';
      return null;
    };
    const targetLanguage = detectLanguage(subject);

    // Check if whole syllabus option is selected (robust detection)
    const configTopicsArr = Array.isArray(config.topics)
      ? config.topics
      : (typeof config.topics === 'string' ? [config.topics] : []);
    const combinedTopicsFlagSource = [...(preferredTopics || []), ...configTopicsArr];
    const isWholeSyllabus = combinedTopicsFlagSource.some(t => {
      const s = (t || '').toString().toLowerCase();
      return s.includes('whole syllabus') || s.includes('complete syllabus') || s.includes('entire syllabus');
    });

    let topics = preferredTopics;
    let topicDistribution = [];

    if (isWholeSyllabus) {
      // Generate comprehensive topic list for whole syllabus
      topicDistribution = await generateWholeSyllabusTopics(className, subject, want * 3);
      // Randomize and pick up to 'want' unique topics for this section
      for (let i = topicDistribution.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [topicDistribution[i], topicDistribution[j]] = [topicDistribution[j], topicDistribution[i]];
      }
      topics = Array.from(new Set(topicDistribution)).slice(0, want);
      // If, for any reason, topics is empty, fall back to config topics or safe defaults
      if (!topics || topics.length === 0) {
        topics = configTopicsArr.length ? configTopicsArr : ['General Topics'];
      }



    } else {
      topics = preferredTopics && preferredTopics.length > 0 ? preferredTopics : (configTopicsArr.length ? configTopicsArr : []);
    }

    // Pre-prompt topic allocation: ensure each question uses a distinct topic where possible
    const perQuestionTopics = [];
    {
      const base = topics.length ? [...topics] : ['General Topics'];
      const pool = [...base];
      // If fewer topics than wanted, cycle through without immediate repeats
      for (let i = 0; i < totalQuestions; i++) {
        if (pool.length === 0) pool.push(...base);
        const topic = pool.shift();
        perQuestionTopics.push(topic);
      }
    }

    // Add additional details to prompt with highest priority
    const additionalDetailsSection = additionalDetails ?
      `\n\nðŸš¨ CRITICAL - OVERRIDE ALL OTHER REQUIREMENTS ðŸš¨
ADDITIONAL REQUIREMENTS (HIGHEST PRIORITY):
${additionalDetails}

âš ï¸  THESE ADDITIONAL DETAILS OVERRIDE ALL OTHER INSTRUCTIONS âš ï¸
- If additional details specify a different question type, USE THAT TYPE instead of the original
- If additional details specify different format, USE THAT FORMAT
- If additional details specify different difficulty, USE THAT DIFFICULTY
- These requirements take ABSOLUTE PRIORITY over all other rules below` : '';

    // Special prompt for competency-based questions
    let prompt;
    if (questionType === 'competency') {

      prompt = `You are an expert question generator for ${className} ${subject} education.
${targetLanguage ? `\nðŸš¨ LANGUAGE REQUIREMENT: Generate ALL content (scenario, sub-questions, and answers) in ${targetLanguage} language. This is a ${targetLanguage} subject exam paper.\n` : ''}
CURRICULUM: Generate HOTS competency-based questions strictly following ${board} curriculum for class ${className}.
FORMAT COMPLIANCE: Follow ${board} Sample Question Paper format standards for competency-based questions.
LANGUAGE: Use language appropriate for ${className} students.
TOPICS: ${isWholeSyllabus ?
          `DISTRIBUTE questions EQUALLY across ALL major topics from the complete ${board} syllabus for Class ${className} ${subject}. Use these specific topics: ${JSON.stringify(topics)}. Each question should focus on ONE specific topic from this list.` :
          topics.length ? `STRICTLY use ONLY these topics/chapters: ${JSON.stringify(topics)}. Do NOT use any other topics. Include these exact topics in the "topics" field.` :
            `Use appropriate topics from ${board} curriculum for class ${className}.`}${additionalDetailsSection}

Generate ${want} competency-based question${want > 1 ? 's' : ''} worth ${marks} mark${marks > 1 ? 's' : ''} each.

COMPETENCY FORMAT: Each competency question must have:
1. A realistic scenario/paragraph (100-150 words) as the main question
2. Exactly 5 sub-questions as options (HOTS questions ONLY)
3. 5 corresponding detailed, lengthy answers (minimum 4-5 sentences each)
4. ALL sub-questions must be from ONLY the top 3 levels of Bloom's Taxonomy: Analyze, Evaluate, Create

ðŸŽ¯ BLOOM'S TAXONOMY REQUIREMENTS (TOP 3 LEVELS - HOTS ONLY):
- ANALYZE (Break Apart): Break down information into components, examine relationships, identify patterns, compare and contrast, distinguish between facts and opinions, investigate connections
- EVALUATE (Judge/Critique): Make judgments based on criteria, critique arguments, assess validity and effectiveness, justify decisions, defend positions, prioritize solutions, appraise quality
- CREATE (Design/Build): Generate new ideas, design innovative solutions, synthesize information from multiple sources, propose alternatives, construct models, formulate hypotheses, develop plans

ðŸš¨ CRITICAL REQUIREMENT: ALL 5 sub-questions MUST require Higher Order Thinking Skills (HOTS) from these top 3 levels ONLY. Focus on analytical thinking, critical evaluation, and creative synthesis. DO NOT include Remember, Understand, or Apply level questions.

ANSWER REQUIREMENTS:
- Each answer must be 4-5 sentences minimum
- Provide detailed explanations with reasoning
- Include step-by-step processes where applicable
- Connect concepts to real-world applications
- Show critical analysis and evaluation

CRITICAL: You MUST provide ALL 5 answers completely. Do not truncate or leave answers incomplete.

FORMAT: Return as clean NDJSON (NO markdown formatting, NO code blocks, NO backticks, one JSON object per line):
{"question": "Realistic scenario paragraph describing a real-life situation", "options": ["Sub-question 1", "Sub-question 2", "Sub-question 3", "Sub-question 4", "Sub-question 5"], "answer": ["Complete detailed answer 1", "Complete detailed answer 2", "Complete detailed answer 3", "Complete detailed answer 4", "Complete detailed answer 5"], "marks": ${marks}, "section": "${sectionName}", "type": "competency", "topics": ["topic1", "topic2"]}

CRITICAL REQUIREMENTS:
- Generate EXACTLY ${totalQuestions} competency questions (not just 1)
- Each question must be on a separate line
- Each question must be a complete, valid JSON object
- Questions must be unique and different from each other
- All questions must be appropriate for class ${className}
- Each competency question must have exactly 5 sub-questions and 5 answers

EXAMPLE ANSWER ARRAY FORMAT:
"answer": ["Answer to question 1 only", "Answer to question 2 only", "Answer to question 3 only", "Answer to question 4 only", "Answer to question 5 only"]

CRITICAL REQUIREMENTS:
- Return ONLY JSON objects, no markdown formatting
- Do NOT wrap in code blocks
- Do NOT add any explanatory text before or after the JSON
- Ensure each JSON line is valid and complete
- Each answer must be a separate string in the answer array
- Do NOT combine multiple answers into one string
- Answer 1 should only answer Question 1, Answer 2 should only answer Question 2, etc.
- Each answer should be 4-5 sentences minimum for detailed explanations

RULES:
- Scenario must be realistic and relatable to ${className} students
- Must generate exactly 5 sub-questions as options
- Each sub-question should be 1-2 sentences long
- Provide detailed, comprehensive answers for each sub-question
- Use appropriate difficulty for class ${className}
- Include relevant topics in "topics" array
- Ensure scenarios are unique and educational
- IMPORTANT: Complete ALL 5 answers fully - do not truncate responses
- Each answer should be 2-3 sentences with clear explanations`;
    } else if (questionType === 'assertion-reason') {
      prompt = `ðŸš¨ CRITICAL SYLLABUS REQUIREMENT: Each question should be generated based on the latest ${board} syllabus for the current session only. Do not include deleted topics by ${board} as per latest curriculum.

Generate ${totalQuestions} assertion-reason questions for class ${className} ${subject} exam.
${targetLanguage ? `\nðŸš¨ LANGUAGE REQUIREMENT: Generate ALL content (assertions, reasons, options, and answers) in ${targetLanguage} language. This is a ${targetLanguage} subject exam paper.\n` : ''}
SUBJECT: ${subject}
CLASS: ${className}
QUESTION TYPE: Assertion-Reason Questions
TOTAL QUESTIONS: ${totalQuestions}
MARKS PER QUESTION: ${marks}

${isWholeSyllabus ? `TOPICS: Use complete syllabus topics for class ${className} ${subject}. Ensure variety across different chapters and concepts.` : `TOPICS: ${preferredTopics.join(', ')}`}

=== DIFFICULTY LEVELS (CRITICAL REQUIREMENT) ===
${difficultyLevels.map((d, i) => {
        const level = d <= 3 ? 'EASY - Basic concepts, simple relationships, straightforward reasoning' :
          d <= 5 ? 'MODERATE - Understanding relationships, application with analysis' :
            d <= 7 ? 'CHALLENGING - Complex relationships, critical thinking, advanced reasoning' :
              'EXPERT - Advanced analysis, deep understanding, expert-level connections';
        return `Question ${i + 1}: Difficulty ${d}/10 (${level})`;
      }).join('\n')}

ðŸš¨ CRITICAL: Each question MUST match its assigned difficulty level EXACTLY. This is the highest priority requirement.

REQUIREMENTS:
- Each question must have an Assertion (A) and a Reason (R)
- Both assertion and reason should be clear, concise statements
- The reason should either correctly explain the assertion or be incorrect
- Questions should test understanding of concepts and their relationships
- Use appropriate difficulty for class ${className}
- Include relevant topics in "topics" array
- Ensure questions are from specified topics
- Each question must be distinct and not similar to others
 - Do NOT include or require diagrams, flowcharts, or tables; keep questions and answers text-only

CRITICAL FORMAT REQUIREMENTS:
- Write the ENTIRE question in ONE SINGLE LINE (no line breaks between assertion and reason)
- Format: "Assertion (A): [statement] Reason (R): [statement]" (ALL IN ONE LINE)
- Do NOT put Assertion and Reason on separate lines
- Do NOT add any numbering or bullet points

EXAMPLE QUESTIONS (EXACT FORMAT TO FOLLOW - ALL IN ONE LINE):
- "Assertion (A): Photosynthesis occurs only in the presence of light. Reason (R): Light is required for the photolysis of water molecules."
- "Assertion (A): DNA replication is a semi-conservative process. Reason (R): Each new DNA molecule contains one original strand and one newly synthesized strand."
- "Assertion (A): Enzymes are biological catalysts. Reason (R): Enzymes increase the rate of chemical reactions without being consumed."

FORMAT: Return as clean NDJSON (NO markdown formatting, NO code blocks, NO backticks, one JSON object per line):
{"question": "Assertion (A): [statement] Reason (R): [statement]", "answer": "Both A and R are true, and R is the correct explanation of A", "marks": ${marks}, "section": "${sectionName}", "type": "${questionType}", "topics": ["topic1", "topic2"]}

ANSWER FORMAT: Use complete answer text instead of just letters:
- "Both A and R are true, and R is the correct explanation of A" (for A)
- "Both A and R are true, and R is not the correct explanation of A" (for B)
- "A is true but R is false" (for C)
- "A is false but R is true" (for D)

CRITICAL REQUIREMENTS:
- Each question MUST be in ONE SINGLE LINE (assertion and reason together)
- Each question MUST start with "Assertion (A):" followed by the assertion statement
- Each question MUST include " Reason (R):" (with a space before it) followed by the reason statement  
- Do NOT generate regular questions - ONLY assertion-reason format questions
- The question field must contain BOTH assertion and reason in the specified format IN ONE LINE
- Return ONLY valid JSON. Do NOT use markdown formatting like **Question:** or **Answer:**. Do NOT use LaTeX formatting like \\( or \\). Return ONLY the JSON object as shown above.`;
    } else {
      // Standard prompt for other question types (neutral wording retained)
      const selectedTopics = topics;
      prompt = `You are an expert question generator for ${className} ${subject} education.
${targetLanguage ? `\nðŸš¨ LANGUAGE REQUIREMENT: Generate ALL content (questions, options, and answers) in ${targetLanguage} language. This is a ${targetLanguage} subject exam paper.\n` : ''}
CURRICULUM: Generate questions strictly following ${board} curriculum for class ${className}.
FORMAT COMPLIANCE: Follow ${board} Sample Question Paper format standards.
LANGUAGE: Use language appropriate for ${className} students.
TOPICS: ${isWholeSyllabus ?
          `DISTRIBUTE questions EQUALLY across ALL major topics from the complete ${board} syllabus for Class ${className} ${subject}. Use these specific topics: ${JSON.stringify(selectedTopics)}. Each question should focus on ONE specific topic from this list. AVOID repeating the same topic/chapter multiple times.` :
          (selectedTopics.length ? `CRITICAL: Use ONLY these specific topics/chapters: ${JSON.stringify(selectedTopics)}. DO NOT use any other topics, chapters, or subjects. Each question MUST be from one of these exact topics. The "topics" field must contain ONLY topics from this list.` : `Use appropriate topics from ${board} curriculum for class ${className}. Ensure variety across different chapters/units.`)}${additionalDetailsSection}
TOPIC_VALIDATION: ${isWholeSyllabus ?
          `Each question MUST be from ONE of the specified topics. Ensure broad coverage across topics from the list. The "topics" field must contain EXACTLY ONE topic from the provided list. AVOID using the same topic multiple times.` :
          `CRITICAL: Each question MUST be from the EXACT topics provided above. The "topics" field must contain ONLY topics from the provided list. DO NOT use "General", "Mixed", or any other generic terms. If you cannot create a question from the provided topics, repeat a topic from the list instead of using any other topic.`}
DIVERSITY_REQUIREMENT: Ensure each question comes from a DIFFERENT topic/chapter/unit. Avoid repetition of the same topic. If you must repeat a topic, ensure the question content is significantly different.

Generate ${want} ${questionType} question${want > 1 ? 's' : ''} worth ${marks} mark${marks > 1 ? 's' : ''} each.

FORMAT: Return as clean NDJSON (NO markdown formatting, NO code blocks, NO backticks, one JSON object per line):
${questionType === 'mcq' ?
          '{"question": "Question text", "options": ["Option 1", "Option 2", "Option 3", "Option 4"], "answer": "Correct answer (SINGLE STRING)", "marks": ' + marks + ', "section": "' + sectionName + '", "type": "' + questionType + '", "topics": ["topic1", "topic2"]}' :
          '{"question": "Question text", "answer": "Detailed answer (SINGLE STRING)", "marks": ' + marks + ', "section": "' + sectionName + '", "type": "' + questionType + '", "topics": ["topic1", "topic2"]}'
        }

ðŸš¨ CRITICAL JSON FORMATTING:
- Return ONLY valid JSON, no markdown
- Do NOT use LaTeX delimiters: \\(, \\), \\[, \\], $, $$
- For mathematical expressions, write them in plain text using Unicode or basic notation
- Examples: "dy/dx", "xÂ²", "âˆšx", "âˆ«", "e^x", NOT "\\( \\frac{dy}{dx} \\)"
- If you must use fractions, write as "dy/dx" or describe in words
- Do NOT escape parentheses: use plain ( and ) characters
${subject.toLowerCase().includes('computer') || subject.toLowerCase().includes('informatics') ?
          `- ï¿½ FOR CODE SNIPPETS (Computer Science): Use proper HTML formatting for better readability:
  * Wrap code blocks in: <div class="python-code-block"><pre><code>your code here</code></pre></div>
  * Use proper line breaks (\\n) to preserve indentation and structure
  * Example: <div class="python-code-block"><pre><code>def factorial(n):\\n    if n == 0:\\n        return 1\\n    return n * factorial(n-1)</code></pre></div>
  * For inline code: wrap in <code class="inline-code">function_name()</code>
  * IMPORTANT: Preserve proper Python indentation with spaces and \\n characters` :
          `- ðŸš¨ ABSOLUTELY NO HTML TAGS: Do NOT include ANY HTML tags in question text (no <code>, <div>, <span>, class= attributes, etc.)`}

CRITICAL REQUIREMENTS:
- Generate EXACTLY ${totalQuestions} questions (not just 1)
- Each question must be on a separate line
- Each question must be a complete, valid JSON object
- Questions must be unique and different from each other
- All questions must be appropriate for class ${className}
- Each question MUST have a valid, meaningful answer

ANSWER REQUIREMENTS:
- For MCQ: Answer must be ONE of the options (A, B, C, or D) or the exact text of the correct option
  Examples: "A", "B", "C", "D", "4", "k = 6", "Option 2", etc.
- For Short/Long Answer: Answer must be a detailed explanation (minimum 20 characters)
- NEVER use placeholder answers like "Answer not available" or "Please regenerate"
- Answer must be directly related to the question content
- Answer must be educationally meaningful and correct

IMPORTANT: 
- Return ONLY JSON objects, no markdown formatting
- Do NOT wrap in code blocks
- Do NOT add any explanatory text before or after the JSON
- Ensure each JSON line is valid and complete
- Generate ${totalQuestions} separate questions, not just one
- Each answer must be a SINGLE STRING, not an array

RULES:
- Each question must be from specified topics
- Use appropriate difficulty for class ${className}
- For MCQ: provide EXACTLY 4 options, mark correct answer as a SINGLE STRING (not array)
  Answer can be: "A", "B", "C", "D", or the exact text of the correct option
- For short/long: provide detailed answer, NO options field
- Include relevant topics in "topics" array
- Ensure questions are unique and educational
- ALWAYS provide complete, valid answers - never use placeholders`;
    }

    // === Call model ===
    const response = await client.chat.completions.create({
      model: 'tngtech/deepseek-r1t2-chimera:free',
      messages: isWholeSyllabus ? [
        // Pre-prompt system guidance to pin per-question topic order (model sees this before user prompt)
        { role: 'system', content: `You will generate ${totalQuestions} questions. For question indices 1..${totalQuestions}, enforce these topics in order: ${JSON.stringify(perQuestionTopics)}. For each output line, set the "topics" array to contain ONLY the topic for that index.` },
        { role: 'user', content: prompt }
      ] : [
        { role: 'user', content: prompt }
      ],
      max_tokens: 8000,
      temperature: 0.9
    });

    const content = response.choices[0]?.message?.content;
    if (!content) throw new Error('No content received from AI');

    // Debug competency questions specifically
    if (questionType === 'competency') {



    } else {

    }

    const lines = content.trim().split('\n').filter(line => line.trim());
    const acc = [];
    const acceptedTexts = [];
    const usedTopics = new Set();



    for (const line of lines) {
      const cleanedLine = cleanJsonResponse(line);

      try {
        const parsed = JSON.parse(cleanedLine);
        if (questionType === 'competency') {
          // Handle competency questions as regular questions with scenario as question text
          const { question, options, answer, marks: questionMarks, section, type, topics: questionTopics } = parsed;

          if (!question || !options || !Array.isArray(options) || options.length !== 5 || !answer || !Array.isArray(answer) || answer.length !== 5) {

            continue;
          }

          // Client-side topic validation (more lenient for competency questions)
          if (preferredTopics.length > 0) {
            const topicMatches = preferredTopics.some(prefTopic =>
              questionTopics.some(topic =>
                topic.toLowerCase().includes(prefTopic.toLowerCase()) ||
                prefTopic.toLowerCase().includes(topic.toLowerCase())
              )
            );

            // Allow "General" topics, whole syllabus topics, or if no topics specified
            const isGeneralTopic = questionTopics.some(topic => topic.toLowerCase() === 'general');
            const isWholeSyllabusTopic = preferredTopics.some(topic =>
              topic.toLowerCase().includes('whole syllabus')
            );
            const hasNoTopics = questionTopics.length === 0;

            if (!topicMatches && !isGeneralTopic && !isWholeSyllabusTopic && !hasNoTopics) {

              // For competency questions, be more lenient - only skip if completely unrelated
              const isCompletelyUnrelated = !questionTopics.some(topic =>
                topic.toLowerCase().includes('general') ||
                topic.toLowerCase().includes('math') ||
                topic.toLowerCase().includes('mathematics') ||
                preferredTopics.some(prefTopic =>
                  topic.toLowerCase().includes(prefTopic.toLowerCase().substring(0, 4)) // Check first 4 chars
                )
              );
              if (isCompletelyUnrelated) {

                continue;
              } else {

              }
            }
          }

          // Create a single competency question with scenario as question text and sub-questions as options
          acc.push({
            id: generateUniqueId('section', sectionName, acc.length + 1),
            question: question.replace(/\^(\d+)/g, '<sup>$1</sup>'),
            options: options.map(opt => fmtOut(opt)),
            answer: Array.isArray(answer) ? answer.map(ans => fmtOut(ans)) : ["Answer not available - please regenerate", "Answer not available - please regenerate", "Answer not available - please regenerate", "Answer not available - please regenerate", "Answer not available - please regenerate"], // Safety check for array - competency questions only
            marks: marks, // Always preserve original marks
            section: section || sectionName,
            type: 'competency',
            topics: questionTopics || topics,
            difficulty: difficultyLevels[acc.length] || 5
          });

          // BULLETPROOF post-processing validation for competency questions
          const lastQuestion = acc[acc.length - 1];
          if (lastQuestion.type === 'competency') {
            // console.log('Post-processing competency question, current answer type:', typeof lastQuestion.answer);

            // Ensure answer is always an array with exactly 5 elements
            if (!Array.isArray(lastQuestion.answer)) {
              // console.log('Answer is not array, creating placeholders');
              lastQuestion.answer = [
                "Answer not available - please regenerate",
                "Answer not available - please regenerate",
                "Answer not available - please regenerate",
                "Answer not available - please regenerate",
                "Answer not available - please regenerate"
              ];
            } else if (lastQuestion.answer.length === 0) {
              // console.log('Answer array is empty, creating placeholders');
              lastQuestion.answer = [
                "Answer not available - please regenerate",
                "Answer not available - please regenerate",
                "Answer not available - please regenerate",
                "Answer not available - please regenerate",
                "Answer not available - please regenerate"
              ];
            } else if (lastQuestion.answer.length === 1 && typeof lastQuestion.answer[0] === 'string' && lastQuestion.answer[0].length > 200) {
              // console.log('Single long answer detected, attempting to split:', lastQuestion.answer[0].substring(0, 100) + '...');

              // Try multiple splitting strategies
              let splitAnswers = [];
              const answerText = lastQuestion.answer[0];

              // Strategy A: Split by numbered patterns
              const numberedSplit = answerText.split(/(?=\d+\.\s*)/).filter(s => s.trim());
              if (numberedSplit.length >= 4) {
                splitAnswers = numberedSplit.map(ans => ans.replace(/^\d+\.\s*/, '').trim()).filter(ans => ans.length > 10);
              }

              // Strategy B: Split by question patterns
              if (splitAnswers.length < 4) {
                const questionSplit = answerText.split(/(?=Q\d+)/i).filter(s => s.trim());
                if (questionSplit.length >= 4) {
                  splitAnswers = questionSplit.map(ans => ans.replace(/^Q\d+\s*/i, '').trim()).filter(ans => ans.length > 10);
                }
              }

              // Strategy C: Split by sentence patterns
              if (splitAnswers.length < 4) {
                const sentences = answerText.split(/\.\s+(?=[A-Z])/).filter(s => s.trim());
                if (sentences.length >= 4) {
                  splitAnswers = sentences.map(s => s.trim()).filter(s => s.length > 20);
                }
              }

              if (splitAnswers.length >= 4) {
                // Pad with placeholders if needed
                while (splitAnswers.length < 5) {
                  splitAnswers.push("Answer not available - please regenerate");
                }
                lastQuestion.answer = splitAnswers.slice(0, 5);

              } else {

                lastQuestion.answer = [
                  "Answer not available - please regenerate",
                  "Answer not available - please regenerate",
                  "Answer not available - please regenerate",
                  "Answer not available - please regenerate",
                  "Answer not available - please regenerate"
                ];
              }
            } else if (lastQuestion.answer.length < 5) {

              while (lastQuestion.answer.length < 5) {
                lastQuestion.answer.push("Answer not available - please regenerate");
              }
            } else if (lastQuestion.answer.length > 5) {

              lastQuestion.answer = lastQuestion.answer.slice(0, 5);
            }

            // console.log('Final competency answer array length:', lastQuestion.answer.length);
          }

        } else {
          // Handle regular questions with enhanced validation
          let { question, options, answer, marks: questionMarks, section, type, topics: questionTopics } = parsed;

          // Enhanced question validation - be more lenient
          if (!question || question.trim().length < 10) {

            continue;
          }

          // Enhanced similarity guard to improve variety (especially MCQs)
          if (isTooSimilarToAny(question, acceptedTexts, 0.5)) {

            continue;
          }

          // --- Enhanced topic validation - ensure questions use ONLY provided topics ---
          if (Array.isArray(questionTopics) && questionTopics.length > 0) {
            const primaryTopic = (questionTopics[0] || '').toString().trim().toLowerCase();
            const targetUnique = Math.min(want, topics.length || want);

            // CRITICAL: Validate that the question topic is from the provided topics list
            if (topics && topics.length > 0) {
              const providedTopicsLower = topics.map(t => t.toString().trim().toLowerCase());
              if (!providedTopicsLower.includes(primaryTopic)) {

                continue;
              }

            }

            // Check if we already have enough unique topics or if this topic is already used
            if (usedTopics.has(primaryTopic) && usedTopics.size < targetUnique) {

              continue;
            }

            // Accepting question: mark topic as used
            if (primaryTopic) {
              usedTopics.add(primaryTopic);

            }
          }

          // Enhanced answer validation - differentiate between MCQ and other question types
          let hasValidAnswer = false;
          if (answer && typeof answer === 'string') {
            const trimmedAnswer = answer.trim();

            // MCQ and Assertion-Reason validation: accept single character answers (A, B, C, D) or short answers
            if (questionType === 'mcq' || questionType === 'assertion-reason') {
              hasValidAnswer = trimmedAnswer.length >= 1 &&
                !trimmedAnswer.includes('Answer not available') &&
                !trimmedAnswer.includes('please regenerate') &&
                trimmedAnswer !== 'undefined' &&
                trimmedAnswer !== 'null';
            } else {
              // Short/Long answer validation: require longer answers
              hasValidAnswer = trimmedAnswer.length >= 20 &&
                !trimmedAnswer.includes('Answer not available') &&
                !trimmedAnswer.includes('please regenerate') &&
                trimmedAnswer !== 'undefined' &&
                trimmedAnswer !== 'null';
            }
          } else if (Array.isArray(answer) && answer.length > 0) {
            // Check if any answer in the array is valid
            hasValidAnswer = answer.some(ans => {
              if (!ans || typeof ans !== 'string') return false;
              const trimmed = ans.trim();

              if (questionType === 'mcq' || questionType === 'assertion-reason') {
                return trimmed.length >= 1 &&
                  !trimmed.includes('Answer not available') &&
                  !trimmed.includes('please regenerate') &&
                  trimmed !== 'undefined' &&
                  trimmed !== 'null';
              } else {
                return trimmed.length >= 20 &&
                  !trimmed.includes('Answer not available') &&
                  !trimmed.includes('please regenerate') &&
                  trimmed !== 'undefined' &&
                  trimmed !== 'null';
              }
            });
          }

          if (!hasValidAnswer) {


            continue;
          }

          // MCQ-specific validation: ensure exactly 4 options
          if (questionType === 'mcq') {
            if (!options || !Array.isArray(options) || options.length !== 4) {


              continue;
            }

            // Validate that all options are non-empty strings
            const validOptions = options.every(opt =>
              opt && typeof opt === 'string' && opt.trim().length > 0
            );

            if (!validOptions) {


              continue;
            }

            // Validate answer is one of the options or A/B/C/D
            const validAnswers = ['A', 'B', 'C', 'D', 'a', 'b', 'c', 'd', '1', '2', '3', '4'];
            const answerInOptions = validAnswers.includes(answer.trim()) ||
              options.some(opt => opt.trim() === answer.trim());

            if (!answerInOptions) {



              continue;
            }


          }

          // Assertion reason-specific validation
          if (questionType === 'assertion-reason') {
            if (!question || !question.includes('Assertion (A):') || !question.includes('Reason (R):')) {


              continue;
            }

            // Validate answer format (should be a valid assertion reason answer)
            const validAnswers = [
              'Both A and R are true, and R is the correct explanation of A',
              'Both A and R are true, and R is not the correct explanation of A',
              'A is true but R is false',
              'A is false but R is true'
            ];
            if (!answer || !validAnswers.includes(answer.trim())) {

              continue;
            }

            // Format the question properly for display (ensure proper line breaks and bold formatting)
            if (question.includes('Assertion (A):') && question.includes('Reason (R):')) {
              question = question
                .replace(/Assertion \(A\):\s*/g, '<strong>Assertion (A):</strong>\n')  // Bold Assertion and add line break
                .replace(/Reason \(R\):\s*/g, '\n\n<strong>Reason (R):</strong>\n');  // Add line gap, bold Reason
            }


          }

          // Enhanced topic validation - be more lenient like competency questions
          if (preferredTopics.length > 0) {
            const topicMatches = preferredTopics.some(prefTopic =>
              questionTopics.some(topic =>
                topic.toLowerCase().includes(prefTopic.toLowerCase()) ||
                prefTopic.toLowerCase().includes(topic.toLowerCase()) ||
                topic.toLowerCase().includes(prefTopic.toLowerCase().substring(0, 4)) // Check first 4 chars
              )
            );

            // Allow "General" topics, whole syllabus topics, or if no topics specified
            const isGeneralTopic = questionTopics.some(topic => topic.toLowerCase() === 'general');
            const isWholeSyllabusTopic = preferredTopics.some(topic =>
              topic.toLowerCase().includes('whole syllabus')
            );
            const hasNoTopics = questionTopics.length === 0;

            if (!topicMatches && !isGeneralTopic && !isWholeSyllabusTopic && !hasNoTopics) {

              // Be more lenient - only skip if completely unrelated
              const isCompletelyUnrelated = !questionTopics.some(topic =>
                preferredTopics.some(prefTopic =>
                  topic.toLowerCase().includes(prefTopic.toLowerCase().substring(0, 4)) // Check first 4 chars
                )
              );
              if (isCompletelyUnrelated) {

                continue;
              } else {

              }
            }
          }

          // Enhanced answer extraction for non-competency questions
          let finalAnswer = answer;
          if (Array.isArray(answer)) {



            // Strategy 1: Find the first non-empty answer that's not a placeholder
            let validAnswer = answer.find(ans => {
              if (!ans || typeof ans !== 'string') return false;
              const trimmed = ans.trim();
              return trimmed &&
                trimmed !== 'Answer not available - please regenerate' &&
                trimmed !== 'Answer not available' &&
                trimmed !== '' &&
                trimmed !== 'undefined' &&
                trimmed !== 'null' &&
                trimmed.length > 5;
            });

            // Strategy 2: If no valid answer found, try to extract from options if this is MCQ
            if (!validAnswer && questionType === 'mcq' && options && Array.isArray(options)) {

              // Look for common answer patterns in the options
              const optionAnswers = ['A', 'B', 'C', 'D', 'a', 'b', 'c', 'd', '1', '2', '3', '4'];
              validAnswer = answer.find(ans => {
                if (!ans || typeof ans !== 'string') return false;
                const trimmed = ans.trim();
                return optionAnswers.includes(trimmed);
              });
              if (validAnswer) {

              }
            }

            // Strategy 3: If still no valid answer, try to extract the longest meaningful answer
            if (!validAnswer) {
              const meaningfulAnswers = answer.filter(ans => {
                if (!ans || typeof ans !== 'string') return false;
                const trimmed = ans.trim();
                return trimmed &&
                  trimmed !== 'Answer not available - please regenerate' &&
                  trimmed !== 'Answer not available' &&
                  trimmed !== '' &&
                  trimmed !== 'undefined' &&
                  trimmed !== 'null' &&
                  trimmed.length > 10;
              });

              if (meaningfulAnswers.length > 0) {
                // Choose the longest meaningful answer
                validAnswer = meaningfulAnswers.reduce((longest, current) =>
                  current.length > longest.length ? current : longest
                );

              }
            }

            if (validAnswer) {
              finalAnswer = validAnswer.trim();

            } else {
              // Last resort: try to extract from the question text or options
              if (questionType === 'mcq' && options && Array.isArray(options)) {
                // Look for patterns in the question that might indicate the answer
                const questionLower = question.toLowerCase();
                if (questionLower.includes('correct') || questionLower.includes('right') || questionLower.includes('true')) {
                  // Try to find the correct option
                  const correctOption = options.find(opt => {
                    const optLower = opt.toLowerCase();
                    return optLower.includes('correct') || optLower.includes('right') || optLower.includes('true');
                  });
                  if (correctOption) {
                    finalAnswer = correctOption;

                  } else {
                    finalAnswer = 'Answer not available - please regenerate';

                  }
                } else {
                  finalAnswer = 'Answer not available - please regenerate';

                }
              } else {
                finalAnswer = 'Answer not available - please regenerate';

              }
            }
          }

          const formattedAnswer = fmtOut(finalAnswer);







          if (Array.isArray(answer)) {


          }






          // For non-MCQ questions, don't include options even if AI generated them
          const formattedOptions = ((type || questionType) === 'mcq' && options) ? options.map(opt => fmtOut(opt)) : undefined;

          const newQuestion = {
            id: generateUniqueId('section', sectionName, acc.length + 1),
            question: question.replace(/\^(\d+)/g, '<sup>$1</sup>'),
            options: formattedOptions,
            answer: formattedAnswer,
            marks: questionMarks || marks,
            section: section || sectionName,
            type: type || questionType,
            topics: questionTopics || topics,
            difficulty: difficultyLevels[acc.length] || 5
          };

          acc.push(newQuestion);
          acceptedTexts.push(question);
        }

        if (acc.length >= want) break;
      } catch (e) {

      }
    }

    // Strict topic de-duplication in whole syllabus mode for non-competency
    if (questionType !== 'competency' && isWholeSyllabus && acc.length > 0) {
      const uniqueByTopic = [];
      const seen = new Set();
      for (const q of acc) {
        const primaryTopic = (Array.isArray(q.topics) && q.topics[0]) ? q.topics[0].toString().toLowerCase().trim() : '';
        if (!primaryTopic) continue;
        if (!seen.has(primaryTopic)) {
          uniqueByTopic.push(q);
          seen.add(primaryTopic);
          if (uniqueByTopic.length >= want) break;
        }
      }
      // If still short, append remaining questions from new topics
      if (uniqueByTopic.length < want) {
        for (const q of acc) {
          if (uniqueByTopic.length >= want) break;
          const primaryTopic = (Array.isArray(q.topics) && q.topics[0]) ? q.topics[0].toString().toLowerCase().trim() : '';
          if (!primaryTopic) continue;
          if (!seen.has(primaryTopic)) {
            uniqueByTopic.push(q);
            seen.add(primaryTopic);
          }
        }
      }
      // Replace acc with de-duplicated list
      if (uniqueByTopic.length > 0) {
        acc.length = 0;
        acc.push(...uniqueByTopic);
      }
    }


    return acc;
  } catch (error) {



    // Return placeholder questions instead of throwing error
    const placeholderQuestions = [];
    for (let i = 0; i < section.questionCount; i++) {
      placeholderQuestions.push({
        id: generateUniqueId('section', section.name, i + 1),
        question: `Question ${i + 1} not available - please regenerate`,
        options: section.name.toLowerCase().includes('mcq') ? ['Option A', 'Option B', 'Option C', 'Option D'] : undefined,
        answer: 'Answer will be generated when question is created.',
        marks: section.marksPerQuestion,
        section: section.name,
        type: section.name.toLowerCase().includes('mcq') ? 'mcq' : 'short',
        topics: preferredTopics,
        isPlaceholder: true
      });
    }


    return placeholderQuestions;
  }
};

/**
 * QUESTION REGENERATION & DIFFICULTY ADJUSTMENT
 * 
 * usage: Called when a user clicks "Regenerate" or changes difficulty on a specific question.
 * 
 * LOGIC:
 * 1. Context Preservation: Retains the original question's section, marks, and topic (unless overridden).
 * 2. Difficulty Targeting: Adjusts the prompt to explicitly request higher/lower complexity based on the new difficulty slider.
 * 3. Prompt Injection: Injects a specific directive ("Generate a harder version...") into the system prompt.
 */
const updateQuestionDifficulty = async (config, questionId, difficulty, additionalDetails, additionalPrompt) => {
  const startTime = Date.now();




  try {
    const step1Start = Date.now();




    const step2Start = Date.now();

    const client = await makeClient();


    // Find the original question to get its context
    const step3Start = Date.now();
    const originalQuestion = config.questions?.find((q) => q.id === questionId);

    if (!originalQuestion) {
      throw new Error(`Question not found: ${questionId}. Available questions: ${config.questions?.map(q => q.id).join(', ') || 'none'}`);
    }




    const { section, marks, type, topics } = originalQuestion;
    const className = config.className;
    const subject = config.subject;
    const board = config.board || 'CBSE'; // Default to CBSE if not provided

    // Whole syllabus detection from config
    const configTopicsArr = Array.isArray(config.topics)
      ? config.topics
      : (typeof config.topics === 'string' ? [config.topics] : []);
    const flagSource = [...(topics || []), ...configTopicsArr];
    const isWholeSyllabus = flagSource.some(t => (t || '').toString().toLowerCase().includes('syllabus'));

    // Build a topic constraint for this regeneration to enforce diversity within the section
    let candidateTopics = topics && topics.length ? topics : configTopicsArr;

    // Skip expensive topic generation if user provided specific topic in additionalDetails
    const hasUserSpecifiedTopic = additionalDetails && additionalDetails.trim().length > 0;

    const step4Start = Date.now();
    if (isWholeSyllabus && !hasUserSpecifiedTopic) {
      try {

        // Get a broader pool and remove topics already used by other finalized questions in the same section
        // Reduced from 40 to 20 since we're caching now
        let pool = await generateWholeSyllabusTopics(className, subject, 20);
        const used = new Set(
          (config.questions || [])
            .filter(q => q.section === section && q.id !== questionId && !q.isPlaceholder)
            .map(q => (Array.isArray(q.topics) && q.topics[0]) ? q.topics[0].toString().toLowerCase().trim() : '')
            .filter(Boolean)
        );
        pool = pool.filter(t => !used.has(t.toLowerCase().trim()));
        if (pool.length) {
          candidateTopics = [pool[0]]; // pick one unused topic for this regeneration

        } else {

        }
      } catch (err) {

      }

    } else if (hasUserSpecifiedTopic) {


    } else {

    }

    // Generate instruction based on requested vs original difficulty and type
    const step5Start = Date.now();
    let instruction = '';
    if (originalQuestion.isPlaceholder) {
      instruction = 'Generate a new question';
    } else if (originalQuestion.type === 'competency') {
      const originalDiff = Number(originalQuestion.difficulty ?? 5);
      if (difficulty < originalDiff) {
        instruction = 'Generate a new competency-based question with LOWER difficulty than the original';
      } else if (difficulty > originalDiff) {
        instruction = 'Generate a new competency-based question with HIGHER difficulty than the original';
      } else {
        instruction = 'Generate a different competency-based question at the SAME difficulty level as the original';
      }
    } else {
      // Non-competency questions
      if (difficulty <= 3) {
        instruction = 'Generate an easier version of this question with basic concepts';
      } else if (difficulty <= 5) {
        instruction = 'Generate a moderate difficulty question on the same topic';
      } else if (difficulty <= 7) {
        instruction = 'Generate a challenging question requiring deeper understanding';
      } else {
        instruction = 'Generate a very difficult question requiring advanced analysis and critical thinking';
      }
    }

    // Build priority-ordered prompt sections
    const userDetailsSection = additionalDetails ?
      `\n=== USER'S ADDITIONAL REQUIREMENTS (HIGHEST PRIORITY) ===
${additionalDetails}

IMPORTANT: These user requirements have the highest priority and must be followed exactly.
If they specify a subject area, difficulty adjustment, or specific format, implement it precisely.
` : '';

    const userPromptSection = additionalPrompt ?
      `\n=== USER'S CUSTOM INSTRUCTIONS (HIGHEST PRIORITY) ===
${additionalPrompt}

IMPORTANT: These custom instructions have the highest priority and override all other requirements.
` : '';

    const difficultySection = `\n=== DIFFICULTY LEVEL (HIGHEST PRIORITY) ===
Target Difficulty: ${difficulty}/10
${difficulty <= 3 ? 'Level: EASY - Use basic concepts, simple recall, and straightforward answers.' :
        difficulty <= 5 ? 'Level: MODERATE - Require understanding and application with some analysis.' :
          difficulty <= 7 ? 'Level: CHALLENGING - Demand complex analysis, critical thinking, and advanced concepts.' :
            'Level: EXPERT - Require advanced analysis, evaluation, synthesis, and expert-level knowledge.'}

The generated question MUST match this difficulty level exactly.
`;

    // CRITICAL FIX: Determine correct type based on section name
    // Placeholder questions may have wrong type (e.g., "short" in MCQ section)
    // Use resolveTypeForSection to get the CORRECT type for this section
    const correctType = resolveTypeForSection(section, type);

    // Metadata about the question being regenerated
    const metadataSection = `\n=== QUESTION METADATA ===
Question ID: ${questionId}
Section: ${section}
Type: ${correctType}
Marks: ${marks}
Topics: ${JSON.stringify(topics)}
Class: ${className}
Subject: ${subject}
Original Question: "${originalQuestion.question}"
Original Difficulty: ${originalQuestion.difficulty || 'Not specified'}
Is Placeholder: ${originalQuestion.isPlaceholder ? 'Yes' : 'No'}
`;








    // Check if user specified topic/subject override in additional details
    const hasUserTopicOverride = additionalDetails && (
      additionalDetails.toLowerCase().includes('from') ||
      additionalDetails.toLowerCase().includes('topic') ||
      additionalDetails.toLowerCase().includes('chapter') ||
      additionalDetails.toLowerCase().includes('trigonometry') ||
      additionalDetails.toLowerCase().includes('geometry') ||
      additionalDetails.toLowerCase().includes('algebra') ||
      additionalDetails.toLowerCase().includes('calculus') ||
      additionalDetails.toLowerCase().includes('application')
    );

    let prompt;
    if (originalQuestion.type === 'competency') {
      // Scale answer length based on marks to avoid token truncation
      const answerLengthGuidance = (marks && Number(marks) <= 1)
        ? '2-3 sentences each (concise but complete)'
        : '4-5 sentences each (detailed and complete)';

      // Simplified competency question prompt
      prompt = `You are an expert question generator for ${className} ${subject} education.
${userDetailsSection}${userPromptSection}${difficultySection}${metadataSection}

=== TASK ===
${instruction} for ${section} section worth ${marks} mark${marks > 1 ? 's' : ''}.

=== CURRICULUM & TOPICS ===
- Follow NCERT/CBSE curriculum for Class ${className} ${subject}
- Adhere to CBSE Sample Question Paper 2025-26 format standards
- Use language appropriate for ${className} students
${hasUserTopicOverride ?
          `- User has specified topic/subject requirements in additional details above - FOLLOW THOSE EXACTLY
- The user's topic specification OVERRIDES the original question topics
- Set the "topics" field based on what you generate, matching the user's requirements` :
          (isWholeSyllabus ?
            `- DISTRIBUTE questions across ALL major syllabus topics: ${JSON.stringify(topics)}
- Each question must focus on ONE specific topic from this list
- Topic field must contain EXACTLY ONE topic from the provided list` :
            topics.length ?
              `- STRICTLY use ONLY these topics: ${JSON.stringify(topics)}
- DO NOT use any other topics
- Include these exact topics in the "topics" field
- Topic field must match the provided topics exactly, not "General"` :
              `- Use appropriate topics from NCERT/CBSE curriculum for class ${className}`)}

=== COMPETENCY FORMAT REQUIREMENTS ===
Each competency question must have:
1. A realistic scenario/paragraph (100-150 words) as the main question
2. Exactly 5 sub-questions (HOTS questions ONLY)
3. 5 corresponding detailed answers (${answerLengthGuidance})
4. ALL sub-questions from ONLY top 3 Bloom's Taxonomy levels: Analyze, Evaluate, Create

ðŸŽ¯ Bloom's Taxonomy Focus (TOP 3 LEVELS - HOTS ONLY):
- ANALYZE: Break down information, examine relationships, identify patterns, compare/contrast, investigate connections
- EVALUATE: Make judgments, critique, assess validity, justify decisions, defend positions, prioritize solutions
- CREATE: Generate new ideas, design solutions, synthesize information, propose alternatives, formulate hypotheses

ðŸš¨ CRITICAL: ALL 5 sub-questions MUST be Higher Order Thinking Skills (HOTS) from these top 3 levels. Focus on analytical thinking, critical evaluation, and creative synthesis. NO Remember, Understand, or Apply level questions.

Answer Requirements:
- Each answer: ${answerLengthGuidance}
- Provide detailed explanations with reasoning
- Include step-by-step processes where applicable
- Connect concepts to real-world applications
- Show critical analysis and evaluation
- CRITICAL: Provide ALL 5 answers completely - no truncation

=== OUTPUT FORMAT ===
Return ONLY valid JSON (NO markdown, NO code blocks, NO backticks):
{"question": "Realistic scenario paragraph", "options": ["Sub-question 1", "Sub-question 2", "Sub-question 3", "Sub-question 4", "Sub-question 5"], "answer": ["Complete answer 1", "Complete answer 2", "Complete answer 3", "Complete answer 4", "Complete answer 5"], "marks": ${marks}, "section": "${section}", "type": "competency", "topics": ${JSON.stringify(topics)}}

Answer Array Format:
"answer": ["Answer to Q1 only", "Answer to Q2 only", "Answer to Q3 only", "Answer to Q4 only", "Answer to Q5 only"]

=== CRITICAL RULES ===
- Return ONLY the JSON object, nothing else
- Do NOT wrap in code blocks or add explanatory text
- Ensure valid and complete JSON
- Each answer is a separate string in the answer array
- Do NOT combine multiple answers into one string
- Answer N should only answer Question N
- Each answer must be minimum 4-5 sentences for detailed explanations
- NEVER use placeholder answers like "Answer not available" or "Please regenerate"
- Scenario must be realistic and relatable to ${className} students
- Each sub-question should be 1-2 sentences long
- Complete ALL 5 answers fully - do not truncate responses
- ALWAYS provide complete, valid answers - never use placeholders`;
    } else {
      // Simplified non-competency question prompt
      prompt = `You are an expert question generator for ${className} ${subject} education.
${userDetailsSection}${userPromptSection}${difficultySection}${metadataSection}

=== TASK ===
${instruction} for ${section} section worth ${marks} mark${marks > 1 ? 's' : ''}.

=== CURRICULUM & TOPICS ===
- Follow ${board} curriculum for Class ${className} ${subject}
- Adhere to ${board} Sample Question Paper format standards
- Use language appropriate for ${className} students
${hasUserTopicOverride ?
          `- User has specified topic/subject requirements in additional details above - FOLLOW THOSE EXACTLY
- The user's topic specification OVERRIDES the original question topics
- Set the "topics" field based on what you generate, matching the user's requirements` :
          (isWholeSyllabus ?
            `- DISTRIBUTE questions across ALL major syllabus topics: ${JSON.stringify(candidateTopics)}
- Each question must focus on ONE specific topic from this list
- AVOID repeating the same topic multiple times
- Topic field must contain EXACTLY ONE topic from the provided list` :
            (candidateTopics.length ?
              `- STRICTLY use ONLY these topics: ${JSON.stringify(candidateTopics)}
- DO NOT use any other topics
- DISTRIBUTE questions across different topics to ensure variety
- Include these exact topics in the "topics" field, not "General"` :
              `- Use appropriate topics from ${board} curriculum for class ${className}
- Ensure variety across different chapters/units`))}
${!hasUserTopicOverride ? '- Ensure each question comes from a DIFFERENT topic/chapter/unit\n- Avoid repetition of the same topic' : ''}

=== OUTPUT FORMAT ===
Return ONLY valid JSON (NO markdown, NO code blocks, NO backticks):
${correctType === 'mcq' ?
          `{"question": "Question text WITHOUT options", "options": ["Option A text only", "Option B text only", "Option C text only", "Option D text only"], "answer": "Correct answer (SINGLE STRING)", "marks": ${marks}, "section": "${section}", "type": "${correctType}", "topics": ["topic1", "topic2"]}

CRITICAL FOR MCQ:
- Question text should NOT include the options (A, B, C, D)
- Options MUST be in a separate "options" array
- Each option should be JUST the option text without the letter prefix
- Example: "options": ["dy/dx = 3e^3x", "dy/dx = 3y", "dy/dx = y", "dy/dx = x"]` :
          `{"question": "Question text", "answer": "Detailed answer (SINGLE STRING)", "marks": ${marks}, "section": "${section}", "type": "${correctType}", "topics": ["topic1", "topic2"]}`
        }

=== CRITICAL RULES ===
- Return ONLY valid JSON
- Do NOT use markdown formatting like **Question:** or **Answer:**
- Do NOT use LaTeX formatting like \\( or \\)
- Return ONLY the JSON object as shown above`;
    }

    // System message for AI enforcement
    const systemMessage = `You MUST follow these requirements strictly:
1. DIFFICULTY: Generate question at exactly ${difficulty}/10 difficulty level (HIGHEST PRIORITY)
${userDetailsSection ? `2. USER REQUIREMENTS: Follow user's additional details exactly: "${additionalDetails}" (HIGHEST PRIORITY - this overrides topic constraints below)` : ''}
${userPromptSection ? `3. USER INSTRUCTIONS: Follow user's custom instructions exactly: "${additionalPrompt}" (HIGHEST PRIORITY)` : ''}
${!hasUserTopicOverride && candidateTopics && candidateTopics.length > 0 ? `4. TOPIC: Use ONLY this topic: ${JSON.stringify(candidateTopics[0] || candidateTopics)}. Set topics field to exactly this topic.` : ''}
5. FORMAT: Return ONLY valid JSON with no markdown or extra text.`;

    const messages = [
      { role: 'system', content: systemMessage },
      { role: 'user', content: prompt }
    ];
    // NOTE: makeClient already has built-in retry with API key rotation (tries all working keys)
    // We don't need additional retry logic here - it's redundant and slows things down
    const aiCallStart = Date.now();
    const response = await client.chat.completions.create({
      model: 'tngtech/deepseek-r1t2-chimera:free',
      messages: messages,
      max_tokens: originalQuestion.type === 'competency' ? 2000 : (originalQuestion.type === 'mcq' ? 1500 : 1200),
      temperature: 0.7
    });


    const content = response.choices[0]?.message?.content;
    const finishReason = response.choices[0]?.finish_reason;


    if (content) {

    }




    if (finishReason === 'length') {

    } else if (finishReason !== 'stop') {

    }

    if (!content) {











      // Throw a user-friendly error that frontend can display
      const error = new Error('API_KEYS_EXHAUSTED');
      error.userMessage = 'All API keys are currently rate-limited. Please try again after 24 hours or contact support.';
      error.technicalDetails = `No content received from AI after ${Date.now() - aiCallStart}ms. All API keys returned empty responses. The free tier model may be overloaded.`;
      throw error;
    }

    // Debug competency questions specifically
    if (originalQuestion.type === 'competency') {





    }

    const parseStart = Date.now();
    try {
      let parsed;





      // For assertion reason questions, use direct parsing with minimal cleaning
      if (originalQuestion.type === 'assertion-reason') {
        try {
          // Try parsing the raw content directly first
          parsed = JSON.parse(content);


          // Validate answer format for assertion reason questions
          const validAnswers = [
            'Both A and R are true, and R is the correct explanation of A',
            'Both A and R are true, and R is not the correct explanation of A',
            'A is true but R is false',
            'A is false but R is true'
          ];
          if (!parsed.answer || !validAnswers.includes(parsed.answer)) {

            // Use a fallback answer if the format is invalid
            parsed.answer = 'Both A and R are true, and R is the correct explanation of A';
          }

          // Clean up formatting issues
          if (parsed.question) {
            parsed.question = cleanFormatting(parsed.question);
          }
          if (parsed.answer) {
            parsed.answer = cleanFormatting(parsed.answer);
          }

          // Format the question properly for display (ensure proper line breaks and bold formatting)
          if (parsed.question && parsed.question.includes('Assertion (A):') && parsed.question.includes('Reason (R):')) {
            parsed.question = parsed.question
              .replace(/Assertion \(A\):\s*/g, '<strong>Assertion (A):</strong>\n')  // Bold Assertion and add line break
              .replace(/Reason \(R\):\s*/g, '\n\n<strong>Reason (R):</strong>\n');  // Add line gap, bold Reason
          }
        } catch (directParseError) {


          // Minimal cleaning - only remove markdown markers
          let minimalClean = content.trim();
          if (minimalClean.startsWith('```json')) {
            minimalClean = minimalClean.substring(7);
          } else if (minimalClean.startsWith('```')) {
            minimalClean = minimalClean.substring(3);
          }
          if (minimalClean.endsWith('```')) {
            minimalClean = minimalClean.substring(0, minimalClean.length - 3);
          }
          minimalClean = minimalClean.trim();

          try {
            parsed = JSON.parse(minimalClean);


            // Validate answer format for assertion reason questions
            const validAnswers = [
              'Both A and R are true, and R is the correct explanation of A',
              'Both A and R are true, and R is not the correct explanation of A',
              'A is true but R is false',
              'A is false but R is true'
            ];
            if (!parsed.answer || !validAnswers.includes(parsed.answer)) {

              // Use a fallback answer if the format is invalid
              parsed.answer = 'Both A and R are true, and R is the correct explanation of A';
            }

            // Clean up formatting issues
            if (parsed.question) {
              parsed.question = cleanFormatting(parsed.question);
            }
            if (parsed.answer) {
              parsed.answer = cleanFormatting(parsed.answer);
            }

            // Format the question properly for display (ensure proper line breaks and bold formatting)
            if (parsed.question && parsed.question.includes('Assertion (A):') && parsed.question.includes('Reason (R):')) {
              parsed.question = parsed.question
                .replace(/Assertion \(A\):\s*/g, '<strong>Assertion (A):</strong>\n')  // Bold Assertion and add line break
                .replace(/Reason \(R\):\s*/g, '\n\n<strong>Reason (R):</strong>\n');  // Add line gap, bold Reason
            }
          } catch (minimalParseError) {


            // Create a placeholder assertion reason question instead of trying to repair
            parsed = {
              question: "Assertion (A): [Assertion not available - please regenerate] Reason (R): [Reason not available - please regenerate]",
              answer: "Both A and R are true, and R is the correct explanation of A",
              marks: marks,
              section: section,
              type: 'assertion-reason',
              topics: topics
            };
          }
        }
      }
      // For competency questions, use enhanced parsing with repair logic
      else if (originalQuestion.type === 'competency') {
        try {
          // Try parsing the raw content directly first
          parsed = JSON.parse(content);

        } catch (directParseError) {


          // Enhanced cleaning and repair for competency questions
          let repaired = content.trim();

          // Remove markdown markers
          if (repaired.startsWith('```json')) {
            repaired = repaired.substring(7);
          } else if (repaired.startsWith('```')) {
            repaired = repaired.substring(3);
          }
          if (repaired.endsWith('```')) {
            repaired = repaired.substring(0, repaired.length - 3);
          }
          repaired = repaired.trim();

          // Try the advanced repair function
          try {

            repaired = repairJson(repaired);

            parsed = JSON.parse(repaired);

          } catch (repairError) {



            // Manual extraction for competency questions
            try {



              // Extract question (scenario)
              const questionMatch = repaired.match(/"question":\s*"([^"]*(?:\\.[^"]*)*)"/);
              const question = questionMatch ? questionMatch[1].replace(/\\"/g, '"').replace(/\\n/g, '\n') : "Scenario not available - please regenerate";


              // Extract options array
              const optionsMatch = repaired.match(/"options":\s*\[(.*?)\]/s);
              let options = ["Question 1", "Question 2", "Question 3", "Question 4", "Question 5"];
              if (optionsMatch) {

                try {
                  const optionsStr = '[' + optionsMatch[1] + ']';
                  const optionsArray = JSON.parse(optionsStr);
                  if (Array.isArray(optionsArray) && optionsArray.length >= 5) {
                    options = optionsArray.slice(0, 5);

                  }
                } catch (e) {

                }
              } else {

              }

              // Extract answer array
              const answerMatch = repaired.match(/"answer":\s*\[(.*?)\]/s);
              let answers = ["Answer not available - please regenerate", "Answer not available - please regenerate", "Answer not available - please regenerate", "Answer not available - please regenerate", "Answer not available - please regenerate"];
              if (answerMatch) {

                try {
                  const answerStr = '[' + answerMatch[1] + ']';
                  const answerArray = JSON.parse(answerStr);
                  if (Array.isArray(answerArray) && answerArray.length >= 5) {
                    answers = answerArray.slice(0, 5);

                  }
                } catch (e) {

                }
              } else {

              }

              parsed = {
                question: question,
                options: options,
                answer: answers,
                marks: marks,
                section: section,
                type: 'competency',
                topics: topics
              };

            } catch (manualError) {


              // Create a placeholder competency question as last resort
              parsed = {
                question: "Scenario not available - please regenerate",
                options: ["Question 1", "Question 2", "Question 3", "Question 4", "Question 5"],
                answer: ["Answer not available - please regenerate", "Answer not available - please regenerate", "Answer not available - please regenerate", "Answer not available - please regenerate", "Answer not available - please regenerate"],
                marks: marks,
                section: section,
                type: 'competency',
                topics: topics
              };

            }
          }
        }
      } else {

        // For regular questions, use the normal cleaning process
        const cleanedContent = cleanJsonResponse(content);

        try {
          parsed = JSON.parse(cleanedContent);


          // CRITICAL FIX: Extract embedded MCQ options if they're in the question text
          if (originalQuestion.type === 'mcq' && (!parsed.options || !Array.isArray(parsed.options) || parsed.options.length !== 4)) {




            // Try to extract options embedded in the question text (format: A) ... B) ... C) ... D) ...)
            const optionPattern = /([A-D])\)\s*([^A-D]+?)(?=\s*[A-D]\)|$)/g;
            const extractedOptions = [];
            let match;

            while ((match = optionPattern.exec(parsed.question)) !== null) {
              const optionText = match[2].trim();
              if (optionText) {
                extractedOptions.push(optionText);
              }
            }

            if (extractedOptions.length === 4) {

              parsed.options = extractedOptions;

              // Remove options from question text
              parsed.question = parsed.question.replace(/\s*[A-D]\).*$/s, '').trim();


              // Extract answer letter if present (e.g., "D) y = kx" -> "D")
              if (parsed.answer) {
                const answerMatch = parsed.answer.match(/^([A-D])\)/);
                if (answerMatch) {
                  const answerLetter = answerMatch[1];
                  const answerIndex = answerLetter.charCodeAt(0) - 'A'.charCodeAt(0);
                  parsed.answer = extractedOptions[answerIndex] || parsed.answer;

                }
              }
            } else {

            }
          }
        } catch (parseError) {




          // Create a placeholder question instead of throwing error
          parsed = {
            question: "Question not available - please regenerate",
            options: ["Option A", "Option B", "Option C", "Option D"],
            answer: "Answer not available - please regenerate",
            marks: marks,
            section: section,
            type: originalQuestion.type || 'multiple-choice',
            topics: topics
          };


        }
      }

      if (originalQuestion.type === 'competency') {
        // Handle competency question regeneration as regular question
        const { question, options, answer, marks: questionMarks, section: questionSection, type: questionType, topics: questionTopics } = parsed;

        if (!question || !options || !Array.isArray(options) || options.length !== 5 || !answer || !Array.isArray(answer) || answer.length !== 5) {
          throw new Error('Invalid competency question format received');
        }

        // Return a single competency question with scenario as question text and sub-questions as options
        const competencyQuestion = {
          id: questionId,
          question: question.replace(/\^(\d+)/g, '<sup>$1</sup>'),
          options: options.map(opt => fmtOut(opt)),
          answer: Array.isArray(answer) ? answer.map(ans => fmtOut(ans)) : ["Answer not available - please regenerate", "Answer not available - please regenerate", "Answer not available - please regenerate", "Answer not available - please regenerate", "Answer not available - please regenerate"], // Safety check for array - competency questions only
          marks: marks, // Always preserve original marks
          section: questionSection || section,
          type: 'competency',
          topics: questionTopics || topics
        };

        // BULLETPROOF validation for regeneration competency questions
        // console.log('Regeneration: Post-processing competency question, current answer type:', typeof competencyQuestion.answer);

        // Ensure answer is always an array with exactly 5 elements
        if (!Array.isArray(competencyQuestion.answer)) {
          // console.log('Regeneration: Answer is not array, creating placeholders');
          competencyQuestion.answer = [
            "Answer not available - please regenerate",
            "Answer not available - please regenerate",
            "Answer not available - please regenerate",
            "Answer not available - please regenerate",
            "Answer not available - please regenerate"
          ];
        } else if (competencyQuestion.answer.length === 1 && typeof competencyQuestion.answer[0] === 'string' && competencyQuestion.answer[0].length > 200) {


          // Try splitting strategies
          let splitAnswers = [];
          const answerText = competencyQuestion.answer[0];

          const numberedSplit = answerText.split(/(?=\d+\.\s*)/).filter(s => s.trim());
          if (numberedSplit.length >= 4) {
            splitAnswers = numberedSplit.map(ans => ans.replace(/^\d+\.\s*/, '').trim()).filter(ans => ans.length > 10);
          }

          if (splitAnswers.length >= 4) {
            while (splitAnswers.length < 5) {
              splitAnswers.push("Answer not available - please regenerate");
            }
            competencyQuestion.answer = splitAnswers.slice(0, 5);

          } else {

            competencyQuestion.answer = [
              "Answer not available - please regenerate",
              "Answer not available - please regenerate",
              "Answer not available - please regenerate",
              "Answer not available - please regenerate",
              "Answer not available - please regenerate"
            ];
          }
        } else if (competencyQuestion.answer.length < 5) {

          while (competencyQuestion.answer.length < 5) {
            competencyQuestion.answer.push("Answer not available - please regenerate");
          }
        }


        return competencyQuestion;
      } else {
        // Handle regular question regeneration
        const { question, options, answer, marks: questionMarks, section: questionSection, type: questionType, topics: questionTopics } = parsed;

        if (!question || !answer) {
          throw new Error('Invalid question format received');
        }

        // CRITICAL FIX: Use section-based type resolution for regenerated questions
        // Placeholder questions may have wrong type (e.g., "short" in MCQ section)
        // Use resolveTypeForSection to get the CORRECT type based on section name
        const enforcedSectionType = resolveTypeForSection(questionSection || section, questionType || type);
        // For non-competency questions, ensure answer is always a single value, not an array
        let finalAnswer = answer;
        if (Array.isArray(answer)) {



          // Find the first non-empty answer that's not a placeholder
          const validAnswer = answer.find(ans => {
            if (!ans || typeof ans !== 'string') return false;
            const trimmed = ans.trim();

            // MCQ validation: accept single character answers
            if (enforcedSectionType === 'mcq') {
              return trimmed &&
                trimmed !== 'Answer not available - please regenerate' &&
                trimmed !== 'Answer not available' &&
                trimmed !== '' &&
                trimmed !== 'undefined' &&
                trimmed !== 'null';
            } else {
              // Short/Long answer validation: require longer answers
              return trimmed &&
                trimmed !== 'Answer not available - please regenerate' &&
                trimmed !== 'Answer not available' &&
                trimmed !== '' &&
                trimmed !== 'undefined' &&
                trimmed !== 'null' &&
                trimmed.length >= 20;
            }
          });

          if (validAnswer) {
            finalAnswer = validAnswer.trim();

          } else {
            // If no valid answer found, try to extract from options if this is MCQ
            if (enforcedSectionType === 'mcq' && options && Array.isArray(options)) {

              // Look for common answer patterns in the options
              const optionAnswers = ['A', 'B', 'C', 'D', 'a', 'b', 'c', 'd'];
              const foundAnswer = answer.find(ans => {
                if (!ans || typeof ans !== 'string') return false;
                const trimmed = ans.trim();
                return optionAnswers.includes(trimmed);
              });
              if (foundAnswer) {
                finalAnswer = foundAnswer.trim();

              } else {
                finalAnswer = 'Answer not available - please regenerate';

              }
            } else {
              finalAnswer = 'Answer not available - please regenerate';

            }
          }
        }

        // MCQ-specific validation for regeneration
        if (enforcedSectionType === 'mcq') {
          if (!options || !Array.isArray(options) || options.length !== 4) {


          } else {
            // Validate that all options are non-empty strings
            const validOptions = options.every(opt =>
              opt && typeof opt === 'string' && opt.trim().length > 0
            );

            if (!validOptions) {


            } else {

            }
          }
        }

        const formattedAnswer = fmtOut(finalAnswer);








        if (Array.isArray(answer)) {


        }






        const formattedOptions = (enforcedSectionType === 'mcq' && options) ? options.map(opt => fmtOut(opt)) : undefined;

        // Validate that regenerated question matches section requirements
        if (enforcedSectionType === 'mcq' && (!options || !Array.isArray(options) || options.length !== 4)) {

          throw new Error('MCQ question must have exactly 4 options');
        }

        // Clean up formatting issues
        const cleanedQuestion = cleanFormatting(question);
        const cleanedAnswer = cleanFormatting(formattedAnswer);



        return {
          id: questionId,
          question: cleanedQuestion,
          options: formattedOptions,
          answer: cleanedAnswer,
          marks: marks, // Always preserve original marks
          section: questionSection || section,
          type: enforcedSectionType, // Enforce section-based type instead of AI type
          topics: questionTopics || topics,
          isPlaceholder: false
        };
      }
    } catch (e) {



      // Try a more aggressive cleaning approach
      try {
        let aggressiveClean = content.trim();

        // Remove all markdown formatting
        aggressiveClean = aggressiveClean.replace(/```json\s*/g, '').replace(/```\s*/g, '');

        // Try to extract JSON from the content
        const jsonMatch = aggressiveClean.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const jsonStr = jsonMatch[0];
          const parsed = JSON.parse(jsonStr);
          const { question, options, answer, marks: questionMarks, section: questionSection, type: questionType, topics: questionTopics } = parsed;

          if (question && answer) {
            // For non-competency questions, ensure answer is always a single value, not an array
            let finalAnswer = answer;
            if (Array.isArray(answer)) {



              // Find the first non-empty answer that's not a placeholder
              const validAnswer = answer.find(ans => {
                if (!ans || typeof ans !== 'string') return false;
                const trimmed = ans.trim();
                return trimmed &&
                  trimmed !== 'Answer not available - please regenerate' &&
                  trimmed !== 'Answer not available' &&
                  trimmed !== '' &&
                  trimmed !== 'undefined' &&
                  trimmed !== 'null';
              });

              if (validAnswer) {
                finalAnswer = validAnswer.trim();

              } else {
                // If no valid answer found, try to extract from options if this is MCQ
                if (questionType === 'mcq' && options && Array.isArray(options)) {

                  // Look for common answer patterns in the options
                  const optionAnswers = ['A', 'B', 'C', 'D', 'a', 'b', 'c', 'd'];
                  const foundAnswer = answer.find(ans => {
                    if (!ans || typeof ans !== 'string') return false;
                    const trimmed = ans.trim();
                    return optionAnswers.includes(trimmed);
                  });
                  if (foundAnswer) {
                    finalAnswer = foundAnswer.trim();

                  } else {
                    finalAnswer = 'Answer not available - please regenerate';

                  }
                } else {
                  finalAnswer = 'Answer not available - please regenerate';

                }
              }
            }

            const formattedAnswer = fmtOut(finalAnswer);







            if (Array.isArray(answer)) {


            }






            // CRITICAL FIX: During regeneration, preserve original question type
            // The original 'type' parameter is the question's actual type, not section-derived
            const enforcedFallbackType = type; // Use original type, don't force based on section
            const formattedOptions = (enforcedFallbackType === 'mcq' && options) ? options.map(opt => fmtOut(opt)) : undefined;

            // Validate that fallback question matches the ORIGINAL type requirements (not section name)
            if (enforcedFallbackType === 'mcq' && (!options || !Array.isArray(options) || options.length !== 4)) {

              throw new Error('MCQ question must have exactly 4 options');
            }



            const result = {
              id: questionId,
              question: question.replace(/\^(\d+)/g, '<sup>$1</sup>'),
              options: formattedOptions,
              answer: formattedAnswer,
              marks: marks, // Always preserve original marks
              section: questionSection || section,
              type: enforcedFallbackType, // Enforce section-based type instead of AI type
              topics: questionTopics || topics,
              isPlaceholder: false,
              difficulty: difficulty
            };





            return result;
          }
        }
      } catch (fallbackError) {

      }

      throw new Error(`Failed to parse AI response: ${e.message}. Raw content: ${content.substring(0, 200)}...`);
    }
  } catch (error) {




    // Return a placeholder question instead of throwing error
    const originalQuestion = config.questions?.find((q) => q.id === questionId);

    // Log context if we have the original question
    if (originalQuestion) {
    }

    if (originalQuestion) {
      return {
        ...originalQuestion,
        question: "Question not available - please regenerate",
        answer: "Answer not available - please regenerate",
        isPlaceholder: true,
        difficulty: difficulty
      };
    } else {
      // If we can't find the original question, create a basic placeholder
      return {
        id: questionId,
        question: "Question not available - please regenerate",
        options: ["Option A", "Option B", "Option C", "Option D"],
        answer: "Answer not available - please regenerate",
        marks: 1,
        section: "General",
        type: "multiple-choice",
        topics: ["General Topics"],
        isPlaceholder: true,
        difficulty: difficulty
      };
    }
  }
};

// Generate all questions with robust API key handling
// existingQuestions (optional): array of current questions so we can skip already-final ones
const generateQuestions = async (config, existingQuestions = []) => {
  const out = [];
  let totalRequestedQuestions = 0;
  let totalGeneratedQuestions = 0;
  let allApiKeysFailed = true;

  // Extract topics from config
  const preferredTopics = Array.isArray(config.topics) ? config.topics :
    typeof config.topics === 'string' ? config.topics.split(',').map(t => t.trim()) : [];

  // Calculate total requested questions
  for (const section of config.sections) {
    totalRequestedQuestions += section.questionCount + (section.optionalQuestions || 0);
  }



  // Assign API keys to sections for parallel processing
  const sectionsWithKeys = await assignKeysToSections(config.sections);

  // Process sections in parallel
  const sectionPromises = sectionsWithKeys.map(async (sectionWithKey) => {
    try {
      const totalQuestionsForSection = sectionWithKey.questionCount + (sectionWithKey.optionalQuestions || 0);

      // Identify already-final questions from client to avoid re-generation
      const finalsForSection = Array.isArray(existingQuestions)
        ? existingQuestions.filter(q => q && q.section === sectionWithKey.name && !q.isPlaceholder && !q.isGenerating && typeof q.question === 'string' && q.question && !/^Generating/i.test(q.question) && !/Please regenerate/i.test(q.question))
        : [];
      const remainingToGenerate = Math.max(0, totalQuestionsForSection - finalsForSection.length);
      let questions = [];

      if (remainingToGenerate > 0) {
        // Create a section that will generate the remaining questions including optional ones
        // We need to generate exactly the remaining questions, but we need to respect the actual vs optional split
        // If we need to generate 6 questions and the section has 5 actual + 1 optional, we should generate 5 actual + 1 optional
        // But if we only need to generate 3 questions, we should generate 3 actual + 0 optional
        const actualToGenerate = Math.min(remainingToGenerate, sectionWithKey.questionCount);
        const optionalToGenerate = Math.max(0, remainingToGenerate - sectionWithKey.questionCount);

        const tempSection = {
          ...sectionWithKey,
          questionCount: actualToGenerate,
          optionalQuestions: optionalToGenerate
        };
        questions = await generateSectionWithDedicatedKey(tempSection, config, preferredTopics, sectionWithKey.assignedKey);
      }

      // Count successfully generated questions (non-placeholders) + finals preserved
      const generatedCount = questions.filter(q => !q.isPlaceholder).length;
      const finalsCount = finalsForSection.length;


      // Merge: finals first (preserve), then newly generated
      const sectionResults = [...finalsForSection, ...questions];

      // Add placeholder questions for any missing ones
      const missingCount = totalQuestionsForSection - sectionResults.length;
      for (let i = 0; i < missingCount; i++) {
        sectionResults.push({
          id: generateUniqueId('placeholder', sectionWithKey.name, i + 1),
          question: `Question ${i + 1} could not be generated. Click "Generate Question" to create it.`,
          answer: 'Answer will be generated when question is created.',
          marks: sectionWithKey.marksPerQuestion,
          section: sectionWithKey.name,
          type: sectionWithKey.name.toLowerCase().includes('mcq') ? 'mcq' : 'short',
          topics: preferredTopics,
          isPlaceholder: true
        });
      }

      return {
        sectionName: sectionWithKey.name,
        questions: sectionResults,
        generatedCount,
        finalsCount,
        success: generatedCount > 0 || finalsCount > 0
      };
    } catch (error) {


      // Return placeholder questions for this section
      const placeholderQuestions = [];
      for (let i = 0; i < totalQuestionsForSection; i++) {
        placeholderQuestions.push({
          id: generateUniqueId('error', sectionWithKey.name, i + 1),
          question: `Question ${i + 1} could not be generated due to an error. Click "Generate Question" to create it.`,
          answer: 'Answer will be generated when question is created.',
          marks: sectionWithKey.marksPerQuestion,
          section: sectionWithKey.name,
          type: sectionWithKey.name.toLowerCase().includes('mcq') ? 'mcq' : 'short',
          topics: preferredTopics,
          isPlaceholder: true
        });
      }

      return {
        sectionName: sectionWithKey.name,
        questions: placeholderQuestions,
        generatedCount: 0,
        finalsCount: 0,
        success: false
      };
    }
  });

  // Process sections with streaming updates


  // Use Promise.allSettled to handle each section independently
  const sectionResults = await Promise.allSettled(sectionPromises);

  // Combine all results
  for (let i = 0; i < sectionResults.length; i++) {
    const result = sectionResults[i];
    if (result.status === 'fulfilled') {
      const sectionResult = result.value;
      out.push(...sectionResult.questions);
      totalGeneratedQuestions += sectionResult.generatedCount + sectionResult.finalsCount;

      if (sectionResult.success) {
        allApiKeysFailed = false;
      }


    } else {

    }
  }

  // Calculate success rate
  const successRate = totalRequestedQuestions > 0 ? (totalGeneratedQuestions / totalRequestedQuestions) * 100 : 0;





  // Determine if we should show error screen or preview
  if (successRate >= 50) {

    allApiKeysFailed = false;
  } else {
    allApiKeysFailed = true;
  }

  return {
    questions: out,
    successRate: successRate,
    totalRequested: totalRequestedQuestions,
    totalGenerated: totalGeneratedQuestions,
    allApiKeysFailed: allApiKeysFailed
  };
};

// Generate questions with TRUE REAL-TIME STREAMING - Each question appears as soon as it's ready
/**
 * STREAMING QUESTION GENERATOR (MAIN ENTRY POINT)
 * 
 * This is the primary function used by the frontend. It yields progress updates via a Generator.
 * 
 * WORKFLOW:
 * 1. Batching: Groups requests into batches (e.g., 5 questions at a time) to prevent timeouts while maintaining speed.
 * 2. Parallel Processing: Processes multiple sections concurrently if possible.
 * 3. Progress Reporting: Yields a status object { percent, currentAction, questions } after each step.
 * 4. Error Handling: If a batch fails, it retries with a new API key before giving up.
 * 
 * @param {Object} config - The entire question paper configuration (sections, class, subject, etc.)
 * @yields {Object} Progress updates
 */
const generateQuestionsStreaming = async function* (config) {
  const preferredTopics = Array.isArray(config.topics) ? config.topics :
    typeof config.topics === 'string' ? config.topics.split(',').map(t => t.trim()) : [];

  let totalRequestedQuestions = 0;
  let totalGeneratedQuestions = 0;
  let allApiKeysFailed = true;

  // Calculate total requested questions
  for (const section of config.sections) {
    totalRequestedQuestions += section.questionCount + (section.optionalQuestions || 0);
  }




  // First, yield initial state with all placeholder questions
  const initialQuestions = [];
  let questionId = 1;

  for (const section of config.sections) {
    const totalQuestionsInSection = section.questionCount + (section.optionalQuestions || 0);
    for (let i = 0; i < totalQuestionsInSection; i++) {
      const isMCQ = section.name.toLowerCase().includes('mcq') || section.name.toLowerCase().includes('multiple choice');
      const isOptional = i >= section.questionCount;

      initialQuestions.push({
        id: generateUniqueId('loading', section.name, i + 1),
        question: `Generating section ${section.name}...`,
        options: isMCQ ? ['Loading...', 'Loading...', 'Loading...', 'Loading...'] : undefined,
        answer: 'Generating answer...',
        marks: section.marksPerQuestion,
        section: section.name,
        type: isMCQ ? 'mcq' : 'short',
        topics: preferredTopics,
        isGenerating: true,
        difficulty: 5,
        isOptional: isOptional
      });
      questionId++;
    }
  }

  yield {
    questions: initialQuestions,
    successRate: 0,
    totalRequested: totalRequestedQuestions,
    totalGenerated: 0,
    allApiKeysFailed: false,
    method: 'AI Generation',
    isStreaming: true
  };

  // OPTIMIZED ALGORITHM: Generate entire sections at once (1 key per section)
  const finalQuestions = [...initialQuestions];

  // Assign one API key per section for parallel processing
  const sectionsWithKeys = await assignKeysToSections(config.sections);


  // Create section promises for parallel generation with fallback keys
  const sectionPromises = sectionsWithKeys.map(async (sectionWithKey, sectionIndex) => {
    try {


      // Generate all questions for this section with fallback mechanism
      const sectionQuestions = await generateSectionWithDedicatedKey(
        sectionWithKey,
        config,
        preferredTopics,
        sectionWithKey.assignedKey
      );
      return {
        sectionIndex,
        sectionName: sectionWithKey.name,
        questions: sectionQuestions,
        success: true
      };
    } catch (error) {

      return {
        sectionIndex,
        sectionName: sectionWithKey.name,
        questions: [],
        success: false,
        error: error.message
      };
    }
  });

  // Process sections as they complete (streaming updates)
  const completedSections = new Set();
  let completedSectionCount = 0;

  // Create a race condition - process sections as they complete
  while (completedSectionCount < sectionPromises.length) {
    try {
      // Race all pending section promises to get the next completed one
      const pendingPromises = sectionPromises.filter((_, index) => !completedSections.has(index));

      if (pendingPromises.length === 0) break;

      // Wait for the next section to complete
      const raceResult = await Promise.race(
        pendingPromises.map(async (promise, relativeIndex) => {
          const absoluteIndex = sectionPromises.findIndex(p => p === promise);
          const result = await promise;
          return { result, absoluteIndex };
        })
      );

      const { result, absoluteIndex } = raceResult;

      if (result && !completedSections.has(absoluteIndex)) {
        const { sectionIndex, sectionName, questions, success } = result;

        completedSections.add(absoluteIndex);
        completedSectionCount++;

        if (success && questions.length > 0) {


          // Find all placeholders for this section
          const sectionPlaceholders = finalQuestions
            .map((q, index) => ({ question: q, index }))
            .filter(({ question }) =>
              question.section === sectionName &&
              question.question.includes(`Generating section ${sectionName}`) &&
              question.isGenerating === true
            );



          // Replace placeholders with generated questions
          for (let i = 0; i < Math.min(questions.length, sectionPlaceholders.length); i++) {
            const placeholder = sectionPlaceholders[i];
            const generatedQuestion = {
              ...questions[i],
              id: generateUniqueId('generated', sectionName, i + 1),
              isGenerating: false,
              isPlaceholder: false,
              isOptional: i >= (config.sections.find(s => s.name === sectionName)?.questionCount || 0)
            };


            finalQuestions[placeholder.index] = generatedQuestion;
            totalGeneratedQuestions++;
            allApiKeysFailed = false;
          }
        }

        // Yield immediate update for this section
        yield {
          questions: [...finalQuestions],
          successRate: (totalGeneratedQuestions / totalRequestedQuestions) * 100,
          totalRequested: totalRequestedQuestions,
          totalGenerated: totalGeneratedQuestions,
          allApiKeysFailed: allApiKeysFailed,
          method: 'AI Generation (Optimized)',
          isStreaming: true
        };
      }
    } catch (error) {

      completedSectionCount++; // Prevent infinite loop
    }
  }

  // Final yield with completed state


  yield {
    questions: finalQuestions,
    successRate: (totalGeneratedQuestions / totalRequestedQuestions) * 100,
    totalRequested: totalRequestedQuestions,
    totalGenerated: totalGeneratedQuestions,
    allApiKeysFailed: allApiKeysFailed,
    method: allApiKeysFailed ? 'Fallback Template' : 'AI Generation (Optimized)',
    isStreaming: false
  };
};


// Function to clean up formatting issues in questions and answers
const cleanFormatting = (text) => {
  if (!text) return text;

  // Handle arrays (for competency questions and MCQ options)
  if (Array.isArray(text)) {
    return text.map(item => {
      const cleaned = cleanFormatting(item);
      // Strip letter prefixes from options (A., B., C., D., A), B), etc.)
      if (typeof cleaned === 'string') {
        return cleaned.replace(/^[A-D]\s*[\)\.]\s*/i, '').trim();
      }
      return cleaned;
    });
  }

  // Ensure text is a string
  if (typeof text !== 'string') {
    return text;
  }

  // CRITICAL: Remove HTML artifacts that AI might accidentally include
  // This prevents class="inline-code" from showing as literal text
  // NUCLEAR OPTION: Remove EVERYTHING related to these HTML artifacts
  text = text
    // MOST AGGRESSIVE: Remove any occurrence of the exact string patterns from the screenshot
    .replace(/class="inline-code"\s*>/g, '')  // Remove: class="inline-code" >
    .replace(/class='inline-code'\s*>/g, '')  // Remove: class='inline-code' >
    .replace(/class="inline-code"/g, '')      // Remove: class="inline-code"
    .replace(/class='inline-code'/g, '')      // Remove: class='inline-code'
    .replace(/\s+class="inline-code"\s+/g, ' ')  // Remove with surrounding spaces
    .replace(/\s+class='inline-code'\s+/g, ' ')  // Remove with surrounding spaces
    // Remove code tags completely
    .replace(/<code[^>]*>/gi, '')             // Remove: <code...>
    .replace(/<\/code>/gi, '')                // Remove: </code>
    // Remove other HTML tags
    .replace(/<div[^>]*>/gi, '')              // Remove: <div...>
    .replace(/<\/div>/gi, '')                 // Remove: </div>
    .replace(/<pre[^>]*>/gi, '')              // Remove: <pre...>
    .replace(/<\/pre>/gi, '')                 // Remove: </pre>
    .replace(/<strong[^>]*>/gi, '')           // Remove: <strong...>
    .replace(/<\/strong>/gi, '')              // Remove: </strong>
    .replace(/<span[^>]*>/gi, '')             // Remove: <span...>
    .replace(/<\/span>/gi, '')                // Remove: </span>
    // Remove any remaining HTML-like patterns
    .replace(/<[^>]+>/g, '')                  // Remove: any <...>
    // Clean up multiple spaces that might result from removals
    .replace(/\s{2,}/g, ' ');                 // Consolidate multiple spaces

  const superscriptMap = {
    '0': 'â°', '1': 'Â¹', '2': 'Â²', '3': 'Â³', '4': 'â´', '5': 'âµ',
    '6': 'â¶', '7': 'â·', '8': 'â¸', '9': 'â¹',
    // Add available superscript letters
    'a': 'áµƒ', 'b': 'áµ‡', 'c': 'á¶œ', 'd': 'áµˆ', 'e': 'áµ‰', 'f': 'á¶ ', 'g': 'áµ', 'h': 'Ê°',
    'i': 'â±', 'j': 'Ê²', 'k': 'áµ', 'l': 'Ë¡', 'm': 'áµ', 'n': 'â¿', 'o': 'áµ’', 'p': 'áµ–',
    'r': 'Ê³', 's': 'Ë¢', 't': 'áµ—', 'u': 'áµ˜', 'v': 'áµ›', 'w': 'Ê·', 'x': 'Ë£', 'y': 'Ê¸', 'z': 'á¶»',
    // Math symbols
    '+': 'âº', '-': 'â»', '=': 'â¼', '(': 'â½', ')': 'â¾'
  };

  const convertToSuperscript = (str) => {
    return str.split('').map(char => superscriptMap[char] || char).join('');
  };

  return text
    // Handle ALL superscript patterns - process in order from most specific to least
    // 1. Handle ^{complex} expressions like ^{2k}, ^{1/3}, ^{n+1}
    .replace(/\^\{([^}]+)\}/g, (match, content) => {
      return convertToSuperscript(content);
    })
    // 2. Handle ^(complex) expressions like ^(2k), ^(1/3)
    .replace(/\^\(([^)]+)\)/g, (match, content) => {
      return convertToSuperscript(content);
    })
    // 3. Handle simple multi-char like ^2x, ^kt, ^2k
    .replace(/\^([a-zA-Z0-9]+)/g, (match, content) => {
      return convertToSuperscript(content);
    })
    // Remove HTML sup tags and convert to proper superscript
    .replace(/<sup>([^<]+)<\/sup>/g, (match, content) => {
      return convertToSuperscript(content);
    })
    // Remove other HTML tags
    .replace(/<[^>]*>/g, '')
    // Clean up extra spaces
    .replace(/\s+/g, ' ')
    .trim();
};

// Lightweight function to generate a single question directly via AI API
const generateSingleQuestionDirect = async (section, config, preferredTopics, assignedTopic = null) => {
  const { name: sectionName, marksPerQuestion: marks, customPrompt } = section;
  const { subject, className, additionalDetails, board = 'CBSE' } = config;

  if (customPrompt) {

  }

  // Determine question type
  let questionType = 'short';
  if (sectionName.toLowerCase().includes('mcq') || sectionName.toLowerCase().includes('multiple choice')) {
    questionType = 'mcq';
  } else if (sectionName.toLowerCase().includes('long')) {
    questionType = 'long';
  } else if (sectionName.toLowerCase().includes('competency')) {
    questionType = 'competency';

  } else if (sectionName.toLowerCase().includes('assertion reason')) {
    questionType = 'assertion-reason';
  } else if (sectionName.toLowerCase().includes('comprehension')) {
    questionType = 'comprehension';
  }



  // Create client
  const client = await makeClient();

  // Build custom prompt section if provided
  const customPromptSection = customPrompt ? `

=== SECTION-SPECIFIC CUSTOM INSTRUCTIONS (HIGHEST PRIORITY) ===
${customPrompt}

ðŸš¨ CRITICAL: These custom instructions for this specific section have the HIGHEST PRIORITY and MUST be followed exactly.
They override all other general requirements. If they specify particular topics, question styles, difficulty levels, 
or formatting requirements, implement them precisely.
` : '';

  // Build prompt based on question type
  let prompt = '';
  const topics = assignedTopic ? [assignedTopic] : preferredTopics;

  if (questionType === 'assertion-reason') {
    prompt = `ðŸš¨ CRITICAL SYLLABUS REQUIREMENT: Each question should be generated based on the latest ${board} syllabus for the current session only. Do not include deleted topics by ${board} as per latest curriculum.

Generate 1 assertion-reason question for class ${className} ${subject} exam.
${customPromptSection}
SUBJECT: ${subject}
CLASS: ${className}
QUESTION TYPE: Assertion-Reason Questions
TOTAL QUESTIONS: 1
MARKS PER QUESTION: ${marks}

TOPICS: ${topics.join(', ')}

REQUIREMENTS:
- Follow ${config.board || 'CBSE'} Sample Question Paper format for assertion-reason questions
- Each question must have an Assertion (A) and a Reason (R)
- Both assertion and reason should be clear, concise statements
- The reason should either correctly explain the assertion or be incorrect
- Questions should test understanding of concepts and their relationships
- Use appropriate difficulty for class ${className}
- Include relevant topics in "topics" array
- Ensure questions are from specified topics

CRITICAL FORMAT REQUIREMENTS:
- Write the ENTIRE question in ONE SINGLE LINE (no line breaks between assertion and reason)
- Format: "Assertion (A): [statement] Reason (R): [statement]" (ALL IN ONE LINE)
- Do NOT put Assertion and Reason on separate lines
- Do NOT add any numbering or bullet points

FORMAT: Return as clean NDJSON (NO markdown formatting, NO code blocks, NO backticks, one JSON object per line):
{"question": "Assertion (A): [statement] Reason (R): [statement]", "answer": "Both A and R are true, and R is the correct explanation of A", "marks": ${marks}, "section": "${sectionName}", "type": "assertion-reason", "topics": ["topic1"]}

ANSWER FORMAT: Use complete answer text instead of just letters:
- "Both A and R are true, and R is the correct explanation of A" (for A)
- "Both A and R are true, and R is not the correct explanation of A" (for B)  
- "A is true but R is false" (for C)
- "A is false but R is true" (for D)

CRITICAL REQUIREMENTS:
- Each question MUST be in ONE SINGLE LINE (assertion and reason together)
- Each question MUST start with "Assertion (A):" followed by the assertion statement
- Each question MUST include " Reason (R):" (with a space before it) followed by the reason statement  
- Do NOT generate regular questions - ONLY assertion-reason format questions
- The question field must contain BOTH assertion and reason in the specified format IN ONE LINE

ðŸš¨ CRITICAL JSON FORMATTING:
- Return ONLY valid JSON, no markdown
- Do NOT use LaTeX delimiters: \\(, \\), \\[, \\], $, $$
- For mathematical expressions, write them in plain text using Unicode or basic notation
- Examples: "dy/dx", "xÂ²", "âˆšx", "âˆ«", "e^x", NOT "\\( \\frac{dy}{dx} \\)"
- If you must use fractions, write as "dy/dx" or describe in words
- Do NOT escape parentheses: use plain ( and ) characters
- ðŸš¨ ABSOLUTELY NO HTML TAGS: Do NOT include ANY HTML tags in question text (no <code>, <div>, <span>, class= attributes, etc.)
- For Python code in questions: Use \\n for line breaks to preserve code structure
- Example: "Python code: try:\\n  x = 1\\nexcept:\\n  pass" NOT "Python code: try: x = 1 except: pass"
- CRITICAL: Use \\n (newline) between Python statements to preserve indentation and readability`;
  } else if (questionType === 'mcq') {
    prompt = `ðŸš¨ CRITICAL SYLLABUS REQUIREMENT: Each question should be generated based on the latest ${board} syllabus for the current session only. Do not include deleted topics by ${board} as per latest curriculum.

Generate 1 multiple choice question for class ${className} ${subject} exam.
${customPromptSection}
SUBJECT: ${subject}
CLASS: ${className}
QUESTION TYPE: Multiple Choice Questions
TOTAL QUESTIONS: 1
MARKS PER QUESTION: ${marks}

TOPICS: ${topics.join(', ')}

REQUIREMENTS:
- Follow CBSE Sample Question Paper 2025-26 format for MCQ questions
- Each question must have EXACTLY 4 options (A, B, C, D)
- Mark the correct answer as a SINGLE STRING (not array)
- Answer format: "A", "B", "C", "D", or the exact text of the correct option
- Questions should be unique and educational
- Use appropriate difficulty for class ${className}
- Include relevant topics in "topics" array
- Ensure questions are from specified topics
- Each question must be distinct and not similar to others

FORMAT: Return as clean NDJSON (NO markdown formatting, NO code blocks, NO backticks, one JSON object per line):
{"question": "Question text", "options": ["Option A", "Option B", "Option C", "Option D"], "answer": "A", "marks": ${marks}, "section": "${sectionName}", "type": "mcq", "topics": ["topic1"]}

ðŸš¨ CRITICAL JSON FORMATTING:
- Return ONLY valid JSON, no markdown
- Do NOT use LaTeX delimiters: \\(, \\), \\[, \\], $, $$
- For mathematical expressions, write them in plain text using Unicode or basic notation
- Examples: "dy/dx", "xÂ²", "âˆšx", "âˆ«", "e^x", NOT "\\( \\frac{dy}{dx} \\)"
- If you must use fractions, write as "dy/dx" or describe in words
- Do NOT escape parentheses: use plain ( and ) characters
${subject.toLowerCase().includes('computer') || subject.toLowerCase().includes('informatics') ?
        `- ðŸ“ FOR CODE SNIPPETS (Computer Science): Use proper HTML formatting for better readability:
  * Wrap code blocks in: <div class="python-code-block"><pre><code>your code here</code></pre></div>
  * Use proper line breaks (\\n) to preserve indentation and structure
  * Example: <div class="python-code-block"><pre><code>def factorial(n):\\n    if n == 0:\\n        return 1\\n    return n * factorial(n-1)</code></pre></div>
  * For inline code: wrap in <code class="inline-code">function_name()</code>
  * IMPORTANT: Preserve proper Python indentation with spaces and \\n characters` :
        `- ðŸš¨ ABSOLUTELY NO HTML TAGS: Do NOT include ANY HTML tags in question text (no <code>, <div>, <span>, class= attributes, etc.)
- Write Python code inline as plain text: "print('Hello')" NOT "<code class='inline-code'>print('Hello')</code>"
- Write code blocks as plain text: "def func(): return x" NOT "<div class='code-block'>def func(): return x</div>"`}`;

  } else if (questionType === 'competency') {

    prompt = `ðŸš¨ CRITICAL SYLLABUS REQUIREMENT: Each question should be generated based on the latest ${board} syllabus for the current session only. Do not include deleted topics by ${board} as per latest curriculum.You are an expert question generator for ${className} ${subject} education.
${customPromptSection}
ðŸš¨ CRITICAL FORMAT REQUIREMENT ðŸš¨
You MUST generate competency questions with this EXACT structure:
- "question" field: ONLY the scenario/paragraph (100-150 words)
- "options" field: Array of 5 sub-questions
- "answer" field: Array of 5 detailed answers
DO NOT put sub-questions in the "question" field!

âš ï¸ COMMON MISTAKES TO AVOID:
- DO NOT put "1. How can..." in the question field
- DO NOT put "Question 1: How can..." in the question field
- The question field should ONLY contain the scenario story
- The sub-questions go in the options array
- Each sub-question should be a separate string in the options array

EXAMPLE OF CORRECT FORMAT:
{"question": "Rohan is designing a rectangular garden for his school project. The length of the garden is 2 meters more than its width, and the area is 15 square meters. He needs to determine the dimensions of the garden to plan the layout and purchase materials.", "options": ["How can Rohan set up a quadratic equation to represent the area of the garden?", "Why is it important to check the discriminant before solving the quadratic equation?", "How does Rohan solve the quadratic equation to find the possible values for the width?", "Why must Rohan discard one of the solutions from the quadratic equation in this context?", "How can Rohan verify that his final dimensions correctly satisfy the area condition?"], "answer": ["Rohan can set up the quadratic equation by letting x represent the width. Since the length is 2 meters more, it's x+2. Area = width Ã— length, so x(x+2)=15, which becomes xÂ²+2x-15=0.", "Checking the discriminant ensures real solutions exist. A negative discriminant means no real solutions, positive means two solutions, and zero means one solution.", "Using the quadratic formula x=(-bÂ±âˆš(bÂ²-4ac))/2a with a=1, b=2, c=-15 gives x=(-2Â±âˆš64)/2=(-2Â±8)/2, so x=3 or x=-5.", "The negative solution x=-5 must be discarded because width cannot be negative in real-world contexts. Only x=3 makes physical sense.", "Rohan can verify by substituting: width=3m, length=5m, area=3Ã—5=15mÂ², which matches the given condition."], "marks": ${marks}, "section": "${sectionName}", "type": "competency", "topics": ["${topics[0] || 'General'}"]}

CURRICULUM: Generate HOTS competency-based questions strictly following NCERT/CBSE curriculum for class ${className}.
FORMAT COMPLIANCE: Follow CBSE Sample Question Paper 2025-26 format standards for competency-based questions.
LANGUAGE: Use language appropriate for ${className} students.
TOPICS: ${topics.join(', ')}

Generate 1 competency-based question worth ${marks} marks.

COMPETENCY FORMAT: Each competency question must have:
1. A realistic scenario/paragraph (100-150 words) as the main question
2. Exactly 5 sub-questions as options (HOTS questions ONLY)
3. 5 corresponding detailed, lengthy answers (minimum 4-5 sentences each)
4. ALL sub-questions must be from ONLY the top 3 levels of Bloom's Taxonomy: Analyze, Evaluate, Create

ðŸŽ¯ BLOOM'S TAXONOMY REQUIREMENTS (TOP 3 LEVELS - HOTS ONLY):
- ANALYZE (Break Apart): Break down information into components, examine relationships, identify patterns, compare and contrast, distinguish between facts and opinions, investigate connections
- EVALUATE (Judge/Critique): Make judgments based on criteria, critique arguments, assess validity and effectiveness, justify decisions, defend positions, prioritize solutions, appraise quality
- CREATE (Design/Build): Generate new ideas, design innovative solutions, synthesize information from multiple sources, propose alternatives, construct models, formulate hypotheses, develop plans

ðŸš¨ CRITICAL REQUIREMENT: ALL 5 sub-questions MUST require Higher Order Thinking Skills (HOTS) from these top 3 levels ONLY. Focus on analytical thinking, critical evaluation, and creative synthesis. DO NOT include Remember, Understand, or Apply level questions.

ANSWER REQUIREMENTS:
- Each answer must be 4-5 sentences minimum
- Provide detailed explanations with reasoning
- Include step-by-step processes where applicable
- Connect concepts to real-world applications
- Show critical analysis and evaluation

CRITICAL: You MUST provide ALL 5 answers completely. Do not truncate or leave answers incomplete.

FORMAT: Return as clean NDJSON (NO markdown formatting, NO code blocks, NO backticks, one JSON object per line):
{"question": "Realistic scenario paragraph describing a real-life situation", "options": ["Sub-question 1", "Sub-question 2", "Sub-question 3", "Sub-question 4", "Sub-question 5"], "answer": ["Complete detailed answer 1", "Complete detailed answer 2", "Complete detailed answer 3", "Complete detailed answer 4", "Complete detailed answer 5"], "marks": ${marks}, "section": "${sectionName}", "type": "competency", "topics": ["${topics[0] || 'General'}"]}

ðŸš¨ FINAL REMINDER FOR COMPETENCY QUESTIONS ðŸš¨
- The "question" field must contain ONLY the scenario story (like the Rohan garden example)
- The "options" field must contain the 5 sub-questions as an array
- The "answer" field must contain the 5 detailed answers as an array
- DO NOT mix the scenario with the sub-questions in the "question" field
- Follow the exact format shown in the example above

ðŸš¨ CRITICAL JSON FORMATTING:
- Return ONLY valid JSON, no markdown
- Do NOT use LaTeX delimiters: \\(, \\), \\[, \\], $, $$
- For mathematical expressions, write them in plain text using Unicode or basic notation
- Examples: "dy/dx", "xÂ²", "âˆšx", "âˆ«", "e^x", NOT "\\( \\frac{dy}{dx} \\)"
- If you must use fractions, write as "dy/dx" or describe in words
- Do NOT escape parentheses: use plain ( and ) characters
${subject.toLowerCase().includes('computer') || subject.toLowerCase().includes('informatics') ?
        `- ï¿½ FOR CODE SNIPPETS (Computer Science): Use proper HTML formatting for better readability:
  * Wrap code blocks in: <div class="python-code-block"><pre><code>your code here</code></pre></div>
  * Use proper line breaks (\\n) to preserve indentation and structure
  * Example: <div class="python-code-block"><pre><code>def factorial(n):\\n    if n == 0:\\n        return 1\\n    return n * factorial(n-1)</code></pre></div>
  * For inline code: wrap in <code class="inline-code">function_name()</code>
  * IMPORTANT: Preserve proper Python indentation with spaces and \\n characters` :
        `- ðŸš¨ ABSOLUTELY NO HTML TAGS: Do NOT include ANY HTML tags in question text (no <code>, <div>, <span>, class= attributes, etc.)`}`;
  } else if (questionType === 'comprehension') {
    // Get comprehension-specific configuration
    const subQuestionCount = section.subQuestionCount || 5;
    const subQuestionType = section.subQuestionType || 'short';

    prompt = `ðŸš¨ CRITICAL SYLLABUS REQUIREMENT: Each question should be generated based on the latest ${board} syllabus for the current session only . Do not include deleted topics by ${board} as per latest curriculum.You are an expert question generator for ${className} ${subject} education.
${customPromptSection}

ðŸš¨ðŸš¨ðŸš¨ CRITICAL FORMAT REQUIREMENT ðŸš¨ðŸš¨ðŸš¨
COMPREHENSION QUESTIONS MUST HAVE EXACTLY 4 FIELDS:
1. "question": Brief title (e.g., "Comprehension: Topic Name")
2. "passage": The unseen passage text (150-250 words) - THIS IS MANDATORY
3. "${subQuestionType === 'mcq' ? 'options' : 'subQuestions'}": Array of ${subQuestionCount} ${subQuestionType === 'mcq' ? 'MCQ objects' : 'sub-question strings'}
4. "answer": Array of ${subQuestionCount} ${subQuestionType === 'mcq' ? 'correct option letters' : 'answer strings'}

âš ï¸ DO NOT put the passage text in the "question" field - it must be in the "passage" field!
âš ï¸ The "question" field should ONLY contain a brief title, NOT the passage text!

PASSAGE REQUIREMENTS:
- Must be an UNSEEN passage (not from textbook)
- 150-250 words in length
- Relevant to the subject and class level
- Clear, well-structured, and engaging
- Should provide context for the sub-questions
- Based on topics: ${topics.join(', ')}

${subQuestionType === 'mcq' ? `MCQ SUB-QUESTIONS FORMAT:
- Each MCQ must be in this format: {"q": "Question text?", "opts": ["Option A text", "Option B text", "Option C text", "Option D text"]}
- The "options" field should contain an array of exactly ${subQuestionCount} MCQ objects
- Each MCQ should have exactly 4 options
- Questions should test comprehension, analysis, and inference from the passage

ANSWER FORMAT FOR MCQ:
- Provide correct option letters as an array: ["A", "C", "B", "D", "A"]
- Must have exactly ${subQuestionCount} answers matching the ${subQuestionCount} sub-questions` :
        `SHORT ANSWER SUB-QUESTIONS FORMAT:
- Each sub-question should be clear and specific
- Questions should test understanding, analysis, and application
- Should require answers of 2-4 sentences
- Must be answerable based on the passage
- The "subQuestions" field should contain an array of ${subQuestionCount} question strings

ANSWER REQUIREMENTS FOR SHORT:
- Each answer must be 2-4 sentences
- Provide detailed explanations with reasoning
- Connect concepts from the passage
- Each answer should be a separate string in the answer array`}

EXAMPLE:
${subQuestionType === 'mcq' ?
        `{"question": "Comprehension: ${topics[0] || 'Topic'}", "passage": "This is a 150-250 word unseen passage about ${topics[0] || 'the topic'}. It provides context and information that will be used to answer the sub-questions below...", "options": [{"q": "What is the main idea of the passage?", "opts": ["Option A", "Option B", "Option C", "Option D"]}, {"q": "According to the passage, what is...", "opts": ["Option A", "Option B", "Option C", "Option D"]}], "answer": ["B", "C"], "marks": ${marks}, "section": "${sectionName}", "type": "comprehension", "subQuestionType": "mcq", "topics": ["${topics[0] || 'topic1'}"]}` :
        `{"question": "Comprehension: ${topics[0] || 'Topic'}", "passage": "This is a 150-250 word unseen passage about ${topics[0] || 'the topic'}. It provides context and information that will be used to answer the sub-questions below...", "subQuestions": ["What is the main idea of the passage?", "According to the passage, what is...", "Explain the significance of...", "How does the passage describe...", "What conclusion can be drawn from..."], "answer": ["The main idea is... (detailed 2-4 sentence answer)", "According to the passage... (detailed 2-4 sentence answer)", "The significance is... (detailed 2-4 sentence answer)", "The passage describes... (detailed 2-4 sentence answer)", "The conclusion is... (detailed 2-4 sentence answer)"], "marks": ${marks}, "section": "${sectionName}", "type": "comprehension", "subQuestionType": "short", "topics": ["${topics[0] || 'topic1'}"]}`}

REMEMBER:
- "question" field = Short title ONLY (not the passage!)
- "passage" field = The 150-250 word unseen passage
- "${subQuestionType === 'mcq' ? 'options' : 'subQuestions'}" field = Array of ${subQuestionCount} ${subQuestionType === 'mcq' ? 'MCQ objects' : 'question strings'}
- "answer" field = Array of ${subQuestionCount} ${subQuestionType === 'mcq' ? 'correct letters (A/B/C/D)' : 'detailed answer strings'}

FORMAT: Return as clean NDJSON (NO markdown formatting, NO code blocks, NO backticks):
${subQuestionType === 'mcq' ?
        `{"question": "Comprehension: Title", "passage": "Unseen passage text...", "options": [{"q": "Question 1?", "opts": ["A", "B", "C", "D"]}, {"q": "Question 2?", "opts": ["A", "B", "C", "D"]}], "answer": ["B", "C"], "marks": ${marks}, "section": "${sectionName}", "type": "comprehension", "subQuestionType": "mcq", "topics": ["topic1"]}` :
        `{"question": "Comprehension: Title", "passage": "Unseen passage text...", "subQuestions": ["Question 1?", "Question 2?"], "answer": ["Answer 1", "Answer 2"], "marks": ${marks}, "section": "${sectionName}", "type": "comprehension", "subQuestionType": "short", "topics": ["topic1"]}`}

ðŸš¨ CRITICAL JSON FORMATTING:
- Return ONLY valid JSON, no markdown
- Do NOT use LaTeX delimiters
- Do NOT escape parentheses: use plain ( and ) characters
- IMPORTANT: Complete ALL ${subQuestionCount} answers fully - do not truncate responses`;
  } else {
    // Short/Long answer questions
    const answerType = questionType === 'long' ? 'long' : 'short';
    prompt = `ðŸš¨ CRITICAL SYLLABUS REQUIREMENT: Each question should be generated based on the latest ${board} syllabus for the current session only. Do not include deleted topics by ${board} as per latest curriculum.

Generate 1 ${answerType} answer question for class ${className} ${subject} exam.
${customPromptSection}
SUBJECT: ${subject}
CLASS: ${className}
QUESTION TYPE: ${answerType.charAt(0).toUpperCase() + answerType.slice(1)} Answer Questions
TOTAL QUESTIONS: 1
MARKS PER QUESTION: ${marks}

TOPICS: ${topics.join(', ')}

REQUIREMENTS:
- Follow CBSE Sample Question Paper 2025-26 format standards
- Questions should be clear and educational
- Use appropriate difficulty for class ${className}
- Include relevant topics in "topics" array
- Ensure questions are from specified topics
- Each question must be distinct and not similar to others
- Provide detailed answers (minimum 20 characters for short, 50+ for long)

FORMAT: Return as clean NDJSON (NO markdown formatting, NO code blocks, NO backticks, one JSON object per line):
{"question": "Question text", "answer": "Detailed answer explanation", "marks": ${marks}, "section": "${sectionName}", "type": "${questionType}", "topics": ["topic1"]}

ðŸš¨ CRITICAL JSON FORMATTING:
- Return ONLY valid JSON, no markdown
- Do NOT use LaTeX delimiters: \\(, \\), \\[, \\], $, $$
- For mathematical expressions, write them in plain text using Unicode or basic notation
- Examples: "dy/dx", "xÂ²", "âˆšx", "âˆ«", "e^x", NOT "\\( \\frac{dy}{dx} \\)"
- If you must use fractions, write as "dy/dx" or describe in words
${subject.toLowerCase().includes('computer') || subject.toLowerCase().includes('informatics') ?
        `- ðŸ“ FOR CODE SNIPPETS (Computer Science): Use proper HTML formatting for better readability:
  * Wrap code blocks in: <div class="python-code-block"><pre><code>your code here</code></pre></div>
  * Use proper line breaks (\\n) to preserve indentation and structure
  * Example: <div class="python-code-block"><pre><code>def factorial(n):\\n    if n == 0:\\n        return 1\\n    return n * factorial(n-1)</code></pre></div>
  * For inline code: wrap in <code class="inline-code">function_name()</code>
  * IMPORTANT: Preserve proper Python indentation with spaces and \\n characters` :
        `- ðŸš¨ ABSOLUTELY NO HTML TAGS: Do NOT include ANY HTML tags in question text (no <code>, <div>, <span>, class= attributes, etc.)
- Write Python code inline as plain text: "print('Hello')" NOT "<code class='inline-code'>print('Hello')</code>"
- Write code blocks as plain text: "def func(): return x" NOT "<div class='code-block'>def func(): return x</div>"`}
- Do NOT escape parentheses: use plain ( and ) characters`;
  }

  try {
    // Make direct API call
    const response = await client.chat.completions.create({
      model: 'tngtech/deepseek-r1t2-chimera:free',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 1000
    });

    const content = response.choices[0].message.content;

    // Parse the response
    const parsed = JSON.parse(content);

    // Clean up formatting issues
    if (parsed.question) {
      parsed.question = cleanFormatting(parsed.question);
    }
    if (parsed.answer) {
      parsed.answer = cleanFormatting(parsed.answer);
    }
    if (parsed.options) {
      parsed.options = cleanFormatting(parsed.options);
    }

    // Apply formatting for assertion reason questions
    if (questionType === 'assertion-reason') {
      // Validate answer format for assertion reason questions
      const validAnswers = [
        'Both A and R are true, and R is the correct explanation of A',
        'Both A and R are true, and R is not the correct explanation of A',
        'A is true but R is false',
        'A is false but R is true'
      ];
      if (!parsed.answer || !validAnswers.includes(parsed.answer)) {

        parsed.answer = 'Both A and R are true, and R is the correct explanation of A';
      }

      // Format the question properly for display
      if (parsed.question && parsed.question.includes('Assertion (A):') && parsed.question.includes('Reason (R):')) {
        parsed.question = parsed.question
          .replace(/Assertion \(A\):\s*/g, '<strong>Assertion (A):</strong>\n')
          .replace(/Reason \(R\):\s*/g, '\n\n<strong>Reason (R):</strong>\n');
      }
    }

    // Ensure comprehension questions have required fields
    if (questionType === 'comprehension') {
      console.log('ðŸ“‹ Single question comprehension check:', {
        hasPassage: !!parsed.passage,
        hasOptions: !!parsed.options,
        hasSubQuestions: !!parsed.subQuestions,
        subQuestionType: parsed.subQuestionType
      });

      // Add subQuestionType if not present
      if (!parsed.subQuestionType) {
        parsed.subQuestionType = section.subQuestionType || 'short';
      }
    }

    return [parsed];
  } catch (error) {

    throw error;
  }
};

// Helper function to generate a single question with streaming support and topic diversity
const generateSingleQuestionStreaming = async (section, config, preferredTopics, questionNumber, questionIndex, finalQuestions, assignedTopic = null) => {
  // Determine question type based on section name
  let questionType = 'short';
  if (section.name.toLowerCase().includes('mcq') || section.name.toLowerCase().includes('multiple choice')) {
    questionType = 'mcq';
  } else if (section.name.toLowerCase().includes('long')) {
    questionType = 'long';
  } else if (section.name.toLowerCase().includes('competency')) {
    questionType = 'competency';

  } else if (section.name.toLowerCase().includes('assertion reason')) {
    questionType = 'assertion-reason';
  } else if (section.name.toLowerCase().includes('comprehension')) {
    questionType = 'comprehension';
  }

  try {


    // Use lightweight direct AI call instead of full generateSection
    const questions = await generateSingleQuestionDirect(section, config, preferredTopics, assignedTopic);


    if (questions && questions.length > 0) {
      const isOptional = questionNumber > section.questionCount; // Questions after questionCount are optional


      const generatedQuestion = {
        ...questions[0],
        id: generateUniqueId('generated', section.name, questionNumber),
        isGenerating: false,
        // Ensure the topic is set correctly for diversity tracking
        topics: assignedTopic ? [assignedTopic] : (questions[0].topics || preferredTopics),
        isOptional: isOptional
      };



      // Validate topic diversity if an assigned topic was provided
      if (assignedTopic && generatedQuestion.topics && generatedQuestion.topics.length > 0) {
        const questionTopic = generatedQuestion.topics[0];
        if (questionTopic.toLowerCase() !== assignedTopic.toLowerCase()) {

        } else {

        }
      }



      return {
        question: generatedQuestion,
        questionIndex: questionIndex
      };
    }

    throw new Error('No question generated');
  } catch (error) {


    // Return placeholder question
    const placeholderQuestion = {
      id: generateUniqueId('placeholder', section.name, questionNumber),
      question: `Question ${questionNumber} could not be generated. Click "Generate Question" to create it.`,
      answer: 'Answer will be generated when question is created.',
      options: questionType === 'mcq' ? ['Option A', 'Option B', 'Option C', 'Option D'] : undefined,
      marks: section.marksPerQuestion,
      section: section.name,
      type: questionType,
      topics: assignedTopic ? [assignedTopic] : preferredTopics,
      isPlaceholder: true,
      isGenerating: false,
      difficulty: 5
    };



    return {
      question: placeholderQuestion,
      questionIndex: questionIndex
    };
  }
};

// Helper function to generate a single question (legacy)
// Resolve canonical question type for a section name
const resolveTypeForSection = (sectionName, fallback) => {
  const name = (sectionName || '').toLowerCase();
  if (name.includes('mcq') || name.includes('multiple choice')) return 'mcq';
  if (name.includes('competency')) return 'competency';
  if (name.includes('assertion') && name.includes('reason')) return 'assertion-reason';
  if (name.includes('long')) return 'long';
  if (name.includes('short')) return 'short';
  // Fallback to existing type if valid
  const validTypes = ['mcq', 'short', 'long', 'competency', 'assertion-reason'];
  if (fallback && validTypes.includes(fallback)) return fallback;
  return 'short'; // Default fallback
};

const generateSingleQuestion = async (section, config, preferredTopics, questionNumber) => {
  // Use resolveTypeForSection to determine correct type based on section name
  const expectedType = resolveTypeForSection(section.name, section.type);



  try {
    // Use the existing generateSection logic but for a single question
    const tempSection = { ...section, questionCount: 1, type: expectedType };
    const questions = await generateSection(tempSection, config, preferredTopics);

    if (questions && questions.length > 0) {
      const generatedQuestion = questions[0];

      // CRITICAL: Enforce type matching with section
      const finalType = resolveTypeForSection(section.name, generatedQuestion.type);

      // Validate that the question matches expected type requirements
      if (finalType === 'mcq' && (!generatedQuestion.options || !Array.isArray(generatedQuestion.options) || generatedQuestion.options.length !== 4)) {

        throw new Error('MCQ question missing valid options');
      }



      return {
        ...generatedQuestion,
        id: generateUniqueId('generated', section.name, questionNumber),
        type: finalType, // Enforce section-based type
        section: section.name // Ensure section name is preserved
      };
    }

    throw new Error('No question generated');
  } catch (error) {


    const isMCQ = expectedType === 'mcq';
    return {
      id: generateUniqueId('placeholder', section.name, questionNumber),
      question: `Question ${questionNumber} could not be generated. Click "Generate Question" to create it.`,
      options: isMCQ ? ['Option A', 'Option B', 'Option C', 'Option D'] : undefined,
      answer: 'Answer will be generated when question is created.',
      marks: section.marksPerQuestion,
      section: section.name,
      type: expectedType, // Use expected type based on section
      topics: preferredTopics,
      isPlaceholder: true,
      difficulty: 5
    };
  }
};

module.exports = {
  generateQuestions,
  generateQuestionsStreaming,
  updateQuestionDifficulty,
  generateSingleQuestion,
  getApiKeysWithPriority,
  getWorkingApiKeys,
  clearAllRateLimits,
  resolveTypeForSection
};


