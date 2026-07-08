import pdfParse from 'pdf-parse';

export interface ParsedQuestion {
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  marks: number;
  explanation?: string;
}

/**
 * Extracts raw text from a PDF Buffer
 */
export const extractTextFromPdf = async (pdfBuffer: Buffer): Promise<string> => {
  try {
    // 1. Support modern pdf-parse library class signature (e.g. Mehmet Kozan fork)
    if (pdfParse && (pdfParse as any).PDFParse) {
      const PDFParseClass = (pdfParse as any).PDFParse;
      const parser = new PDFParseClass({ data: new Uint8Array(pdfBuffer) });
      const textResult = await parser.getText();
      await parser.destroy().catch(() => {});
      return textResult.text;
    }

    // 2. Fallback to legacy pdf-parse function signature
    const parse = typeof pdfParse === 'function' ? pdfParse : (pdfParse as any).default;
    if (parse && typeof parse === 'function') {
      const data = await parse(pdfBuffer);
      return data.text;
    }

    throw new Error('pdf-parse module failed to resolve to a valid parser function or class');
  } catch (error) {
    console.error('Error parsing PDF:', error);
    throw new Error('Failed to parse PDF document');
  }
};

/**
 * Heuristic/Regex Question Parser (runs when Gemini API key is missing)
 */
export const parseQuestionsHeuristic = (text: string): ParsedQuestion[] => {
  const questions: ParsedQuestion[] = [];
  
  // Normalize line endings and spaces
  const cleanText = text.replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ');
  
  // Split text by lines and attempt to find question blocks.
  // Questions typically start with a number followed by a dot, bracket, or dash.
  const lines = cleanText.split('\n');
  let currentQuestion: any = null;
  
  const questionRegex = /^(\d+)[.\)\-\s]+\s*(.+)/;
  const optionRegex = /^\s*([A-D])[.\)\-\s\:]+\s*(.+)/i;
  const answerRegex = /(?:correct\s+)?answer\s*[:\-=\s]+\s*([A-D])/i;
  const explanationRegex = /(?:explanation|info|rationale)\s*[:\-=\s]+\s*(.+)/i;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const qMatch = line.match(questionRegex);
    if (qMatch) {
      if (currentQuestion && currentQuestion.questionText && currentQuestion.optionA) {
        questions.push(finalizeQuestion(currentQuestion));
      }
      currentQuestion = {
        questionText: qMatch[2],
        optionA: '',
        optionB: '',
        optionC: '',
        optionD: '',
        correctAnswer: 'A',
        marks: 1,
        explanation: ''
      };
      continue;
    }

    if (currentQuestion) {
      const optMatch = line.match(optionRegex);
      if (optMatch) {
        const optionLetter = optMatch[1].toUpperCase();
        const optionText = optMatch[2];
        if (optionLetter === 'A') currentQuestion.optionA = optionText;
        else if (optionLetter === 'B') currentQuestion.optionB = optionText;
        else if (optionLetter === 'C') currentQuestion.optionC = optionText;
        else if (optionLetter === 'D') currentQuestion.optionD = optionText;
        continue;
      }

      const ansMatch = line.match(answerRegex);
      if (ansMatch) {
        currentQuestion.correctAnswer = ansMatch[1].toUpperCase() as any;
        continue;
      }

      const expMatch = line.match(explanationRegex);
      if (expMatch) {
        currentQuestion.explanation = expMatch[1];
        continue;
      }

      // If it doesn't match any control, append to question text or explanation depending on state
      if (!currentQuestion.optionA) {
        currentQuestion.questionText += ' ' + line;
      } else if (currentQuestion.explanation) {
        currentQuestion.explanation += ' ' + line;
      }
    }
  }

  if (currentQuestion && currentQuestion.questionText && currentQuestion.optionA) {
    questions.push(finalizeQuestion(currentQuestion));
  }

  // Fallback: If no structured questions found, create a placeholder
  if (questions.length === 0) {
    throw new Error('Could not automatically parse any structured questions. Please verify your PDF format or upload manually.');
  }

  return questions;
};

const finalizeQuestion = (q: any): ParsedQuestion => {
  return {
    questionText: q.questionText.trim(),
    optionA: q.optionA.trim() || 'Option A',
    optionB: q.optionB.trim() || 'Option B',
    optionC: q.optionC.trim() || 'Option C',
    optionD: q.optionD.trim() || 'Option D',
    correctAnswer: (q.correctAnswer || 'A') as any,
    marks: Number(q.marks) || 1,
    explanation: q.explanation ? q.explanation.trim() : undefined
  };
};

/**
 * Matches a list of questions with answers parsed from a separate Answer Key PDF
 */
export const matchWithAnswerKey = (questions: ParsedQuestion[], answerKeyText: string): ParsedQuestion[] => {
  // Look for pairings like "1. A", "2. B", "Q3: C", "4) D"
  const cleanText = answerKeyText.replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ');
  const lines = cleanText.split('\n');

  const answerMap: { [qNum: number]: 'A' | 'B' | 'C' | 'D' } = {};
  const pairingRegex = /\b(\d+)[.\)\-\s\:]+\s*([A-D])\b/i;

  lines.forEach(line => {
    // Scan line for multiple matches (e.g. "1. A   2. B   3. C")
    const words = line.split(/\s{2,}/); // split by multiple spaces
    words.forEach(word => {
      const match = word.match(pairingRegex);
      if (match) {
        const qNum = parseInt(match[1], 10);
        const ans = match[2].toUpperCase() as 'A' | 'B' | 'C' | 'D';
        answerMap[qNum] = ans;
      }
    });

    // Also fallback check on the line itself
    const lineMatch = line.match(pairingRegex);
    if (lineMatch) {
      const qNum = parseInt(lineMatch[1], 10);
      const ans = lineMatch[2].toUpperCase() as 'A' | 'B' | 'C' | 'D';
      answerMap[qNum] = ans;
    }
  });

  return questions.map((q, idx) => {
    const qNum = idx + 1;
    if (answerMap[qNum]) {
      return { ...q, correctAnswer: answerMap[qNum] };
    }
    return q;
  });
};

/**
 * LLM-based parsing using Gemini API
 */
export const parseQuestionsWithAI = async (text: string, apiKey: string): Promise<ParsedQuestion[]> => {
  const prompt = `
You are an expert exam compiler. Parse the following text extracted from a PDF and structure it into a JSON array of exam questions.
Each question object MUST have the following keys:
- "questionText": The content of the question
- "optionA": Option A text
- "optionB": Option B text
- "optionC": Option C text
- "optionD": Option D text
- "correctAnswer": The correct option character ("A", "B", "C", or "D")
- "marks": A number for the marks (default to 1)
- "explanation": An explanation of why the answer is correct (optional)

If the correct answer is not explicitly written in the text, make your best logical guess based on the question.

Return ONLY the raw JSON array. Do not include markdown code block syntax (like \`\`\`json) or any extra conversational text.

Text to parse:
---
${text}
---
`;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt
              }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: 'application/json'
        }
      })
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Gemini API error: ${response.status} - ${errorData}`);
    }

    const data = await response.json();
    const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!resultText) {
      throw new Error('Empty response from Gemini API');
    }

    const parsedJson = JSON.parse(resultText.trim());
    return parsedJson as ParsedQuestion[];
  } catch (error) {
    console.error('Gemini API extraction failed, falling back to heuristic parser:', error);
    return parseQuestionsHeuristic(text);
  }
};
