const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  name: String,
  size: Number,
  type: String,
  content: { type: String, select: false }, // don't return by default
  wordCount: Number
});

const pairResultSchema = new mongoose.Schema({
  docA: String,
  docB: String,
  similarity: Number,
  severity: {
    level: String,
    color: String,
    risk: String
  },
  matchedKgrams: [mongoose.Schema.Types.Mixed],
  matchingSegments: {
    matchesA: [String],
    matchesB: [String]
  }
});

const checkResultSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  mode: {
    type: String,
    enum: ['standard', 'research', 'github'],
    required: true
  },
  title: {
    type: String,
    default: 'Plagiarism Check'
  },
  documents: [documentSchema],
  pairResults: [pairResultSchema],
  highestSimilarity: {
    type: Number,
    default: 0
  },
  overallSeverity: {
    type: String,
    default: 'Low'
  },
  // Research mode specific
  sectionResults: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  overallOriginality: {
    type: Number,
    default: null
  },
  // GitHub mode specific
  repoUrls: [String],
  repoSimilarity: {
    type: Number,
    default: null
  },
  matchedFiles: [mongoose.Schema.Types.Mixed],
  reportPath: {
    type: String,
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('CheckResult', checkResultSchema);
