// Language translations for question paper formats
// Supports automatic translation of headers, labels, and instructions for language subjects

export interface QuestionPaperTranslations {
  // Header labels
  class: string;
  time: string;
  hours: string;
  hour: string;
  maximumMarks: string;
  
  // Section labels
  generalInstructions: string;
  questions: string;
  questionNumber: string;
  marks: string;
  answerKey: string;
  answer: string;
  section: string;
  
  // Instructions
  attemptAllQuestions: string;
  readInstructionsCarefully: string;
  writeNeatly: string;
  
  // Question types
  multipleChoice: string;
  shortAnswer: string;
  longAnswer: string;
  competencyBased: string;
  assertionReason: string;
  
  // Answer key specific
  correctAnswer: string;
  evaluatorNotes: string;
  
  // Common phrases
  optional: string;
  compulsory: string;
  attemptAny: string;
  outOf: string;
  
  // Assertion-Reason specific
  assertionReasonInstruction: string;
  selectAppropriateOption: string;
  assertionReasonOptionA: string;
  assertionReasonOptionB: string;
  assertionReasonOptionC: string;
  assertionReasonOptionD: string;
}

const englishTranslations: QuestionPaperTranslations = {
  class: 'Class',
  time: 'TIME',
  hours: 'HOURS',
  hour: 'HOUR',
  maximumMarks: 'M.M.',
  
  generalInstructions: 'General Instructions',
  questionNumber: 'Q.NO.',
  questions: 'Questions',
  marks: 'Marks',
  answerKey: 'Answer Key',
  answer: 'Answer',
  section: 'Section',
  
  attemptAllQuestions: 'Attempt all questions.',
  readInstructionsCarefully: 'Read the instructions carefully before attempting the questions.',
  writeNeatly: 'Write your answers neatly and legibly.',
  
  multipleChoice: 'Multiple Choice Questions',
  shortAnswer: 'Short Answer Questions',
  longAnswer: 'Long Answer Questions',
  competencyBased: 'Competency Based Questions',
  assertionReason: 'Assertion-Reason Questions',
  
  correctAnswer: 'Correct Answer',
  evaluatorNotes: 'Evaluator Notes',
  
  optional: 'optional',
  compulsory: 'compulsory',
  attemptAny: 'Attempt',
  outOf: 'out of',
  
  assertionReasonInstruction: 'The following questions consist of two statements – Assertion (A) and Reason (R).',
  selectAppropriateOption: 'Answer these questions by selecting the appropriate option given below:',
  assertionReasonOptionA: 'Both A and R are true, and R is the correct explanation of A.',
  assertionReasonOptionB: 'Both A and R are true, and R is not the correct explanation of A.',
  assertionReasonOptionC: 'A is true but R is false.',
  assertionReasonOptionD: 'A is false but R is true.',
};

const hindiTranslations: QuestionPaperTranslations = {
  class: 'कक्षा',
  time: 'समय',
  hours: 'घंटे',
  hour: 'घंटा',
  maximumMarks: 'पूर्णांक',
  
  generalInstructions: 'सामान्य निर्देश',
  questionNumber: 'प्र.सं.',
  questions: 'प्रश्न',
  marks: 'अंक',
  answerKey: 'उत्तर कुंजी',
  answer: 'उत्तर',
  section: 'खंड',
  
  attemptAllQuestions: 'सभी प्रश्नों को हल करें।',
  readInstructionsCarefully: 'प्रश्नों को हल करने से पहले निर्देशों को ध्यान से पढ़ें।',
  writeNeatly: 'अपने उत्तर साफ और स्पष्ट लिखें।',
  
  multipleChoice: 'बहुविकल्पीय प्रश्न',
  shortAnswer: 'लघु उत्तरीय प्रश्न',
  longAnswer: 'दीर्घ उत्तरीय प्रश्न',
  competencyBased: 'दक्षता आधारित प्रश्न',
  assertionReason: 'अभिकथन-कारण प्रश्न',
  
  correctAnswer: 'सही उत्तर',
  evaluatorNotes: 'मूल्यांकनकर्ता नोट्स',
  
  optional: 'वैकल्पिक',
  compulsory: 'अनिवार्य',
  attemptAny: 'प्रयास करें',
  outOf: 'में से',
  
  assertionReasonInstruction: 'निम्नलिखित प्रश्नों में दो कथन हैं – अभिकथन (A) और कारण (R)।',
  selectAppropriateOption: 'नीचे दिए गए उपयुक्त विकल्प का चयन करके इन प्रश्नों के उत्तर दें:',
  assertionReasonOptionA: 'A और R दोनों सत्य हैं, और R, A की सही व्याख्या है।',
  assertionReasonOptionB: 'A और R दोनों सत्य हैं, और R, A की सही व्याख्या नहीं है।',
  assertionReasonOptionC: 'A सत्य है लेकिन R असत्य है।',
  assertionReasonOptionD: 'A असत्य है लेकिन R सत्य है।',
};

