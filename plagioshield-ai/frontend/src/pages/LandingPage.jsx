import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Shield, ArrowRight, FileText, BookOpen, Github, Zap, Lock, BarChart2, CheckCircle } from 'lucide-react';

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }
});

const modes = [
  {
    icon: FileText, title: 'Standard Plagiarism', color: 'from-blue-500 to-indigo-600',
    desc: 'Upload any documents — PDF, DOCX, code files — and detect similarity using Rabin-Karp fingerprinting.'
  },
  {
    icon: BookOpen, title: 'Research Papers', color: 'from-violet-500 to-purple-600',
    desc: 'Section-wise originality analysis for academic papers. Detect copied abstracts, methodologies, and more.'
  },
  {
    icon: Github, title: 'GitHub Repositories', color: 'from-emerald-500 to-teal-600',
    desc: 'Compare GitHub repos for code similarity. Catch renamed-variable plagiarism and structural copying.'
  },
];

const features = [
  { icon: Zap, title: 'Rabin-Karp Algorithm', desc: 'Rolling hash + k-gram fingerprinting for O(n) average detection speed' },
  { icon: Lock, title: 'JWT Authentication', desc: 'Secure login with role-based access for Students and Faculty' },
  { icon: BarChart2, title: 'Detailed Reports', desc: 'Downloadable PDF reports with section-wise analysis and charts' },
  { icon: CheckCircle, title: 'Severity Levels', desc: 'Low / Moderate / High / Critical classification with color coding' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary-600 flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-bold text-slate-900">PlagioShield AI</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="btn-secondary">Sign In</Link>
            <Link to="/register" className="btn-primary">Get Started <ArrowRight className="w-4 h-4" /></Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-24 pb-20 text-center">
        <motion.div {...fadeUp(0)}>
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary-50 text-primary-700 text-xs font-semibold border border-primary-100 mb-6">
            <Zap className="w-3 h-3" /> Powered by Rabin-Karp Algorithm
          </span>
        </motion.div>

        <motion.h1 {...fadeUp(0.1)} className="font-display text-5xl md:text-6xl font-bold text-slate-900 leading-tight mb-6">
          Detect Plagiarism with<br />
          <span className="text-primary-600">Algorithmic Precision</span>
        </motion.h1>

        <motion.p {...fadeUp(0.2)} className="text-lg text-slate-500 max-w-2xl mx-auto mb-10">
          Academic-grade plagiarism detection across documents, research papers, and GitHub repositories.
          Built on the Rabin-Karp string matching algorithm with k-gram fingerprinting.
        </motion.p>

        <motion.div {...fadeUp(0.3)} className="flex items-center justify-center gap-4">
          <Link to="/register" className="btn-primary text-base px-7 py-3">
            Start Checking Free <ArrowRight className="w-4 h-4" />
          </Link>
          <Link to="/login" className="btn-secondary text-base px-7 py-3">Sign In</Link>
        </motion.div>
      </section>

      {/* Modes */}
      <section className="max-w-6xl mx-auto px-6 pb-24">
        <motion.h2 {...fadeUp(0)} className="font-display text-3xl font-bold text-slate-900 text-center mb-3">
          Three Powerful Modes
        </motion.h2>
        <motion.p {...fadeUp(0.1)} className="text-slate-500 text-center mb-12">
          Choose the right detection mode for your use case
        </motion.p>
        <div className="grid md:grid-cols-3 gap-6">
          {modes.map((m, i) => (
            <motion.div key={i} {...fadeUp(0.1 * i)}
              className="card p-6 hover:shadow-md transition-shadow group cursor-pointer"
            >
              <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${m.color} flex items-center justify-center mb-4`}>
                <m.icon className="w-5 h-5 text-white" />
              </div>
              <h3 className="font-display font-semibold text-slate-900 mb-2">{m.title}</h3>
              <p className="text-sm text-slate-500 leading-relaxed">{m.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-slate-50 border-y border-slate-100 py-20">
        <div className="max-w-6xl mx-auto px-6">
          <motion.h2 {...fadeUp(0)} className="font-display text-3xl font-bold text-slate-900 text-center mb-12">
            Why PlagioShield?
          </motion.h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f, i) => (
              <motion.div key={i} {...fadeUp(0.1 * i)} className="text-center">
                <div className="w-10 h-10 rounded-2xl bg-white border border-slate-200 flex items-center justify-center mx-auto mb-3 shadow-sm">
                  <f.icon className="w-5 h-5 text-primary-600" />
                </div>
                <h4 className="font-semibold text-slate-800 text-sm mb-1">{f.title}</h4>
                <p className="text-xs text-slate-500 leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-6 py-24 text-center">
        <motion.div {...fadeUp(0)}
          className="bg-gradient-to-br from-primary-600 to-indigo-700 rounded-3xl p-12 text-white"
        >
          <h2 className="font-display text-3xl font-bold mb-4">Ready to detect plagiarism?</h2>
          <p className="text-primary-200 mb-8">Join students, faculty, and researchers using PlagioShield AI</p>
          <Link to="/register" className="inline-flex items-center gap-2 px-7 py-3 bg-white text-primary-700 rounded-xl font-semibold hover:bg-primary-50 transition-colors">
            Create Free Account <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 py-8 text-center text-sm text-slate-400">
        <p>© 2024 PlagioShield AI · Built with Rabin-Karp Algorithm · DAA Project</p>
      </footer>
    </div>
  );
}
