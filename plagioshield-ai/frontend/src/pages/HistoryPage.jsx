import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { getHistory, deleteCheck } from '../services/api';
import { FileText, BookOpen, Github, Trash2, ChevronRight, Search, Loader2 } from 'lucide-react';
import SeverityBadge from '../components/SeverityBadge';
import SimilarityBar from '../components/SimilarityBar';
import toast from 'react-hot-toast';

const modeIcon = { standard: FileText, research: BookOpen, github: Github };
const modeColor = { standard: 'text-blue-500', research: 'text-violet-500', github: 'text-emerald-500' };

export default function HistoryPage() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});

  const load = async (p = 1, m = '') => {
    setLoading(true);
    try {
      const params = { page: p, limit: 10 };
      if (m) params.mode = m;
      const res = await getHistory(params);
      setResults(res.data.data);
      setPagination(res.data.pagination);
    } catch { toast.error('Failed to load history'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(page, filter); }, [page, filter]);

  const handleDelete = async (id, e) => {
    e.preventDefault(); e.stopPropagation();
    if (!confirm('Delete this check result?')) return;
    try {
      await deleteCheck(id);
      setResults(r => r.filter(x => x._id !== id));
      toast.success('Deleted');
    } catch { toast.error('Delete failed'); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Check History</h1>
          <p className="text-sm text-slate-500 mt-1">All your past plagiarism checks</p>
        </div>
        <Link to="/check" className="btn-primary">New Check</Link>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-5">
        {['', 'standard', 'research', 'github'].map(m => (
          <button key={m} onClick={() => { setFilter(m); setPage(1); }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-medium capitalize transition-all ${
              filter === m ? 'bg-primary-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'
            }`}
          >
            {m || 'All'}
          </button>
        ))}
      </div>

      <div className="card">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-primary-400" />
          </div>
        ) : results.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            <Search className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No checks found.</p>
          </div>
        ) : (
          <div>
            {results.map((item, i) => {
              const Icon = modeIcon[item.mode] || FileText;
              const colorClass = modeColor[item.mode] || 'text-slate-500';
              return (
                <motion.div key={item._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}>
                  <Link to={`/result/${item._id}`}
                    className="flex items-center gap-4 px-5 py-4 border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors group"
                  >
                    <div className={`w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0`}>
                      <Icon className={`w-4 h-4 ${colorClass}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">{item.title}</p>
                      <p className="text-xs text-slate-400">{new Date(item.createdAt).toLocaleString()} · {item.documents?.length || 0} docs</p>
                    </div>
                    <div className="w-28 shrink-0 hidden sm:block">
                      <SimilarityBar value={item.highestSimilarity} />
                    </div>
                    <SeverityBadge level={item.overallSeverity} />
                    <button onClick={(e) => handleDelete(item._id, e)}
                      className="text-slate-300 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 ml-1">
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-primary-400 transition-colors" />
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="flex justify-center gap-2 p-4 border-t border-slate-100">
            {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
              <button key={p} onClick={() => setPage(p)}
                className={`w-8 h-8 rounded-lg text-xs font-medium transition-all ${
                  page === p ? 'bg-primary-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