const sanskritTranslations: QuestionPaperTranslations = {
  class: 'कक्षा',
  time: 'समयः',
  hours: 'घण्टाः',
  hour: 'घण्टा',
  maximumMarks: 'पूर्णाङ्कः',
  
  generalInstructions: 'सामान्यनिर्देशाः',
  questionNumber: 'प्र.सं.',
  questions: 'प्रश्नाः',
  marks: 'अङ्काः',
  answerKey: 'उत्तरकुञ्जी',
  answer: 'उत्तरम्',
  section: 'खण्डः',
  
  attemptAllQuestions: 'सर्वान् प्रश्नान् समाधत्त।',
  readInstructionsCarefully: 'प्रश्नान् समाधातुं पूर्वं निर्देशान् सावधानतया पठत।',
  writeNeatly: 'स्वोत्तराणि स्वच्छतया स्पष्टतया च लिखत।',
  
  multipleChoice: 'बहुविकल्पीयप्रश्नाः',
  shortAnswer: 'लघूत्तरीयप्रश्नाः',
  longAnswer: 'दीर्घउत्तरीयप्रश्नाः',
  competencyBased: 'दक्षताआधारितप्रश्नाः',
  assertionReason: 'अभिकथन-कारणप्रश्नाः',
  
  correctAnswer: 'समीचीनम् उत्तरम्',
  evaluatorNotes: 'मूल्याङ्कनकर्तुः टिप्पण्यः',
  
  optional: 'वैकल्पिकः',
  compulsory: 'अनिवार्यः',
  attemptAny: 'प्रयत्नं कुरुत',
  outOf: 'मध्ये',
  
  assertionReasonInstruction: 'अधोलिखिताः प्रश्नाः द्वौ कथनौ सन्ति – अभिकथनम् (A) कारणम् (R) च।',
  selectAppropriateOption: 'अधः दत्तं उचितं विकल्पं चित्वा एतेषां प्रश्नानाम् उत्तराणि ददातु:',
  assertionReasonOptionA: 'A R च उभौ सत्यौ, R च A स्य सम्यक् व्याख्या अस्ति।',
  assertionReasonOptionB: 'A R च उभौ सत्यौ, R च A स्य सम्यक् व्याख्या न अस्ति।',
  assertionReasonOptionC: 'A सत्यम् किन्तु R असत्यम्।',
  assertionReasonOptionD: 'A असत्यम् किन्तु R सत्यम्।',
};

const urduTranslations: QuestionPaperTranslations = {
  class: 'جماعت',
  time: 'وقت',
  hours: 'گھنٹے',
  hour: 'گھنٹہ',
  maximumMarks: 'کل نمبر',
  
  generalInstructions: 'عمومی ہدایات',
  questionNumber: 'س.نمبر',
  questions: 'سوالات',
  marks: 'نمبر',
  answerKey: 'جوابات کی کنجی',
  answer: 'جواب',
  section: 'حصہ',
  
  attemptAllQuestions: 'تمام سوالات کے جوابات دیں۔',
  readInstructionsCarefully: 'سوالات حل کرنے سے پہلے ہدایات کو غور سے پڑھیں۔',
  writeNeatly: 'اپنے جوابات صاف اور واضح لکھیں۔',
  
  multipleChoice: 'کثیر الاختیاری سوالات',
  shortAnswer: 'مختصر جوابی سوالات',
  longAnswer: 'تفصیلی جوابی سوالات',
  competencyBased: 'قابلیت پر مبنی سوالات',
  assertionReason: 'دعوی-وجہ سوالات',
  
  correctAnswer: 'صحیح جواب',
  evaluatorNotes: 'جانچ کرنے والے کی نوٹس',
  
  optional: 'اختیاری',
  compulsory: 'لازمی',
  attemptAny: 'کوشش کریں',
  outOf: 'میں سے',
  
  assertionReasonInstruction: 'مندرجہ ذیل سوالات میں دو بیانات ہیں – دعوی (A) اور وجہ (R)۔',
  selectAppropriateOption: 'نیچے دیے گئے مناسب اختیار کا انتخاب کرکے ان سوالات کے جوابات دیں:',
  assertionReasonOptionA: 'A اور R دونوں درست ہیں، اور R، A کی صحیح وضاحت ہے۔',
  assertionReasonOptionB: 'A اور R دونوں درست ہیں، اور R، A کی صحیح وضاحت نہیں ہے۔',
  assertionReasonOptionC: 'A درست ہے لیکن R غلط ہے۔',
  assertionReasonOptionD: 'A غلط ہے لیکن R درست ہے۔',
};

