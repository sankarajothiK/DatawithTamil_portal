const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');

const pdfPath = 'C:\\Users\\ADMIN\\Downloads\\Data_with_Tamil_Day1_Day2_Day3_MCQ_Questions.pdf';

async function test() {
  try {
    console.log('Reading PDF file...');
    const buffer = fs.readFileSync(pdfPath);
    console.log(`File read successfully. Size: ${buffer.length} bytes`);

    console.log('Instantiating PDFParse class...');
    if (!pdfParse.PDFParse) {
      throw new Error('PDFParse class not found in pdf-parse exports');
    }

    // Convert Buffer to Uint8Array
    const uint8Array = new Uint8Array(buffer);
    const parser = new pdfParse.PDFParse({ data: uint8Array });
    
    console.log('Extracting text...');
    const textResult = await parser.getText();
    
    console.log('✅ PDF parsed successfully using PDFParse class!');
    console.log('---------------- TEXT PREVIEW ----------------');
    console.log(textResult.text.substring(0, 500));
    console.log('----------------------------------------------');
    
    // Destroy parser to release memory/threads
    await parser.destroy();
  } catch (error) {
    console.error('❌ Diagnostic error parsing PDF:', error);
  }
}

test();
