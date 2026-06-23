const fs = require('fs');
const path = require('path');

/**
 * Extract text content from various file types
 */
async function extractText(filePath, mimeType, originalName) {
  const ext = path.extname(originalName).toLowerCase();

  try {
    // PDF extraction
    if (ext === '.pdf' || mimeType === 'application/pdf') {
      const pdfParse = require('pdf-parse');
      const dataBuffer = fs.readFileSync(filePath);
      const data = await pdfParse(dataBuffer);
      return { text: data.text, wordCount: data.text.split(/\s+/).length };
    }

    // DOCX extraction
    if (ext === '.docx' || mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      const mammoth = require('mammoth');
      const result = await mammoth.extractRawText({ path: filePath });
      return { text: result.value, wordCount: result.value.split(/\s+/).length };
    }

    // Plain text / code files
    const textExtensions = ['.txt', '.cpp', '.java', '.py', '.js', '.ts', '.html', '.css', '.c', '.cs', '.php', '.rb', '.go', '.rs', '.swift', '.kt', '.md'];
    if (textExtensions.includes(ext)) {
      const text = fs.readFileSync(filePath, 'utf-8');
      return { text, wordCount: text.split(/\s+/).length };
    }

    // Fallback: try reading as text
    const text = fs.readFileSync(filePath, 'utf-8');
    return { text, wordCount: text.split(/\s+/).length };

  } catch (error) {
    console.error(`Error extracting text from ${originalName}:`, error.message);
    return { text: '', wordCount: 0 };
  }
}

/**
 * Clean up uploaded files
 */
function cleanupFiles(filePaths) {
  for (const filePath of filePaths) {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (err) {
      console.error('Error deleting file:', err.message);
    }
  }
}

/**
 * Detect if content is code based on extension
 */
function isCodeFile(filename) {
  const codeExtensions = ['.cpp', '.java', '.py', '.js', '.ts', '.c', '.cs', '.php', '.rb', '.go', '.rs', '.swift', '.kt', '.html', '.css'];
  const ext = path.extname(filename).toLowerCase();
  return codeExtensions.includes(ext);
}

module.exports = { extractText, cleanupFiles, isCodeFile };