const tamilTranslations: QuestionPaperTranslations = {
  class: 'வகுப்பு',
  time: 'நேரம்',
  hours: 'மணிநேரங்கள்',
  hour: 'மணிநேரம்',
  maximumMarks: 'மொத்த மதிப்பெண்கள்',
  
  generalInstructions: 'பொது வழிமுறைகள்',
  questionNumber: 'கே.எண்.',
  questions: 'கேள்விகள்',
  marks: 'மதிப்பெண்கள்',
  answerKey: 'விடைத் திறவுகோல்',
  answer: 'விடை',
  section: 'பிரிவு',
  
  attemptAllQuestions: 'அனைத்து கேள்விகளுக்கும் விடையளிக்கவும்.',
  readInstructionsCarefully: 'கேள்விகளுக்கு பதிலளிக்கும் முன் வழிமுறைகளை கவனமாக படிக்கவும்.',
  writeNeatly: 'உங்கள் பதில்களை தெளிவாகவும் நேர்த்தியாகவும் எழுதுங்கள்.',
  
  multipleChoice: 'பல தேர்வு கேள்விகள்',
  shortAnswer: 'குறுகிய விடை கேள்விகள்',
  longAnswer: 'நீண்ட விடை கேள்விகள்',
  competencyBased: 'திறன் அடிப்படையிலான கேள்விகள்',
  assertionReason: 'கூற்று-காரண கேள்விகள்',
  
  correctAnswer: 'சரியான விடை',
  evaluatorNotes: 'மதிப்பீட்டாளர் குறிப்புகள்',
  
  optional: 'விருப்பத் தேர்வு',
  compulsory: 'கட்டாயம்',
  attemptAny: 'முயற்சி செய்',
  outOf: 'இல்',
  
  assertionReasonInstruction: 'பின்வரும் கேள்விகள் இரண்டு அறிக்கைகளைக் கொண்டுள்ளன – கூற்று (A) மற்றும் காரணம் (R).',
  selectAppropriateOption: 'கீழே கொடுக்கப்பட்டுள்ள பொருத்தமான விருப்பத்தைத் தேர்ந்தெடுத்து இந்த கேள்விகளுக்கு பதிலளிக்கவும்:',
  assertionReasonOptionA: 'A மற்றும் R இரண்டும் சரி, மேலும் R என்பது A-வின் சரியான விளக்கம்.',
  assertionReasonOptionB: 'A மற்றும் R இரண்டும் சரி, ஆனால் R என்பது A-வின் சரியான விளக்கம் அல்ல.',
  assertionReasonOptionC: 'A சரி ஆனால் R தவறு.',
  assertionReasonOptionD: 'A தவறு ஆனால் R சரி.',
};

