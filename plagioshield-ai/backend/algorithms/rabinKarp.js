/**
 * =====================================================
 * RABIN-KARP ALGORITHM IMPLEMENTATION
 * PlagioShield AI - Plagiarism Detection Engine
 * =====================================================
 *
 * The Rabin-Karp algorithm uses rolling hash values to efficiently
 * find pattern occurrences in text. We extend this to k-gram
 * fingerprinting for document similarity detection.
 *
 * Time Complexity:  O(n + m) average case, O(nm) worst case
 * Space Complexity: O(k) for k-gram storage
 *
 * Core concepts:
 *  - K-Grams: Overlapping windows of k consecutive words/chars
 *  - Rolling Hash: Efficient hash update by removing oldest element
 *    and adding newest, avoiding full rehash each step
 *  - Winnowing: Select minimum hashes in each window for fingerprinting
 */

const BASE = 31;         // Base for polynomial rolling hash
const MOD = 1e9 + 9;    // Large prime modulus to reduce collisions

/**
 * Preprocess text for comparison:
 *  - Lowercase
 *  - Remove punctuation
 *  - Normalize whitespace
 *  - Optional stopword removal
 */
function preprocessText(text, removeStopwords = false) {
  if (!text || typeof text !== 'string') return '';

  const STOPWORDS = new Set([
    'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to',
    'for', 'of', 'with', 'by', 'from', 'is', 'are', 'was', 'were',
    'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did',
    'will', 'would', 'shall', 'should', 'may', 'might', 'can', 'could',
    'this', 'that', 'these', 'those', 'it', 'its', 'i', 'we', 'you',
    'he', 'she', 'they', 'them', 'their', 'our', 'my', 'your', 'his', 'her'
  ]);

  let processed = text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')     // Remove punctuation
    .replace(/\d+/g, ' NUM ')     // Normalize numbers
    .replace(/\s+/g, ' ')         // Normalize whitespace
    .trim();

  if (removeStopwords) {
    processed = processed
      .split(' ')
      .filter(word => word && !STOPWORDS.has(word))
      .join(' ');
  }

  return processed;
}

/**
 * Preprocess code for similarity detection:
 *  - Remove single-line comments (//, #, --)
 *  - Remove multi-line comments (/* ... *\/)
 *  - Normalize whitespace
 *  - Optional: normalize variable names
 */
