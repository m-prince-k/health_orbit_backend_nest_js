import * as fs from 'fs';
import * as path from 'path';
import PDFDocument from 'pdfkit';

export async function generatePdfReport(
  data: any,
  fileName: string,
): Promise<string> {
  // Define folder path
  const reportsDir = path.join(process.cwd(), 'storage', 'reports');

  // Create folder if not exists
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }

  // Full file path
  const filePath = path.join(reportsDir, fileName);

  // Create PDF document
  const doc = new PDFDocument();

  // Pipe output to file
  const writeStream = fs.createWriteStream(filePath);
  doc.pipe(writeStream);

  // Add content
  const page = doc.addPage();
  doc.text('Report Generated', { align: 'center' });
  doc.text(`Generated at: ${new Date().toLocaleString()}`, { align: 'center' });

  doc.text('Report Data:', { underline: true });

  // Example: print key-value pairs
  let index = 0;
  for (const [key, value] of Object.entries(data)) {
    doc.text(`${key}: ${value}`, { align: 'left' });
    index++;
  }

  // Finalize document
  doc.end();

  // Wait until file is written
  await new Promise<void>((resolve, reject) => {
    writeStream.on('finish', () => resolve());
    writeStream.on('error', () => reject(new Error('Failed to write file')));
  });

  return filePath;
}
