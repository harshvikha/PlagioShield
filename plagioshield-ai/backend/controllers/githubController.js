const axios = require('axios');
const { compareDocuments, compareAllPairs, getSeverityLevel, preprocessCode } = require('../algorithms/rabinKarp');
const CheckResult = require('../models/CheckResult');
const User = require('../models/User');

const IGNORED_DIRS = ['node_modules', '.git', 'dist', 'build', 'vendor', 'target', '__pycache__', '.next', 'coverage'];
const CODE_EXTENSIONS = ['.js', '.ts', '.py', '.java', '.cpp', '.c', '.cs', '.php', '.rb', '.go', '.rs', '.swift', '.kt', '.html', '.css', '.jsx', '.tsx'];

function parseRepoUrl(url) {
  const match = url.match(/github\.com\/([^/]+)\/([^/]+)/);
  if (!match) throw new Error(`Invalid GitHub URL: ${url}`);
  return { owner: match[1], repo: match[2].replace('.git', '') };
}

async function fetchRepoFiles(owner, repo, token) {
  const headers = token ? { Authorization: `token ${token}` } : {};
  const files = [];

  async function fetchTree(treeSha) {
    const url = `https://api.github.com/repos/${owner}/${repo}/git/trees/${treeSha}?recursive=1`;
    const res = await axios.get(url, { headers });
    return res.data.tree || [];
  }

  // Get default branch
  const repoRes = await axios.get(`https://api.github.com/repos/${owner}/${repo}`, { headers });
  const defaultBranch = repoRes.data.default_branch || 'main';

  // Get commit tree
  const branchRes = await axios.get(`https://api.github.com/repos/${owner}/${repo}/branches/${defaultBranch}`, { headers });
  const treeSha = branchRes.data.commit.commit.tree.sha;
  const tree = await fetchTree(treeSha);

  // Filter relevant files
  const codeFiles = tree.filter(item => {
    if (item.type !== 'blob') return false;
    const parts = item.path.split('/');
    const inIgnored = parts.some(p => IGNORED_DIRS.includes(p));
    if (inIgnored) return false;
    const ext = '.' + item.path.split('.').pop().toLowerCase();
    return CODE_EXTENSIONS.includes(ext);
  }).slice(0, 50); // Limit to 50 files

  // Fetch file contents (parallel, batched)
  const batchSize = 10;
  for (let i = 0; i < codeFiles.length; i += batchSize) {
    const batch = codeFiles.slice(i, i + batchSize);
    const contents = await Promise.allSettled(
      batch.map(f =>
        axios.get(`https://api.github.com/repos/${owner}/${repo}/contents/${f.path}`, { headers })
          .then(r => ({
            path: f.path,
            content: Buffer.from(r.data.content, 'base64').toString('utf-8'),
            size: r.data.size
          }))
          .catch(() => null)
      )
    );
    for (const r of contents) {
      if (r.status === 'fulfilled' && r.value) files.push(r.value);
    }
  }

  return files;
}