const teluguTranslations: QuestionPaperTranslations = {
  class: 'తరగతి',
  time: 'సమయం',
  hours: 'గంటలు',
  hour: 'గంట',
  maximumMarks: 'గరిష్ఠ మార్కులు',
  
  generalInstructions: 'సాధారణ సూచనలు',
  questionNumber: 'ప్ర.సం.',
  questions: 'ప్రశ్నలు',
  marks: 'మార్కులు',
  answerKey: 'సమాధాన కీ',
  answer: 'సమాధానం',
  section: 'విభాగం',
  
  attemptAllQuestions: 'అన్ని ప్రశ్నలకు సమాధానం ఇవ్వండి.',
  readInstructionsCarefully: 'ప్రశ్నలకు సమాధానం ఇచ్చే ముందు సూచనలను జాగ్రత్తగా చదవండి.',
  writeNeatly: 'మీ సమాధానాలను చక్కగా మరియు స్పష్టంగా రాయండి.',
  
  multipleChoice: 'బహుళ ఎంపిక ప్రశ్నలు',
  shortAnswer: 'సంక్షిప్త సమాధాన ప్రశ్నలు',
  longAnswer: 'దీర్ఘ సమాధాన ప్రశ్నలు',
  competencyBased: 'నైపుణ్య ఆధారిత ప్రశ్నలు',
  assertionReason: 'కూర్పు-కారణ ప్రశ్నలు',
  
  correctAnswer: 'సరైన సమాధానం',
  evaluatorNotes: 'మూల్యాంకనకర్త గమనికలు',
  
  optional: 'ఐచ్ఛికం',
  compulsory: 'తప్పనిసరి',
  attemptAny: 'సమాధానం ఇవ్వండి',
  outOf: 'లో',
  
  assertionReasonInstruction: 'ఈ క్రింది ప్రశ్నలు రెండు ప్రకటనలను కలిగి ఉన్నాయి – కూర్పు (A) మరియు కారణం (R).',
  selectAppropriateOption: 'క్రింద ఇచ్చిన సరైన ఎంపికను ఎంచుకోవడం ద్వారా ఈ ప్రశ్నలకు సమాధానం ఇవ్వండి:',
  assertionReasonOptionA: 'A మరియు R రెండూ నిజం, మరియు R అనేది A యొక్క సరైన వివరణ.',
  assertionReasonOptionB: 'A మరియు R రెండూ నిజం, మరియు R అనేది A యొక్క సరైన వివరణ కాదు.',
  assertionReasonOptionC: 'A నిజం కానీ R తప్పు.',
  assertionReasonOptionD: 'A తప్పు కానీ R నిజం.',
};

// Language detection based on subject name
export function detectLanguageFromSubject(subject: string): string {
  const subjectLower = subject.toLowerCase();
  
  if (subjectLower.includes('hindi') || subjectLower.includes('हिन्दी') || subjectLower.includes('हिंदी')) {
    return 'hindi';
  }
  if (subjectLower.includes('sanskrit') || subjectLower.includes('संस्कृत')) {
    return 'sanskrit';
  }
  if (subjectLower.includes('urdu') || subjectLower.includes('اردو')) {
    return 'urdu';
  }
  if (subjectLower.includes('tamil') || subjectLower.includes('தமிழ்')) {
    return 'tamil';
  }
  if (subjectLower.includes('telugu') || subjectLower.includes('తెలుగు')) {
    return 'telugu';
  }
  
  return 'english';
}

// Get translations for a specific language
export function getTranslations(subject: string): QuestionPaperTranslations {
  const language = detectLanguageFromSubject(subject);
  
  switch (language) {
    case 'hindi':
      return hindiTranslations;
    case 'sanskrit':
      return sanskritTranslations;
    case 'urdu':
      return urduTranslations;
    case 'tamil':
      return tamilTranslations;
    case 'telugu':
      return teluguTranslations;
    default:
      return englishTranslations;
  }
}

// Check if subject is a language subject
export function isLanguageSubject(subject: string): boolean {
  return detectLanguageFromSubject(subject) !== 'english';
}

