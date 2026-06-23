import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { getCheckById, downloadReport } from '../services/api';
import { ArrowLeft, Download, FileText, BookOpen, Github, Loader2, AlertTriangle } from 'lucide-react';
import SeverityBadge from '../components/SeverityBadge';
import SimilarityBar from '../components/SimilarityBar';
import toast from 'react-hot-toast';
import { RadialBarChart, RadialBar, ResponsiveContainer, Tooltip } from 'recharts';

function SectionScore({ label, similarity }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-slate-500 w-32 shrink-0 capitalize">{label.replace(/([A-Z])/g, ' $1')}</span>
      <SimilarityBar value={similarity} />
    </div>
  );
}

function MatchViewer({ pair }) {
  if (!pair) return null;
  const { matchingSegments = {}, matchedKgrams = [] } = pair;

  return (
    <div className="grid md:grid-cols-2 gap-4 mt-4">
      {[
        { label: pair.docA, matches: matchingSegments.matchesA },
        { label: pair.docB, matches: matchingSegments.matchesB },
      ].map((side, i) => (
        <div key={i} className="bg-slate-50 rounded-xl p-4 border border-slate-100">
          <p className="text-xs font-semibold text-slate-600 mb-3 truncate">{side.label}</p>
          {side.matches?.length > 0 ? (
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {side.matches.map((seg, j) => (
                <div key={j} className="text-xs bg-yellow-50 border border-yellow-200 text-yellow-900 px-2.5 py-1.5 rounded-lg font-mono leading-relaxed">
                  {seg}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">No specific segments highlighted</p>
          )}
        </div>
      ))}
    </div>
  );
}

export default function ResultPage() {
  const { id } = useParams();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedPair, setSelectedPair] = useState(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    getCheckById(id)
      .then(r => { setResult(r.data.data); if (r.data.data.pairResults?.[0]) setSelectedPair(r.data.data.pairResults[0]); })
      .catch(() => toast.error('Failed to load result'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const res = await downloadReport(id);
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a'); a.href = url; a.download = `PlagioShield_Report_${id}.pdf`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('Report downloaded!');
    } catch { toast.error('Download failed'); }
    finally { setDownloading(false); }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
    </div>
  );

  if (!result) return (
    <div className="text-center py-20">
      <AlertTriangle className="w-10 h-10 mx-auto text-amber-400 mb-3" />
      <p className="text-slate-600">Result not found.</p>
      <Link to="/history" className="btn-primary mt-4 inline-flex">Go to History</Link>
    </div>
  );

  const { pairResults = [], sectionResults, overallSeverity, highestSimilarity, overallOriginality, mode, documents = [], matchedFiles = [], repoUrls = [] } = result;
  const gaugeData = [{ name: 'Similarity', value: highestSimilarity, fill: highestSimilarity <= 25 ? '#22c55e' : highestSimilarity <= 50 ? '#f59e0b' : highestSimilarity <= 75 ? '#f97316' : '#ef4444' }];

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link to="/history" className="btn-secondary px-3 py-2"><ArrowLeft className="w-4 h-4" /></Link>
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">{result.title}</h1>
            <p className="text-xs text-slate-400">{new Date(result.createdAt).toLocaleString()}</p>
          </div>
        </div>
        <button onClick={handleDownload} disabled={downloading} className="btn-primary">
          {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          Download Report
        </button>
      </div>

      {/* Overview cards */}
      <div className="grid md:grid-cols-3 gap-4 mb-6">
        {/* Gauge */}
        <div className="card p-5 flex flex-col items-center justify-center">
          <p className="text-xs font-semibold text-slate-500 mb-2">Highest Similarity</p>
          <div className="w-32 h-32">
            <ResponsiveContainer>
              <RadialBarChart cx="50%" cy="50%" innerRadius="60%" outerRadius="100%" data={gaugeData} startAngle={180} endAngle={0}>
                <RadialBar dataKey="value" cornerRadius={4} background={{ fill: '#f1f5f9' }} />
              </RadialBarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-3xl font-display font-bold mt-1" style={{ color: gaugeData[0].fill }}>{highestSimilarity?.toFixed(1)}%</p>
          <SeverityBadge level={overallSeverity} size="lg" />
        </div>

        <div className="card p-5 space-y-4">
          <p className="text-xs font-semibold text-slate-500">Summary</p>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-500">Mode</span><span className="font-medium capitalize">{mode}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Documents</span><span className="font-medium">{documents.length}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Pairs Checked</span><span className="font-medium">{pairResults.length}</span></div>
            {overallOriginality != null && (
              <div className="flex justify-between"><span className="text-slate-500">Originality</span><span className="font-medium text-green-600">{overallOriginality?.toFixed(1)}%</span></div>
            )}
            {repoUrls.length > 0 && <div className="flex justify-between"><span className="text-slate-500">Repos</span><span className="font-medium text-xs truncate max-w-[140px]">{repoUrls.length}</span></div>}
          </div>
        </div>

        {/* Section scores (research mode) */}
        {sectionResults && Object.keys(sectionResults).length > 0 ? (
          <div className="card p-5">
            <p className="text-xs font-semibold text-slate-500 mb-3">Section Scores</p>
            <div className="space-y-2">
              {Object.entries(sectionResults).map(([section, data]) =>
                data?.similarity != null && <SectionScore key={section} label={section} similarity={data.similarity} />
              )}
            </div>
          </div>
        ) : (
          <div className="card p-5">
            <p className="text-xs font-semibold text-slate-500 mb-3">Documents Checked</p>
            <div className="space-y-2">
              {documents.slice(0, 6).map((doc, i) => (
                <div key={i} className="flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-xs text-slate-600 truncate flex-1">{doc.name}</span>
                  <span className="text-xs text-slate-400">{doc.wordCount?.toLocaleString()} words</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Pair Results */}
      <div className="card p-6">
        <h2 className="font-display font-semibold text-slate-900 mb-5">
          {mode === 'github' ? 'Matched Files' : 'Pairwise Comparison'}
        </h2>

        {pairResults.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-8">No significant matches found.</p>
        ) : (
          <div className="space-y-3">
            {pairResults.map((pair, i) => (
              <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }}>
                <button onClick={() => setSelectedPair(selectedPair === pair ? null : pair)}
                  className={`w-full text-left p-4 rounded-xl border transition-all ${selectedPair === pair ? 'border-primary-200 bg-primary-50' : 'border-slate-100 hover:border-slate-200 bg-white'}`}
                >
                  <div className="flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">{pair.docA}</p>
                      <p className="text-xs text-slate-400 truncate">vs {pair.docB}</p>
                    </div>
                    <SeverityBadge level={pair.severity?.level} />
                    <div className="w-32 shrink-0">
                      <SimilarityBar value={pair.similarity} />
                    </div>
                  </div>
                </button>

                {selectedPair === pair && <MatchViewer pair={pair} />}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