exports.checkGithub = async (req, res) => {
  try {
    const { repoUrl1, repoUrl2 } = req.body;
    if (!repoUrl1) return res.status(400).json({ success: false, message: 'Please provide at least one GitHub repository URL' });

    const token = process.env.GITHUB_TOKEN;
    const { owner: o1, repo: r1 } = parseRepoUrl(repoUrl1);

    let repo1Files, repo2Files;
    try {
      repo1Files = await fetchRepoFiles(o1, r1, token);
    } catch (e) {
      return res.status(400).json({ success: false, message: `Failed to fetch repo 1: ${e.message}` });
    }

    if (!repo1Files.length) {
      return res.status(400).json({ success: false, message: 'No code files found in repository 1' });
    }

    const options = { kgramSize: 4, isCode: true, normalizeVars: req.body.normalizeVars === 'true' };
    const pairResults = [];
    const matchedFiles = [];

    if (repoUrl2) {
      // Repo vs Repo comparison
      const { owner: o2, repo: r2 } = parseRepoUrl(repoUrl2);
      try {
        repo2Files = await fetchRepoFiles(o2, r2, token);
      } catch (e) {
        return res.status(400).json({ success: false, message: `Failed to fetch repo 2: ${e.message}` });
      }

      // Compare each file in repo1 against best match in repo2
      for (const f1 of repo1Files.slice(0, 20)) {
        let bestSimilarity = 0;
        let bestMatch = null;
        const ext1 = '.' + f1.path.split('.').pop();
        const sameExtFiles = repo2Files.filter(f => f.path.endsWith(ext1));
        const compareTo = sameExtFiles.length > 0 ? sameExtFiles : repo2Files.slice(0, 5);

        for (const f2 of compareTo.slice(0, 10)) {
          const result = compareDocuments(f1.content, f2.content, options);
          if (result.similarity > bestSimilarity) {
            bestSimilarity = result.similarity;
            bestMatch = { file: f2.path, ...result };
          }
        }

        if (bestMatch && bestSimilarity > 10) {
          matchedFiles.push({
            fileA: f1.path, fileB: bestMatch.file,
            similarity: bestSimilarity,
            severity: getSeverityLevel(bestSimilarity),
            matchingSegments: bestMatch.matchingSegments
          });
          pairResults.push({ docA: f1.path, docB: bestMatch.file, similarity: bestSimilarity, severity: getSeverityLevel(bestSimilarity), matchedKgrams: bestMatch.matchedKgrams, matchingSegments: bestMatch.matchingSegments });
        }
      }

    } else {
      // Repo vs uploaded files (if any)
      const texts = repo1Files.map(f => f.content);
      if (texts.length >= 2) {
        const rawPairs = compareAllPairs(texts.slice(0, 20), options);
        for (const pair of rawPairs.slice(0, 30)) {
          if (pair.similarity > 10) {
            matchedFiles.push({
              fileA: repo1Files[pair.indexA].path,
              fileB: repo1Files[pair.indexB].path,
              similarity: pair.similarity,
              severity: pair.severity,
              matchingSegments: pair.matchingSegments
            });
            pairResults.push({ docA: repo1Files[pair.indexA].path, docB: repo1Files[pair.indexB].path, similarity: pair.similarity, severity: pair.severity, matchedKgrams: pair.matchedKgrams, matchingSegments: pair.matchingSegments });
          }
        }
      }
    }

    const highestSimilarity = pairResults.reduce((max, p) => Math.max(max, p.similarity), 0);
    const overallSeverity = getSeverityLevel(highestSimilarity);

    const checkResult = await CheckResult.create({
      user: req.user._id,
      mode: 'github',
      title: `GitHub Check - ${r1}${repoUrl2 ? ` vs ${parseRepoUrl(repoUrl2).repo}` : ''}`,
      documents: repo1Files.slice(0, 10).map(f => ({ name: f.path, size: f.size || 0, type: 'code', wordCount: f.content.split(/\s+/).length })),
      pairResults,
      highestSimilarity,
      overallSeverity: overallSeverity.level,
      repoUrls: [repoUrl1, repoUrl2].filter(Boolean),
      repoSimilarity: highestSimilarity,
      matchedFiles
    });

    await User.findByIdAndUpdate(req.user._id, { $inc: { checksCount: 1 } });

    res.status(201).json({
      success: true,
      data: {
        id: checkResult._id,
        mode: 'github',
        repo1: { owner: o1, name: r1, filesCount: repo1Files.length },
        repo2: repoUrl2 ? { ...parseRepoUrl(repoUrl2), filesCount: repo2Files?.length || 0 } : null,
        matchedFiles: matchedFiles.slice(0, 20),
        pairResults: pairResults.slice(0, 30),
        highestSimilarity,
        overallSeverity,
        createdAt: checkResult.createdAt
      }
    });

  } catch (error) {
    console.error('GitHub check error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