// Auto-translate common section names
export function translateSectionName(sectionName: string, subject: string): string {
  const language = detectLanguageFromSubject(subject);
  if (language === 'english') return sectionName;
  
  const sectionLower = sectionName.toLowerCase();
  
  // Common section name translations
  const sectionTranslations: { [key: string]: { [lang: string]: string } } = {
    'multiple choice questions': {
      hindi: 'बहुविकल्पीय प्रश्न',
      sanskrit: 'बहुविकल्पीयप्रश्नाः',
      urdu: 'کثیر الاختیاری سوالات',
      tamil: 'பல தேர்வு கேள்விகள்',
      telugu: 'బహుళ ఎంపిక ప్రశ్నలు'
    },
    'mcq': {
      hindi: 'बहुविकल्पीय प्रश्न',
      sanskrit: 'बहुविकल्पीयप्रश्नाः',
      urdu: 'کثیر الاختیاری سوالات',
      tamil: 'பல தேர்வு கேள்விகள்',
      telugu: 'బహుళ ఎంపిక ప్రశ్నలు'
    },
    'mcqs': {
      hindi: 'बहुविकल्पीय प्रश्न',
      sanskrit: 'बहुविकल्पीयप्रश्नाः',
      urdu: 'کثیر الاختیاری سوالات',
      tamil: 'பல தேர்வு கேள்விகள்',
      telugu: 'బహుళ ఎంపిక ప్రశ్నలు'
    },
    'short answer': {
      hindi: 'लघु उत्तरीय प्रश्न',
      sanskrit: 'लघूत्तरीयप्रश्नाः',
      urdu: 'مختصر جوابی سوالات',
      tamil: 'குறுகிய விடை கேள்விகள்',
      telugu: 'సంక్షిప్త సమాధాన ప్రశ్నలు'
    },
    'long answer': {
      hindi: 'दीर्घ उत्तरीय प्रश्न',
      sanskrit: 'दीर्घउत्तरीयप्रश्नाः',
      urdu: 'تفصیلی جوابی سوالات',
      tamil: 'நீண்ட விடை கேள்விகள்',
      telugu: 'దీర్ఘ సమాధాన ప్రశ్నలు'
    },
    'competency': {
      hindi: 'दक्षता आधारित प्रश्न',
      sanskrit: 'दक्षताआधारितप्रश्नाः',
      urdu: 'قابلیت پر مبنی سوالات',
      tamil: 'திறன் அடிப்படையிலான கேள்விகள்',
      telugu: 'నైపుణ్య ఆధారిత ప్రశ్నలు'
    },
    'assertion reason': {
      hindi: 'अभिकथन-कारण प्रश्न',
      sanskrit: 'अभिकथन-कारणप्रश्नाः',
      urdu: 'دعوی-وجہ سوالات',
      tamil: 'கூற்று-காரண கேள்விகள்',
      telugu: 'కూర్పు-కారణ ప్రశ్နలు'
    },
    'comprehension': {
      hindi: 'अपठित गद्यांश',
      sanskrit: 'अपठितगद्यांशः',
      urdu: 'غیر مطالعہ شدہ اقتباس',
      tamil: 'புரிதல் பத்தி',
      telugu: 'అవగాహన భాగం'
    },
    'comprehension based questions': {
      hindi: 'अपठित गद्यांश',
      sanskrit: 'अपठितगद्यांशः',
      urdu: 'غیر مطالعہ شدہ اقتباس',
      tamil: 'புரிதல் பத்தி',
      telugu: 'అవగాహన భాగం'
    }
  };
  
  // Check each pattern
  for (const [pattern, translations] of Object.entries(sectionTranslations)) {
    if (sectionLower.includes(pattern)) {
      return translations[language] || sectionName;
    }
  }
  
  return sectionName;
}

