import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { getStats, getHistory } from '../services/api';
import { Search, Clock, BarChart2, ArrowRight, FileText, BookOpen, Github, AlertTriangle } from 'lucide-react';

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="card p-5 flex items-center gap-4">
      <div className={`w-11 h-11 rounded-2xl ${color} flex items-center justify-center shrink-0`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div>
        <p className="text-2xl font-display font-bold text-slate-900">{value}</p>
        <p className="text-xs text-slate-500 mt-0.5">{label}</p>
      </div>
    </div>
  );
}

const severityClass = (level) => ({
  Low: 'severity-low', Moderate: 'severity-moderate', High: 'severity-high', Critical: 'severity-critical'
}[level] || 'severity-low');

const modeIcon = { standard: FileText, research: BookOpen, github: Github };

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    getStats().then(r => setStats(r.data.data)).catch(() => {});
    getHistory({ limit: 5 }).then(r => setRecent(r.data.data)).catch(() => {});
  }, []);

  return (
    <div>
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Welcome back, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="text-sm text-slate-500 mt-1">Here's an overview of your plagiarism checks.</p>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Search} label="Total Checks" value={stats?.total || 0} color="bg-primary-600" />
        <StatCard icon={FileText} label="Standard" value={stats?.byMode?.standard || 0} color="bg-blue-500" />
        <StatCard icon={BookOpen} label="Research" value={stats?.byMode?.research || 0} color="bg-violet-500" />
        <StatCard icon={Github} label="GitHub" value={stats?.byMode?.github || 0} color="bg-emerald-500" />
      </div>

      {/* Quick actions */}
      <div className="grid md:grid-cols-3 gap-4 mb-8">
        {[
          { icon: FileText, label: 'Standard Check', desc: 'Compare documents', color: 'text-blue-600 bg-blue-50', mode: 'standard' },
          { icon: BookOpen, label: 'Research Check', desc: 'Analyze papers', color: 'text-violet-600 bg-violet-50', mode: 'research' },
          { icon: Github, label: 'GitHub Check', desc: 'Compare repos', color: 'text-emerald-600 bg-emerald-50', mode: 'github' },
        ].map((item, i) => (
          <Link key={i} to={`/check?mode=${item.mode}`}
            className="card p-5 flex items-center gap-4 hover:shadow-md transition-all group"
          >
            <div className={`w-10 h-10 rounded-xl ${item.color} flex items-center justify-center`}>
              <item.icon className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-sm text-slate-800">{item.label}</p>
              <p className="text-xs text-slate-400">{item.desc}</p>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-primary-500 transition-colors" />
          </Link>
        ))}
      </div>

      {/* Recent checks */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display font-semibold text-slate-900">Recent Checks</h2>
          <Link to="/history" className="text-xs text-primary-600 font-medium hover:underline flex items-center gap-1">
            View all <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {recent.length === 0 ? (
          <div className="text-center py-10 text-slate-400">
            <Search className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No checks yet. Start your first plagiarism check!</p>
            <Link to="/check" className="btn-primary mt-4 inline-flex">New Check</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {recent.map(item => {
              const Icon = modeIcon[item.mode] || FileText;
              return (
                <Link key={item._id} to={`/result/${item._id}`}
                  className="flex items-center gap-4 p-3 rounded-xl hover:bg-slate-50 transition-colors group"
                >
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                    <Icon className="w-4 h-4 text-slate-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{item.title}</p>
                    <p className="text-xs text-slate-400">{new Date(item.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${severityClass(item.overallSeverity)}`}>
                      {item.overallSeverity}
                    </span>
                    <span className="text-sm font-semibold text-slate-700">{item.highestSimilarity?.toFixed(1)}%</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
