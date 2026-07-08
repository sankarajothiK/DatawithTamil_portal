import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';

const pdfPath = 'C:\\Users\\ADMIN\\Downloads\\Data_with_Tamil_Day1_Day2_Day3_MCQ_Questions.pdf';

async function test() {
  try {
    console.log('Reading PDF file...');
    const buffer = fs.readFileSync(pdfPath);
    console.log(`File read successfully. Size: ${buffer.length} bytes`);

    console.log('Parsing PDF...');
    const parse = typeof pdfParse === 'function' ? pdfParse : (pdfParse as any).default;
    console.log('typeof pdfParse:', typeof pdfParse);
    console.log('typeof parse:', typeof parse);
    
    if (!parse || typeof parse !== 'function') {
      throw new Error('pdf-parse function not found');
    }

    const data = await parse(buffer);
    console.log('PDF parsed successfully!');
    console.log('---------------- TEXT PREVIEW ----------------');
    console.log(data.text.substring(0, 500));
    console.log('----------------------------------------------');
  } catch (error) {
    console.error('❌ Diagnostic error parsing PDF:', error);
  }
}

test();