// Auto-translate common exam titles and terms
export function translateExamTitle(title: string, subject: string): string {
  const language = detectLanguageFromSubject(subject);
  if (language === 'english') return title;
  
  const titleLower = title.toLowerCase();
  
  const examTitleTranslations: { [key: string]: { [lang: string]: string } } = {
    'mid-term examination': {
      hindi: 'मध्य सत्र परीक्षा',
      sanskrit: 'मध्यसत्रपरीक्षा',
      urdu: 'وسط مدتی امتحان',
      tamil: 'நடுப்பருவ தேர்வு',
      telugu: 'మధ్య కాల పరీక్ష'
    },
    'mid term examination': {
      hindi: 'मध्य सत्र परीक्षा',
      sanskrit: 'मध्यसत्रपरीक्षा',
      urdu: 'وسط مدتی امتحان',
      tamil: 'நடுப்பருவ தேர்வு',
      telugu: 'మధ్య కాల పరీక్ష'
    },
    'final examination': {
      hindi: 'वार्षिक परीक्षा',
      sanskrit: 'वार्षिकपरीक्षा',
      urdu: 'سالانہ امتحان',
      tamil: 'இறுதித் தேர்வு',
      telugu: 'చివరి పరీక్ష'
    },
    'annual examination': {
      hindi: 'वार्षिक परीक्षा',
      sanskrit: 'वार्षिकपरीक्षा',
      urdu: 'سالانہ امتحان',
      tamil: 'வருடாந்திர தேர்வு',
      telugu: 'వార్షిక పరీక్ష'
    },
    'half yearly examination': {
      hindi: 'अर्धवार्षिक परीक्षा',
      sanskrit: 'अर्धवार्षिकपरीक्षा',
      urdu: 'نصف سالانہ امتحان',
      tamil: 'அரையாண்டு தேர்வு',
      telugu: 'అర్ధ వార్షిక పరీక్ష'
    },
    'quarterly examination': {
      hindi: 'तिमाही परीक्षा',
      sanskrit: 'त्रैमासिकपरीक्षा',
      urdu: 'سہ ماہی امتحان',
      tamil: 'காலாண்டு தேர்வு',
      telugu: 'త్రైమాసిక పరీక్ష'
    },
    'unit test': {
      hindi: 'इकाई परीक्षण',
      sanskrit: 'एककपरीक्षा',
      urdu: 'یونٹ ٹیسٹ',
      tamil: 'அலகு சோதனை',
      telugu: 'యూనిట్ పరీక్ష'
    },
    'test': {
      hindi: 'परीक्षण',
      sanskrit: 'परीक्षा',
      urdu: 'ٹیسٹ',
      tamil: 'சோதனை',
      telugu: 'పరీక్ష'
    },
    'examination': {
      hindi: 'परीक्षा',
      sanskrit: 'परीक्षा',
      urdu: 'امتحان',
      tamil: 'தேர்வு',
      telugu: 'పరీక్ష'
    }
  };
  
  // Check for complete matches first (longer phrases)
  const sortedKeys = Object.keys(examTitleTranslations).sort((a, b) => b.length - a.length);
  for (const pattern of sortedKeys) {
    if (titleLower.includes(pattern)) {
      return examTitleTranslations[pattern][language] || title;
    }
  }
  
  return title;
}

// Auto-translate subject names
export function translateSubjectName(subjectName: string, subject: string): string {
  const language = detectLanguageFromSubject(subject);
  if (language === 'english') return subjectName;
  
  const subjectLower = subjectName.toLowerCase();
  
  const subjectTranslations: { [key: string]: { [lang: string]: string } } = {
    'hindi': {
      hindi: 'हिन्दी',
      sanskrit: 'हिन्दी',
      urdu: 'ہندی',
      tamil: 'இந்தி',
      telugu: 'హిందీ'
    },
    'sanskrit': {
      hindi: 'संस्कृत',
      sanskrit: 'संस्कृतम्',
      urdu: 'سنسکرت',
      tamil: 'சமஸ்கிருதம்',
      telugu: 'సంస్కృతం'
    },
    'urdu': {
      hindi: 'उर्दू',
      sanskrit: 'उर्दू',
      urdu: 'اردو',
      tamil: 'உருது',
      telugu: 'ఉర్దూ'
    },
    'tamil': {
      hindi: 'तमिल',
      sanskrit: 'तमिल',
      urdu: 'تامل',
      tamil: 'தமிழ்',
      telugu: 'తమిళం'
    },
    'telugu': {
      hindi: 'तेलुगु',
      sanskrit: 'तेलुगु',
      urdu: 'تیلگو',
      tamil: 'தெலுங்கு',
      telugu: 'తెలుగు'
    }
  };
  
  for (const [pattern, translations] of Object.entries(subjectTranslations)) {
    if (subjectLower.includes(pattern)) {
      return translations[language] || subjectName;
    }
  }
  
  return subjectName;
}

