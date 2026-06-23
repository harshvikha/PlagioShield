const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

/**
 * Generate a professional plagiarism report PDF
 */
async function generateReport(checkResult, outputPath) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const stream = fs.createWriteStream(outputPath);

    doc.pipe(stream);

    // ── Header ──────────────────────────────────────────────
    doc.rect(0, 0, doc.page.width, 90).fill('#0f172a');
    doc.fillColor('#ffffff')
       .fontSize(22)
       .font('Helvetica-Bold')
       .text('PlagioShield AI', 50, 25);
    doc.fontSize(10)
       .font('Helvetica')
       .text('Plagiarism & Originality Detection Report', 50, 52);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 50, 68);

    doc.moveDown(3);

    // ── Summary Box ──────────────────────────────────────────
    doc.fillColor('#0f172a').fontSize(16).font('Helvetica-Bold').text('Detection Summary', 50, 110);
    doc.moveTo(50, 130).lineTo(545, 130).strokeColor('#e2e8f0').lineWidth(1).stroke();

    const y = 140;
    doc.fontSize(11).font('Helvetica').fillColor('#334155');
    doc.text(`Check Mode:`, 50, y).font('Helvetica-Bold').fillColor('#0f172a').text(checkResult.mode?.toUpperCase() || 'N/A', 180, y);
    doc.font('Helvetica').fillColor('#334155').text(`Title:`, 50, y + 20).font('Helvetica-Bold').fillColor('#0f172a').text(checkResult.title || 'Plagiarism Check', 180, y + 20);
    doc.font('Helvetica').fillColor('#334155').text(`Documents Checked:`, 50, y + 40).font('Helvetica-Bold').fillColor('#0f172a').text(`${checkResult.documents?.length || 0}`, 180, y + 40);

    const highest = checkResult.highestSimilarity || 0;
    const severityColor = highest <= 25 ? '#16a34a' : highest <= 50 ? '#d97706' : highest <= 75 ? '#ea580c' : '#dc2626';

    doc.font('Helvetica').fillColor('#334155').text(`Highest Similarity:`, 50, y + 60);
    doc.font('Helvetica-Bold').fillColor(severityColor).text(`${highest.toFixed(1)}%`, 180, y + 60);

    doc.font('Helvetica').fillColor('#334155').text(`Overall Severity:`, 50, y + 80);
    doc.font('Helvetica-Bold').fillColor(severityColor).text(checkResult.overallSeverity || 'Low', 180, y + 80);

    // ── Pair Results ──────────────────────────────────────────
    doc.moveDown(6);
    doc.fillColor('#0f172a').fontSize(16).font('Helvetica-Bold').text('Pairwise Comparison Results', 50, 280);
    doc.moveTo(50, 300).lineTo(545, 300).strokeColor('#e2e8f0').lineWidth(1).stroke();

    let currentY = 310;
    const pairs = checkResult.pairResults || [];

    if (pairs.length === 0) {
      doc.fontSize(11).font('Helvetica').fillColor('#64748b').text('No comparison results available.', 50, currentY);
      currentY += 20;
    }

    for (let i = 0; i < Math.min(pairs.length, 15); i++) {
      const pair = pairs[i];
      if (currentY > 720) {
        doc.addPage();
        currentY = 50;
      }

      const simColor = pair.similarity <= 25 ? '#16a34a' : pair.similarity <= 50 ? '#d97706' : pair.similarity <= 75 ? '#ea580c' : '#dc2626';

      doc.fontSize(10).font('Helvetica-Bold').fillColor('#0f172a').text(`${pair.docA} vs ${pair.docB}`, 50, currentY);
      doc.font('Helvetica').fillColor('#64748b').text(`Severity: ${pair.severity?.level || 'N/A'}`, 50, currentY + 14);
      doc.font('Helvetica-Bold').fillColor(simColor).text(`${pair.similarity?.toFixed(1) || 0}%`, 480, currentY, { align: 'right', width: 65 });

      // Mini progress bar
      const barWidth = 200;
      const filledWidth = (pair.similarity / 100) * barWidth;
      doc.rect(50, currentY + 28, barWidth, 6).fillColor('#e2e8f0').fill();
      doc.rect(50, currentY + 28, filledWidth, 6).fillColor(simColor).fill();

      currentY += 50;

      doc.moveTo(50, currentY - 4).lineTo(545, currentY - 4).strokeColor('#f1f5f9').lineWidth(0.5).stroke();
    }

    // ── Research Section Results (if applicable) ──────────────
    if (checkResult.sectionResults && Object.keys(checkResult.sectionResults).length > 0) {
      if (currentY > 680) { doc.addPage(); currentY = 50; }

      doc.fillColor('#0f172a').fontSize(16).font('Helvetica-Bold').text('Section-wise Analysis', 50, currentY + 10);
      doc.moveTo(50, currentY + 30).lineTo(545, currentY + 30).strokeColor('#e2e8f0').lineWidth(1).stroke();
      currentY += 40;

      for (const [section, result] of Object.entries(checkResult.sectionResults)) {
        if (currentY > 720) { doc.addPage(); currentY = 50; }
        if (!result || typeof result.similarity === 'undefined') continue;

        const sColor = result.similarity <= 25 ? '#16a34a' : result.similarity <= 50 ? '#d97706' : result.similarity <= 75 ? '#ea580c' : '#dc2626';
        doc.fontSize(10).font('Helvetica-Bold').fillColor('#0f172a').text(section.charAt(0).toUpperCase() + section.slice(1), 50, currentY);
        doc.font('Helvetica-Bold').fillColor(sColor).text(`${result.similarity?.toFixed(1) || 0}% similar`, 350, currentY);
        currentY += 20;
      }
    }

    // ── Footer ────────────────────────────────────────────────
    const footerY = doc.page.height - 50;
    doc.moveTo(50, footerY - 10).lineTo(545, footerY - 10).strokeColor('#e2e8f0').lineWidth(1).stroke();
    doc.fontSize(9).font('Helvetica').fillColor('#94a3b8')
       .text('This report was generated by PlagioShield AI using the Rabin-Karp algorithm for k-gram fingerprinting.', 50, footerY, { align: 'center', width: 495 });

    doc.end();

    stream.on('finish', () => resolve(outputPath));
    stream.on('error', reject);
  });
}

module.exports = { generateReport };
