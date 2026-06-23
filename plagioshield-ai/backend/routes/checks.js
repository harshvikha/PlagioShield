const express = require('express');
const path = require('path');
const multer = require('multer');
const fs = require('fs');
const pdfParse = require('pdf-parse');
const cors = require('cors');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend
app.use(express.static(path.join(__dirname, '../frontend/dist')));

// ===== FILE UPLOAD SETUP =====
const upload = multer({ dest: 'uploads/' });

// ===== RABIN-KARP SIMILARITY =====
function rabinKarpSimilarity(textA, textB, k = 3) {
  const normalize = (text) =>
    text.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(Boolean);

  const wordsA = normalize(textA);
  const wordsB = normalize(textB);

  if (!wordsA.length || !wordsB.length) {
    return { similarity: 0, matches: [] };
  }

  const kgrams = (words, k) => {
    const set = new Set();
    for (let i = 0; i <= words.length - k; i++) {
      set.add(words.slice(i, i + k).join(' '));
    }
    return set;
  };

  const kA = kgrams(wordsA, k);
  const kB = kgrams(wordsB, k);

  let match = 0;
  kA.forEach(g => {
    if (kB.has(g)) match++;
  });

  const similarity = Math.round((match / Math.max(kA.size, kB.size)) * 100);

  return {
    similarity,
    matches: [...kA].filter(g => kB.has(g))
  };
}

// ===== STANDARD TEXT MODE =====
app.post('/api/standard', (req, res) => {
  const { textA, textB } = req.body;

  if (!textA || !textB) {
    return res.status(400).json({ error: 'Both texts required' });
  }

  const result = rabinKarpSimilarity(textA, textB);
  res.json(result);
});

// ===== RESEARCH (PDF MODE) =====
app.post('/api/research', upload.array('files', 2), async (req, res) => {
  try {
    const files = req.files;

    if (!files || files.length < 2) {
      return res.status(400).json({ error: 'Upload 2 PDFs' });
    }

    const texts = [];

    for (let file of files) {
      const dataBuffer = fs.readFileSync(file.path);
      const data = await pdfParse(dataBuffer);
      texts.push(data.text);
    }

    const result = rabinKarpSimilarity(texts[0], texts[1]);

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'PDF processing failed' });
  }
});

// ===== GITHUB MODE (BASIC) =====
app.post('/api/github', async (req, res) => {
  const { urlA, urlB } = req.body;

  if (!urlA || !urlB) {
    return res.status(400).json({ error: 'Both repo URLs required' });
  }

  // simple placeholder logic
  const fakeTextA = urlA;
  const fakeTextB = urlB;

  const result = rabinKarpSimilarity(fakeTextA, fakeTextB);

  res.json(result);
});

// ===== FRONTEND ROUTE =====
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
});

// ===== START SERVER =====
app.listen(PORT, () => {
  console.log(`🔥 PlagioShield running on http://localhost:${PORT}`);
});