// Auto-translate common institution name terms
export function translateInstitutionName(institutionName: string, subject: string): string {
  const language = detectLanguageFromSubject(subject);
  if (language === 'english') return institutionName;
  
  // Common institution-related terms
  const institutionTerms: { [key: string]: { [lang: string]: string } } = {
    'school': {
      hindi: 'विद्यालय',
      sanskrit: 'विद्यालयः',
      urdu: 'اسکول',
      tamil: 'பள்ளி',
      telugu: 'పాఠశాల'
    },
    'vidyalaya': {
      hindi: 'विद्यालय',
      sanskrit: 'विद्यालयः',
      urdu: 'ودیالیہ',
      tamil: 'வித்யாலயா',
      telugu: 'విద్యాలయ'
    },
    'public school': {
      hindi: 'पब्लिक स्कूल',
      sanskrit: 'सार्वजनिकविद्यालयः',
      urdu: 'پبلک اسکول',
      tamil: 'பொது பள்ளி',
      telugu: 'పబ్లిక్ స్కూల్'
    },
    'senior secondary school': {
      hindi: 'वरिष्ठ माध्यमिक विद्यालय',
      sanskrit: 'वरिष्ठमाध्यमिकविद्यालयः',
      urdu: 'سینئر سیکنڈری اسکول',
      tamil: 'மூத்த இடைநிலைப் பள்ளி',
      telugu: 'సీనియర్ సెకండరీ పాఠశాల'
    },
    'secondary school': {
      hindi: 'माध्यमिक विद्यालय',
      sanskrit: 'माध्यमिकविद्यालयः',
      urdu: 'سیکنڈری اسکول',
      tamil: 'இடைநிலைப் பள்ளி',
      telugu: 'మాధ్యమిక పాఠశాల'
    },
    'high school': {
      hindi: 'उच्च विद्यालय',
      sanskrit: 'उच्चविद्यालयः',
      urdu: 'ہائی اسکول',
      tamil: 'உயர்நிலைப் பள்ளி',
      telugu: 'ఉన్నత పాఠశాల'
    },
    'kendriya vidyalaya': {
      hindi: 'केन्द्रीय विद्यालय',
      sanskrit: 'केन्द्रीयविद्यालयः',
      urdu: 'کیندریہ ودیالیہ',
      tamil: 'கேந்திரிய வித்யாலயா',
      telugu: 'కేంద్రీయ విద్యాలయ'
    },
    'navodaya vidyalaya': {
      hindi: 'नवोदय विद्यालय',
      sanskrit: 'नवोदयविद्यालयः',
      urdu: 'نوودیہ ودیالیہ',
      tamil: 'நவோதயா வித்யாலயா',
      telugu: 'నవోదయ విద్యాలయ'
    },
    'samiti': {
      hindi: 'समिति',
      sanskrit: 'समितिः',
      urdu: 'سمیتی',
      tamil: 'சமிதி',
      telugu: 'సమితి'
    }
  };
  
  let translated = institutionName;
  
  // Sort by length (longest first) to match more specific terms first
  const sortedKeys = Object.keys(institutionTerms).sort((a, b) => b.length - a.length);
  
  for (const pattern of sortedKeys) {
    const regex = new RegExp(pattern, 'gi');
    if (regex.test(translated.toLowerCase())) {
      translated = translated.replace(regex, (match) => {
        // Preserve original case style
        const translation = institutionTerms[pattern.toLowerCase()][language];
        if (match === match.toUpperCase()) {
          return translation.toUpperCase();
        }
        return translation;
      });
    }
  }
  
  return translated;
}

