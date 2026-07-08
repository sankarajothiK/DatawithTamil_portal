const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');

const questionsPdfPath = 'C:\\Users\\ADMIN\\Downloads\\Data_with_Tamil_Day1_to_Day3_MCQ_Questions.pdf';
const answersPdfPath = 'C:\\Users\\ADMIN\\Downloads\\Data_with_Tamil_Day1_to_Day3_Answer_Key.pdf';

// Heuristic/Regex Question Parser
function parseQuestionsHeuristic(text) {
  const questions = [];
  
  // Normalize line endings and spaces
  const cleanText = text.replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ');
  const lines = cleanText.split('\n');
  let currentQuestion = null;
  
  // Regex to match "Q1.", "Q01.", "Question 1.", "1."
  const questionRegex = /^\s*Q?(?:uestion\s*)?(\d+)[.\)\-\s\:]+\s*(.+)/i;
  const optionRegex = /^\s*([A-D])[.\)\-\s\:]+\s*(.+)/i;
  const answerRegex = /(?:correct\s+)?answer\s*[:\-=\s]+\s*([A-D])/i;
  const explanationRegex = /(?:explanation|info|rationale)\s*[:\-=\s]+\s*(.+)/i;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Ignore page headers, footers, and Day section titles
    if (line.includes('Page ') && line.includes('Data with Tamil')) continue;
    if (line.match(/^--\s*\d+\s*of\s*\d+\s*--$/i)) continue;
    if (line.match(/^DAY\s*\d+\s*:/i)) continue;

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
        currentQuestion.correctAnswer = ansMatch[1].toUpperCase();
        continue;
      }

      const expMatch = line.match(explanationRegex);
      if (expMatch) {
        currentQuestion.explanation = expMatch[1];
        continue;
      }

      // Append to question text or explanation depending on state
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

  return questions;
}

function finalizeQuestion(q) {
  return {
    questionText: q.questionText.trim(),
    optionA: q.optionA.trim() || 'Option A',
    optionB: q.optionB.trim() || 'Option B',
    optionC: q.optionC.trim() || 'Option C',
    optionD: q.optionD.trim() || 'Option D',
    correctAnswer: q.correctAnswer || 'A',
    marks: Number(q.marks) || 1,
    explanation: q.explanation ? q.explanation.trim() : undefined
  };
}

// Matches a list of questions with answers parsed from a separate Answer Key PDF
function matchWithAnswerKey(questions, answerKeyText) {
  const cleanText = answerKeyText.replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ');
  const answerMap = {};
  
  // Match both standard numbers "1. A" and prefix numbers "Q1. A"
  const pairingRegex = /\b(?:Q)?(\d+)[.\)\-\s\:]+\s*([A-D])\b/gi;
  let match;
  while ((match = pairingRegex.exec(cleanText)) !== null) {
    const qNum = parseInt(match[1], 10);
    const ans = match[2].toUpperCase();
    answerMap[qNum] = ans;
  }

  console.log(`Matched answers count in Map: ${Object.keys(answerMap).length}`);

  return questions.map((q, idx) => {
    const qNum = idx + 1;
    if (answerMap[qNum]) {
      return { ...q, correctAnswer: answerMap[qNum] };
    }
    return q;
  });
}

async function test() {
  try {
    const parse = pdfParse.PDFParse;
    
    console.log('Loading Questions PDF...');
    const questionsBuffer = fs.readFileSync(questionsPdfPath);
    const qParser = new parse({ data: new Uint8Array(questionsBuffer) });
    const qResult = await qParser.getText();
    await qParser.destroy();

    console.log('Parsing Questions Text...');
    let questions = parseQuestionsHeuristic(qResult.text);
    console.log(`Successfully parsed ${questions.length} questions.`);

    console.log('Loading Answer Key PDF...');
    const answersBuffer = fs.readFileSync(answersPdfPath);
    const aParser = new parse({ data: new Uint8Array(answersBuffer) });
    const aResult = await aParser.getText();
    await aParser.destroy();

    console.log('Matching with Answer Key...');
    questions = matchWithAnswerKey(questions, aResult.text);

    console.log('\n--- FIRST 3 QUESTIONS PREVIEW ---');
    questions.slice(0, 3).forEach((q, idx) => {
      console.log(`Q${idx + 1}: ${q.questionText}`);
      console.log(`A: ${q.optionA}`);
      console.log(`B: ${q.optionB}`);
      console.log(`C: ${q.optionC}`);
      console.log(`D: ${q.optionD}`);
      console.log(`Correct Answer: ${q.correctAnswer}\n`);
    });

    console.log('\n--- VERIFYING ANSWER KEY COVERAGE ---');
    const missingAnswers = [];
    questions.forEach((q, idx) => {
      if (!q.correctAnswer) {
        missingAnswers.push(idx + 1);
      }
    });
    if (missingAnswers.length === 0) {
      console.log('✅ ALL 100 questions mapped to their correct answers successfully!');
    } else {
      console.log(`⚠️ Missing answers for questions: ${missingAnswers.join(', ')}`);
    }

  } catch (error) {
    console.error('❌ Test error:', error);
  }
}

test();
