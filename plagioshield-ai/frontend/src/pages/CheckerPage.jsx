import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, BookOpen, Github, Upload, AlertCircle, Loader2, Settings, ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';
import DropZone from '../components/DropZone';
import { checkStandard, checkResearch, checkGithub } from '../services/api';

const MODES = [
  {
    id: 'standard', icon: FileText, label: 'Standard Plagiarism',
    desc: 'Compare multiple documents for similarity', color: 'text-blue-600 bg-blue-50 border-blue-200'
  },
  {
    id: 'research', icon: BookOpen, label: 'Research Paper',
    desc: 'Section-wise originality analysis for academic papers', color: 'text-violet-600 bg-violet-50 border-violet-200'
  },
  {
    id: 'github', icon: Github, label: 'GitHub Repository',
    desc: 'Compare repositories for code similarity', color: 'text-emerald-600 bg-emerald-50 border-emerald-200'
  },
];

export default function CheckerPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [mode, setMode] = useState(params.get('mode') || 'standard');
  const [files, setFiles] = useState([]);
  const [repoUrl1, setRepoUrl1] = useState('');
  const [repoUrl2, setRepoUrl2] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [opts, setOpts] = useState({ kgramSize: 5, removeStopwords: false, normalizeVars: false });

  useEffect(() => {
    setFiles([]);
    setRepoUrl1(''); setRepoUrl2('');
  }, [mode]);

  const handleCheck = async (e) => {
    e.preventDefault();
    setLoading(true); setProgress(0);

    try {
      let res;
      if (mode === 'standard') {
        if (files.length < 2) { toast.error('Upload at least 2 documents'); setLoading(false); return; }
        const fd = new FormData();
        files.forEach(f => fd.append('files', f));
        Object.entries(opts).forEach(([k, v]) => fd.append(k, String(v)));
        res = await checkStandard(fd, setProgress);

      } else if (mode === 'research') {
        if (files.length < 1) { toast.error('Upload at least 1 research paper'); setLoading(false); return; }
        const fd = new FormData();
        files.forEach(f => fd.append('files', f));
        res = await checkResearch(fd, setProgress);

      } else {
        if (!repoUrl1) { toast.error('Enter a GitHub repository URL'); setLoading(false); return; }
        res = await checkGithub({ repoUrl1, repoUrl2: repoUrl2 || undefined, normalizeVars: opts.normalizeVars });
      }

      toast.success('Analysis complete!');
      navigate(`/result/${res.data.data.id}`);

    } catch (err) {
      toast.error(err.response?.data?.message || 'Analysis failed');
    } finally {
      setLoading(false); setProgress(0);
    }
  };

  const currentMode = MODES.find(m => m.id === mode);

  return (
    <div className="max-w-3xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <h1 className="font-display text-2xl font-bold text-slate-900">New Plagiarism Check</h1>
        <p className="text-sm text-slate-500 mt-1">Select a mode and upload your content for analysis.</p>
      </motion.div>

      {/* Mode selector */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {MODES.map(m => (
          <button key={m.id} onClick={() => setMode(m.id)}
            className={`p-4 rounded-2xl border-2 text-left transition-all duration-200 ${
              mode === m.id ? 'border-primary-500 bg-primary-50' : 'border-slate-100 bg-white hover:border-slate-200'
            }`}
          >
            <div className={`w-9 h-9 rounded-xl ${m.color} border flex items-center justify-center mb-3`}>
              <m.icon className="w-4 h-4" />
            </div>
            <p className="font-semibold text-xs text-slate-800 leading-snug">{m.label}</p>
            <p className="text-xs text-slate-400 mt-1 leading-snug hidden sm:block">{m.desc}</p>
          </button>
        ))}
      </div>

      {/* Form */}
      <form onSubmit={handleCheck} className="card p-6 space-y-5">
        <AnimatePresence mode="wait">
          <motion.div key={mode} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>

            {(mode === 'standard' || mode === 'research') && (
              <DropZone
                files={files} setFiles={setFiles}
                maxFiles={mode === 'standard' ? 20 : 10}
                label={mode === 'research'
                  ? 'Drop research papers (PDF or DOCX)'
                  : 'Drop documents to compare (2 or more)'}
              />
            )}

            {mode === 'github' && (
              <div className="space-y-4">
                <div>
                  <label className="label">Repository URL 1 <span className="text-red-400">*</span></label>
                  <input
                    className="input font-mono text-sm"
                    placeholder="https://github.com/username/repo1"
                    value={repoUrl1}
                    onChange={e => setRepoUrl1(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Repository URL 2 <span className="text-slate-400">(optional)</span></label>
                  <input
                    className="input font-mono text-sm"
                    placeholder="https://github.com/username/repo2"
                    value={repoUrl2}
                    onChange={e => setRepoUrl2(e.target.value)}
                  />
                  <p className="text-xs text-slate-400 mt-1.5">
                    Leave empty to compare files within the same repository.
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Advanced options */}
        <div className="border-t border-slate-100 pt-4">
          <button type="button" onClick={() => setShowAdvanced(p => !p)}
            className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 transition-colors"
          >
            <Settings className="w-3.5 h-3.5" />
            Advanced Options
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
          </button>

          <AnimatePresence>
            {showAdvanced && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="pt-4 grid grid-cols-2 gap-4">
                  {mode !== 'github' && (
                    <div>
                      <label className="label">K-Gram Size</label>
                      <select className="input" value={opts.kgramSize} onChange={e => setOpts(p => ({ ...p, kgramSize: +e.target.value }))}>
                        <option value={3}>3 (sensitive)</option>
                        <option value={5}>5 (balanced)</option>
                        <option value={8}>8 (strict)</option>
                      </select>
                    </div>
                  )}
                  {mode !== 'github' && (
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input type="checkbox" className="rounded" checked={opts.removeStopwords}
                        onChange={e => setOpts(p => ({ ...p, removeStopwords: e.target.checked }))} />
                      <div>
                        <p className="text-sm font-medium text-slate-700">Remove Stopwords</p>
                        <p className="text-xs text-slate-400">Ignore common words (the, a, is...)</p>
                      </div>
                    </label>
                  )}
                  {(mode === 'standard' || mode === 'github') && (
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input type="checkbox" className="rounded" checked={opts.normalizeVars}
                        onChange={e => setOpts(p => ({ ...p, normalizeVars: e.target.checked }))} />
                      <div>
                        <p className="text-sm font-medium text-slate-700">Normalize Variables</p>
                        <p className="text-xs text-slate-400">Detect renamed-variable plagiarism</p>
                      </div>
                    </label>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Progress */}
        {loading && progress > 0 && (
          <div>
            <div className="flex justify-between text-xs text-slate-500 mb-1">
              <span>Uploading files...</span><span>{progress}%</span>
            </div>
            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-primary-500 rounded-full transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-3">
          {loading ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing...</>
          ) : (
            <><Upload className="w-4 h-4" /> Run Plagiarism Check</>
          )}
        </button>

        {mode === 'github' && (
          <div className="flex items-start gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-xl p-3">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>GitHub API has rate limits. Add a <code className="font-mono bg-amber-100 px-1 rounded">GITHUB_TOKEN</code> in backend <code className="font-mono bg-amber-100 px-1 rounded">.env</code> for higher limits.</span>
          </div>
        )}
      </form>
    </div>
  );
}