// Auto-translate common instructions - complete sentence translations
export function translateInstruction(instruction: string, subject: string): string {
  const language = detectLanguageFromSubject(subject);
  if (language === 'english') return instruction;
  
  const instrLower = instruction.toLowerCase().trim();
  
  // Complete sentence translations with pattern matching
  const sentencePatterns: { pattern: RegExp; translations: { [lang: string]: (matches: RegExpMatchArray) => string } }[] = [
    // "This question paper contains X questions."
    {
      pattern: /this question paper contains (\d+) questions?\.?/i,
      translations: {
        hindi: (m) => `इस प्रश्न पत्र में ${m[1]} प्रश्न हैं।`,
        sanskrit: (m) => `अस्मिन् प्रश्नपत्रे ${m[1]} प्रश्नाः सन्ति।`,
        urdu: (m) => `اس سوالیہ پرچے میں ${m[1]} سوالات ہیں۔`,
        tamil: (m) => `இந்த வினாத்தாளில் ${m[1]} கேள்விகள் உள்ளன.`,
        telugu: (m) => `ఈ ప్రశ్న పత్రంలో ${m[1]} ప్రశ్నలు ఉన్నాయి.`
      }
    },
    // "All questions are compulsory."
    {
      pattern: /all questions are compulsory\.?/i,
      translations: {
        hindi: () => 'सभी प्रश्न अनिवार्य हैं।',
        sanskrit: () => 'सर्वे प्रश्नाः अनिवार्याः सन्ति।',
        urdu: () => 'تمام سوالات لازمی ہیں۔',
        tamil: () => 'அனைத்து கேள்விகளும் கட்டாயம்.',
        telugu: () => 'అన్ని ప్రశ్నలు తప్పనిసరి.'
      }
    },
    // "Q.1 to 5 (Multiple Choice Questions (MCQs)): 5 questions. Each question carries 1 mark."
    {
      pattern: /q\.?(\d+)\s+to\s+(\d+)\s+\(multiple choice questions?\s*\(mcqs?\)\):?\s*(\d+)\s+questions?\.?\s*each question carries\s+(\d+)\s+marks?\.?/i,
      translations: {
        hindi: (m) => `प्र.${m[1]} से ${m[2]} (बहुविकल्पीय प्रश्न): ${m[3]} प्रश्न। प्रत्येक प्रश्न ${m[4]} अंक का है।`,
        sanskrit: (m) => `प्र.${m[1]} तः ${m[2]} (बहुविकल्पीयप्रश्नाः): ${m[3]} प्रश्नाः। प्रत्येकस्य प्रश्नस्य ${m[4]} अङ्काः सन्ति।`,
        urdu: (m) => `س.${m[1]} سے ${m[2]} (کثیر الاختیاری سوالات): ${m[3]} سوالات۔ ہر سوال ${m[4]} نمبر کا ہے۔`,
        tamil: (m) => `கே.${m[1]} முதல் ${m[2]} (பல தேர்வு கேள்விகள்): ${m[3]} கேள்விகள். ஒவ்வொரு கேள்விக்கும் ${m[4]} மதிப்பெண்கள்.`,
        telugu: (m) => `ప్ర.${m[1]} నుండి ${m[2]} (బహుళ ఎంపిక ప్రశ్నలు): ${m[3]} ప్రశ్నలు. ప్రతి ప్రశ్న ${m[4]} మార్కులు.`
      }
    },
    // More flexible version: "Q.X to Y (...): Z questions. Each question carries N mark(s)."
    {
      pattern: /q\.?(\d+)\s+to\s+(\d+)\s+\([^)]+\):?\s*(\d+)\s+questions?\.?\s*each question carries\s+(\d+)\s+marks?\.?/i,
      translations: {
        hindi: (m) => `प्र.${m[1]} से ${m[2]}: ${m[3]} प्रश्न। प्रत्येक प्रश्न ${m[4]} अंक का है।`,
        sanskrit: (m) => `प्र.${m[1]} तः ${m[2]}: ${m[3]} प्रश्नाः। प्रत्येकस्य प्रश्नस्य ${m[4]} अङ्काः सन्ति।`,
        urdu: (m) => `س.${m[1]} سے ${m[2]}: ${m[3]} سوالات۔ ہر سوال ${m[4]} نمبر کا ہے۔`,
        tamil: (m) => `கே.${m[1]} முதல் ${m[2]}: ${m[3]} கேள்விகள். ஒவ்வொரு கேள்விக்கும் ${m[4]} மதிப்பெண்கள்.`,
        telugu: (m) => `ప్ర.${m[1]} నుండి ${m[2]}: ${m[3]} ప్రశ్నలు. ప్రతి ప్రశ్న ${m[4]} మార్కులు.`
      }
    },
    // "Each question carries X mark(s)."
    {
      pattern: /each question carries\s+(\d+)\s+marks?\.?/i,
      translations: {
        hindi: (m) => `प्रत्येक प्रश्न ${m[1]} अंक का है।`,
        sanskrit: (m) => `प्रत्येकस्य प्रश्नस्य ${m[1]} अङ्काः सन्ति।`,
        urdu: (m) => `ہر سوال ${m[1]} نمبر کا ہے۔`,
        tamil: (m) => `ஒவ்வொரு கேள்விக்கும் ${m[1]} மதிப்பெண்கள்.`,
        telugu: (m) => `ప్రతి ప్రశ్న ${m[1]} మార్కులు.`
      }
    }
  ];
  
  // Try to match complete sentence patterns
  for (const { pattern, translations } of sentencePatterns) {
    const match = instruction.match(pattern);
    if (match && translations[language]) {
      return translations[language](match);
    }
  }
  
  // If no pattern matches, return original
  return instruction;
}