function preprocessCode(code, normalizeVars = false) {
  if (!code || typeof code !== 'string') return '';

  let processed = code
    .replace(/\/\/[^\n]*/g, ' ')           // Remove // comments
    .replace(/\/\*[\s\S]*?\*\//g, ' ')     // Remove /* */ comments
    .replace(/#[^\n]*/g, ' ')             // Remove # comments (Python, shell)
    .replace(/--[^\n]*/g, ' ')            // Remove -- comments (SQL, Lua)
    .replace(/\s+/g, ' ')                 // Normalize whitespace
    .toLowerCase()
    .trim();

  if (normalizeVars) {
    // Replace identifiers with generic tokens to catch renamed-variable plagiarism
    processed = processed
      .replace(/\b(var|let|const|int|float|double|string|bool|char)\s+\w+/g, '$1 VAR')
      .replace(/\bfunction\s+\w+/g, 'function FUNC')
      .replace(/\bdef\s+\w+/g, 'def FUNC')
      .replace(/\bclass\s+\w+/g, 'class CLASS');
  }

  return processed;
}

/**
 * Generate K-Grams from text
 * A k-gram is a contiguous sequence of k tokens (words or chars)
 *
 * Example (k=3): "the quick brown fox" →
 *   ["the quick brown", "quick brown fox"]
 *
 * @param {string} text - Preprocessed input text
 * @param {number} k    - K-gram size (default: 5 for documents, 3 for code)
 * @param {string} mode - 'word' for word-grams, 'char' for char-grams
 * @returns {string[]} Array of k-gram strings
 */
function generateKGrams(text, k = 5, mode = 'word') {
  if (!text || text.length === 0) return [];

  const tokens = mode === 'word' ? text.split(' ').filter(t => t.length > 0) : text.split('');
  const kgrams = [];

  for (let i = 0; i <= tokens.length - k; i++) {
    kgrams.push(tokens.slice(i, i + k).join(mode === 'word' ? ' ' : ''));
  }

  return kgrams;
}

/**
 * ROLLING HASH FUNCTION (Rabin-Karp Core)
 *
 * Polynomial rolling hash: H = s[0]*BASE^(k-1) + s[1]*BASE^(k-2) + ... + s[k-1]
 *
 * Rolling update (slide window by 1):
 *   newHash = (oldHash - s[0]*BASE^(k-1)) * BASE + s[k]
 *
 * This avoids recomputing the hash from scratch each time.
 *
 * @param {string} str - Input string to hash
 * @returns {number} Hash value
 */
function rollingHash(str) {
  let hash = 0;
  let power = 1;

  for (let i = str.length - 1; i >= 0; i--) {
    hash = (hash + (str.charCodeAt(i) * power) % MOD) % MOD;
    power = (power * BASE) % MOD;
  }

  return hash;
}

/**
 * Generate hash fingerprints using Rabin-Karp rolling hash
 *
 * For each k-gram, compute its rolling hash. The resulting set of
 * hashes represents the document's "fingerprint."
 *
 * @param {string[]} kgrams - Array of k-gram strings
 * @returns {Map<number, string[]>} Map of hash → [kgrams with that hash]
 */
function generateFingerprints(kgrams) {
  const fingerprints = new Map();

  for (const kgram of kgrams) {
    const hash = rollingHash(kgram);

    if (!fingerprints.has(hash)) {
      fingerprints.set(hash, []);
    }
    fingerprints.get(hash).push(kgram);
  }

  return fingerprints;
}

/**
 * WINNOWING ALGORITHM (optional optimization)
 *
 * Instead of using all k-gram hashes, select the minimum hash
 * in each sliding window of size w. This reduces fingerprint size
 * while preserving detection accuracy.
 *
 * @param {number[]} hashes - Array of hash values
 * @param {number} w        - Window size for winnowing
 * @returns {Set<number>} Selected fingerprint hashes
 */
function winnow(hashes, w = 4) {
  const selected = new Set();
  let prevMin = -1;
  let prevMinIdx = -1;

  for (let i = 0; i <= hashes.length - w; i++) {
    const window = hashes.slice(i, i + w);
    let minVal = Infinity;
    let minIdx = -1;

    for (let j = 0; j < window.length; j++) {
      if (window[j] < minVal) {
        minVal = window[j];
        minIdx = i + j;
      }
    }

    if (minIdx !== prevMinIdx) {
      selected.add(minVal);
      prevMin = minVal;
      prevMinIdx = minIdx;
    }
  }

  return selected;
}

/**
 * SIMILARITY COMPUTATION (Jaccard Similarity)
 *
 * Jaccard Similarity = |A ∩ B| / |A ∪ B|
 *
 * Two documents share hashes → they share k-grams → similar text.
 * Result is a percentage (0–100).
 *
 * @param {Map} fingerprintsA - Fingerprints of document A
 * @param {Map} fingerprintsB - Fingerprints of document B
 * @returns {{ similarity: number, matchedKgrams: string[][] }}
 */
function computeSimilarity(fingerprintsA, fingerprintsB) {
  const hashesA = new Set(fingerprintsA.keys());
  const hashesB = new Set(fingerprintsB.keys());

  const intersection = new Set([...hashesA].filter(h => hashesB.has(h)));
  const union = new Set([...hashesA, ...hashesB]);

  const similarity = union.size === 0 ? 0 : (intersection.size / union.size) * 100;

  // Collect matched k-gram pairs for highlighting
  const matchedKgrams = [];
  for (const hash of intersection) {
    const kgramsA = fingerprintsA.get(hash) || [];
    const kgramsB = fingerprintsB.get(hash) || [];
    matchedKgrams.push([kgramsA[0], kgramsB[0]]);
  }

  return {
    similarity: Math.round(similarity * 100) / 100,
    matchedKgrams: matchedKgrams.slice(0, 50) // Limit for response size
  };
}

/**
 * Determine plagiarism severity level based on similarity percentage
 */
function getSeverityLevel(similarity) {
  if (similarity <= 25) return { level: 'Low', color: '#22c55e', risk: 'Acceptable' };
  if (similarity <= 50) return { level: 'Moderate', color: '#f59e0b', risk: 'Needs Review' };
  if (similarity <= 75) return { level: 'High', color: '#f97316', risk: 'Likely Plagiarized' };
  return { level: 'Critical', color: '#ef4444', risk: 'Plagiarized' };
}

/**
 * Find matching text segments between two documents
 * Returns actual text spans that were matched for highlighting
 *
 * @param {string} textA - Original text A
 * @param {string} textB - Original text B
 * @param {string[][]} matchedKgrams - Matched k-gram pairs
 * @returns {{ matchesA: string[], matchesB: string[] }}
 */
function findMatchingSegments(textA, textB, matchedKgrams) {
  const matchesA = [];
  const matchesB = [];

  for (const [kgramA, kgramB] of matchedKgrams) {
    if (kgramA && textA.toLowerCase().includes(kgramA.toLowerCase())) {
      matchesA.push(kgramA);
    }
    if (kgramB && textB.toLowerCase().includes(kgramB.toLowerCase())) {
      matchesB.push(kgramB);
    }
  }

  return {
    matchesA: [...new Set(matchesA)].slice(0, 20),
    matchesB: [...new Set(matchesB)].slice(0, 20)
  };
}

/**
 * MAIN COMPARISON FUNCTION
 *
 * Full pipeline:
 *  1. Preprocess both texts
 *  2. Generate k-grams
 *  3. Compute rolling hashes (Rabin-Karp)
 *  4. Compute Jaccard similarity on fingerprint sets
 *  5. Return structured result
 *
 * @param {string} textA      - First document text
 * @param {string} textB      - Second document text
 * @param {Object} options    - Configuration options
 * @returns {Object} Detailed comparison result
 */
function compareDocuments(textA, textB, options = {}) {
  const {
    kgramSize = 5,
    mode = 'word',
    removeStopwords = false,
    isCode = false,
    normalizeVars = false
  } = options;

  // Step 1: Preprocess
  const processedA = isCode
    ? preprocessCode(textA, normalizeVars)
    : preprocessText(textA, removeStopwords);

  const processedB = isCode
    ? preprocessCode(textB, normalizeVars)
    : preprocessText(textB, removeStopwords);

  if (!processedA || !processedB) {
    return {
      similarity: 0,
      severity: getSeverityLevel(0),
      matchedKgrams: [],
      matchingSegments: { matchesA: [], matchesB: [] },
      stats: { kgramsA: 0, kgramsB: 0, sharedHashes: 0 }
    };
  }

  // Step 2: Generate k-grams
  const kgramsA = generateKGrams(processedA, kgramSize, mode);
  const kgramsB = generateKGrams(processedB, kgramSize, mode);

  if (kgramsA.length === 0 || kgramsB.length === 0) {
    return {
      similarity: 0,
      severity: getSeverityLevel(0),
      matchedKgrams: [],
      matchingSegments: { matchesA: [], matchesB: [] },
      stats: { kgramsA: kgramsA.length, kgramsB: kgramsB.length, sharedHashes: 0 }
    };
  }

  // Step 3: Generate fingerprints (Rabin-Karp hashes)
  const fingerprintsA = generateFingerprints(kgramsA);
  const fingerprintsB = generateFingerprints(kgramsB);

  // Step 4: Compute similarity
  const { similarity, matchedKgrams } = computeSimilarity(fingerprintsA, fingerprintsB);

  // Step 5: Find matching text segments for highlighting
  const matchingSegments = findMatchingSegments(processedA, processedB, matchedKgrams);

  return {
    similarity,
    severity: getSeverityLevel(similarity),
    matchedKgrams,
    matchingSegments,
    stats: {
      kgramsA: kgramsA.length,
      kgramsB: kgramsB.length,
      sharedHashes: matchedKgrams.length
    }
  };
}

/**
 * Compare one document against multiple documents
 * Returns pairwise comparison results
 */
function compareOneVsMany(sourceText, targetTexts, options = {}) {
  return targetTexts.map((targetText, idx) => ({
    targetIndex: idx,
    ...compareDocuments(sourceText, targetText, options)
  }));
}

/**
 * Compare all documents against each other (n×n matrix)
 * Returns upper triangle of comparison matrix
 */
function compareAllPairs(texts, options = {}) {
  const results = [];

  for (let i = 0; i < texts.length; i++) {
    for (let j = i + 1; j < texts.length; j++) {
      results.push({
        indexA: i,
        indexB: j,
        ...compareDocuments(texts[i], texts[j], options)
      });
    }
  }

  return results;
}

/**
 * Extract structured sections from a research paper
 * Uses regex-based heuristics to identify common paper sections
 */
function extractResearchSections(text) {
  const sections = {
    title: '',
    abstract: '',
    introduction: '',
    literatureReview: '',
    methodology: '',
    results: '',
    conclusion: '',
    other: ''
  };

  const sectionPatterns = {
    abstract: /\babstract\b/i,
    introduction: /\bintroduction\b/i,
    literatureReview: /\b(literature\s+review|related\s+work|background)\b/i,
    methodology: /\b(methodology|methods?|approach|proposed\s+method)\b/i,
    results: /\b(results?|experiments?|evaluation|findings)\b/i,
    conclusion: /\b(conclusion|concluding\s+remarks|summary)\b/i
  };

  const lines = text.split('\n');
  let currentSection = 'other';
  let sectionTexts = { other: [] };

  for (const line of lines) {
    const trimmed = line.trim();

    // Check if this line is a section header
    let matched = false;
    for (const [section, pattern] of Object.entries(sectionPatterns)) {
      if (trimmed.length < 60 && pattern.test(trimmed)) {
        currentSection = section;
        if (!sectionTexts[section]) sectionTexts[section] = [];
        matched = true;
        break;
      }
    }

    if (!matched && trimmed) {
      if (!sectionTexts[currentSection]) sectionTexts[currentSection] = [];
      sectionTexts[currentSection].push(trimmed);
    }
  }

  // Extract title (usually first non-empty, short line)
  for (const line of lines) {
    if (line.trim() && line.trim().length < 150) {
      sections.title = line.trim();
      break;
    }
  }

  // Assemble sections
  for (const [section, textArr] of Object.entries(sectionTexts)) {
    sections[section] = textArr.join(' ');
  }

  return sections;
}

module.exports = {
  compareDocuments,
  compareAllPairs,
  compareOneVsMany,
  preprocessText,
  preprocessCode,
  generateKGrams,
  generateFingerprints,
  rollingHash,
  computeSimilarity,
  getSeverityLevel,
  findMatchingSegments,
  extractResearchSections,
  winnow
};
