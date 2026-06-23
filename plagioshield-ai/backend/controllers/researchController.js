const { extractText, cleanupFiles } = require('../utils/fileExtractor');
const { compareDocuments, extractResearchSections, getSeverityLevel } = require('../algorithms/rabinKarp');
const CheckResult = require('../models/CheckResult');
const User = require('../models/User');
const { generateReport } = require('../utils/reportGenerator');
const path = require('path');
const fs = require('fs');

exports.checkResearch = async (req, res) => {
  const uploadedPaths = [];

  try {
    if (!req.files || req.files.length < 1) {
      return res.status(400).json({ success: false, message: 'Please upload at least one research paper' });
    }

    // Extract and parse all papers
    const papers = [];
    for (const file of req.files) {
      uploadedPaths.push(file.path);
      const { text, wordCount } = await extractText(file.path, file.mimetype, file.originalname);
      const sections = extractResearchSections(text);
      papers.push({
        name: file.originalname,
        size: file.size,
        type: file.mimetype,
        content: text,
        wordCount,
        sections
      });
    }

    const options = { kgramSize: 4, removeStopwords: true };

    // Compare section-by-section between all pairs
    const sectionKeys = ['abstract', 'introduction', 'literatureReview', 'methodology', 'results', 'conclusion'];
    const pairResults = [];
    let sectionResults = {};

    for (let i = 0; i < papers.length; i++) {
      for (let j = i + 1; j < papers.length; j++) {
        const paperA = papers[i];
        const paperB = papers[j];

        const sectionComparisons = {};
        let totalSimilarity = 0;
        let sectionCount = 0;

        for (const section of sectionKeys) {
          const textA = paperA.sections[section] || '';
          const textB = paperB.sections[section] || '';

          if (textA && textB && textA.length > 50 && textB.length > 50) {
            const result = compareDocuments(textA, textB, options);
            sectionComparisons[section] = {
              similarity: result.similarity,
              severity: result.severity,
              matchingSegments: result.matchingSegments
            };
            totalSimilarity += result.similarity;
            sectionCount++;
          } else {
            sectionComparisons[section] = { similarity: 0, severity: getSeverityLevel(0), matchingSegments: { matchesA: [], matchesB: [] } };
          }
        }

        // Overall similarity across sections
        const avgSimilarity = sectionCount > 0 ? totalSimilarity / sectionCount : 0;
        const overallResult = compareDocuments(paperA.content, paperB.content, options);

        pairResults.push({
          docA: paperA.name,
          docB: paperB.name,
          similarity: overallResult.similarity,
          severity: overallResult.severity,
          matchedKgrams: overallResult.matchedKgrams,
          matchingSegments: overallResult.matchingSegments,
          sectionSimilarities: sectionComparisons,
          avgSectionSimilarity: Math.round(avgSimilarity * 100) / 100
        });

        // Aggregate section results
        for (const [section, comp] of Object.entries(sectionComparisons)) {
          if (!sectionResults[section]) {
            sectionResults[section] = { maxSimilarity: 0, severity: null };
          }
          if (comp.similarity > sectionResults[section].maxSimilarity) {
            sectionResults[section].maxSimilarity = comp.similarity;
            sectionResults[section].similarity = comp.similarity;
            sectionResults[section].severity = comp.severity;
          }
        }
      }
    }

    const highestSimilarity = pairResults.reduce((max, p) => Math.max(max, p.similarity), 0);
    const overallOriginality = Math.max(0, 100 - highestSimilarity);
    const overallSeverity = getSeverityLevel(highestSimilarity);

    const checkResult = await CheckResult.create({
      user: req.user._id,
      mode: 'research',
      title: `Research Check - ${papers.map(p => p.name).join(', ')}`,
      documents: papers.map(p => ({ name: p.name, size: p.size, type: p.type, wordCount: p.wordCount })),
      pairResults,
      highestSimilarity,
      overallSeverity: overallSeverity.level,
      sectionResults,
      overallOriginality
    });

    await User.findByIdAndUpdate(req.user._id, { $inc: { checksCount: 1 } });
    cleanupFiles(uploadedPaths);

    res.status(201).json({
      success: true,
      data: {
        id: checkResult._id,
        mode: 'research',
        papers: papers.map(p => ({
          name: p.name,
          wordCount: p.wordCount,
          sections: Object.keys(p.sections).reduce((acc, key) => {
            acc[key] = p.sections[key]?.substring(0, 200) + '...' || '';
            return acc;
          }, {})
        })),
        pairResults,
        sectionResults,
        highestSimilarity,
        overallOriginality,
        overallSeverity,
        createdAt: checkResult.createdAt
      }
    });

  } catch (error) {
    cleanupFiles(uploadedPaths);
    console.error('Research check error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
