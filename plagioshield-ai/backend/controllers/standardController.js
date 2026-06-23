const path = require('path');
const { extractText, cleanupFiles, isCodeFile } = require('../utils/fileExtractor');
const { compareAllPairs, getSeverityLevel } = require('../algorithms/rabinKarp');
const CheckResult = require('../models/CheckResult');
const User = require('../models/User');
const { generateReport } = require('../utils/reportGenerator');
const fs = require('fs');

exports.checkStandard = async (req, res) => {
  const uploadedPaths = [];

  try {
    if (!req.files || req.files.length < 2) {
      return res.status(400).json({ success: false, message: 'Please upload at least 2 documents to compare' });
    }

    const options = {
      kgramSize: parseInt(req.body.kgramSize) || 5,
      removeStopwords: req.body.removeStopwords === 'true',
      normalizeVars: req.body.normalizeVars === 'true'
    };

    // Extract text from all files
    const documents = [];
    for (const file of req.files) {
      uploadedPaths.push(file.path);
      const { text, wordCount } = await extractText(file.path, file.mimetype, file.originalname);
      const isCode = isCodeFile(file.originalname);
      documents.push({
        name: file.originalname,
        size: file.size,
        type: file.mimetype,
        content: text,
        wordCount,
        isCode
      });
    }

    // Compare all pairs using Rabin-Karp
    const texts = documents.map(d => d.content);
    const compareOptions = {
      ...options,
      isCode: documents.some(d => d.isCode),
      mode: 'word'
    };

    const rawPairs = compareAllPairs(texts, compareOptions);

    // Map indices back to document names
    const pairResults = rawPairs.map(pair => ({
      docA: documents[pair.indexA].name,
      docB: documents[pair.indexB].name,
      similarity: pair.similarity,
      severity: pair.severity,
      matchedKgrams: pair.matchedKgrams,
      matchingSegments: pair.matchingSegments,
      stats: pair.stats
    }));

    // Find highest similarity
    const highestSimilarity = pairResults.reduce((max, p) => Math.max(max, p.similarity), 0);
    const overallSeverity = getSeverityLevel(highestSimilarity);

    // Save to database
    const checkResult = await CheckResult.create({
      user: req.user._id,
      mode: 'standard',
      title: `Standard Check - ${documents.map(d => d.name).join(', ')}`,
      documents: documents.map(d => ({ name: d.name, size: d.size, type: d.type, wordCount: d.wordCount })),
      pairResults,
      highestSimilarity,
      overallSeverity: overallSeverity.level
    });

    // Update user's check count
    await User.findByIdAndUpdate(req.user._id, { $inc: { checksCount: 1 } });

    // Cleanup uploaded files
    cleanupFiles(uploadedPaths);

    res.status(201).json({
      success: true,
      data: {
        id: checkResult._id,
        mode: 'standard',
        documents: documents.map(d => ({ name: d.name, size: d.size, wordCount: d.wordCount })),
        pairResults,
        highestSimilarity,
        overallSeverity,
        createdAt: checkResult.createdAt
      }
    });

  } catch (error) {
    cleanupFiles(uploadedPaths);
    console.error('Standard check error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.downloadReport = async (req, res) => {
  try {
    const checkResult = await CheckResult.findOne({ _id: req.params.id, user: req.user._id }).populate('pairResults');
    if (!checkResult) {
      return res.status(404).json({ success: false, message: 'Check result not found' });
    }

    const reportsDir = path.join(__dirname, '../reports');
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }

    const reportPath = path.join(reportsDir, `report_${checkResult._id}.pdf`);
    await generateReport(checkResult, reportPath);

    res.download(reportPath, `PlagioShield_Report_${checkResult._id}.pdf`, (err) => {
      if (err) console.error('Download error:', err);
      // Optionally delete report after download
      // fs.unlinkSync(reportPath);
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
