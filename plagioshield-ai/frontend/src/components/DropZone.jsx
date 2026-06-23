import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, X, FileText, File } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const ACCEPT = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'text/plain': ['.txt'],
  'text/html': ['.html'],
  'text/css': ['.css'],
  'application/javascript': ['.js', '.ts'],
  'text/x-python': ['.py'],
  'text/x-java': ['.java'],
  'text/x-c': ['.c', '.cpp'],
};

function fileIcon(name) {
  const ext = name.split('.').pop().toLowerCase();
  const codeExts = ['js', 'ts', 'py', 'java', 'cpp', 'c', 'html', 'css', 'go', 'rb'];
  return codeExts.includes(ext) ? FileText : File;
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

export default function DropZone({ files, setFiles, maxFiles = 20, label = 'Drop documents here' }) {
  const onDrop = useCallback(accepted => {
    setFiles(prev => {
      const existingNames = new Set(prev.map(f => f.name));
      const newFiles = accepted.filter(f => !existingNames.has(f.name));
      return [...prev, ...newFiles].slice(0, maxFiles);
    });
  }, [setFiles, maxFiles]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: ACCEPT, maxFiles, maxSize: 10 * 1024 * 1024
  });

  const removeFile = (name) => setFiles(prev => prev.filter(f => f.name !== name));

  return (
    <div>
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200 ${
          isDragActive ? 'border-primary-500 bg-primary-50' : 'border-slate-200 hover:border-primary-300 hover:bg-slate-50'
        }`}
      >
        <input {...getInputProps()} />
        <Upload className={`w-8 h-8 mx-auto mb-3 transition-colors ${isDragActive ? 'text-primary-500' : 'text-slate-300'}`} />
        <p className="text-sm font-medium text-slate-700">{isDragActive ? 'Release to upload' : label}</p>
        <p className="text-xs text-slate-400 mt-1">PDF, DOCX, TXT, JS, PY, JAVA, CPP, HTML, CSS · Max 10MB each</p>
        <button type="button" className="btn-secondary mt-4 text-xs px-4 py-1.5">Browse Files</button>
      </div>

      {files.length > 0 && (
        <div className="mt-3 space-y-2">
          <p className="text-xs text-slate-500 font-medium">{files.length} file{files.length > 1 ? 's' : ''} selected</p>
          <AnimatePresence>
            {files.map(file => {
              const Icon = fileIcon(file.name);
              return (
                <motion.div key={file.name}
                  initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}
                  className="flex items-center gap-3 px-3 py-2 bg-slate-50 rounded-xl border border-slate-100"
                >
                  <Icon className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="text-xs text-slate-700 flex-1 truncate">{file.name}</span>
                  <span className="text-xs text-slate-400 shrink-0">{formatSize(file.size)}</span>
                  <button type="button" onClick={() => removeFile(file.name)}
                    className="text-slate-300 hover:text-red-400 transition-colors shrink-0">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
