import React, { useState, useEffect } from 'react';
import { Search, ShieldCheck, BookOpen, AlertCircle, Loader2, CheckCircle2, Info, ChevronRight, Database, Cpu, Activity } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Retriever, Document } from './services/Retriever';
import { Generator } from './services/Generator';
import { Verifier, VerificationResult } from './services/Verifier';

export default function App() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [kb, setKb] = useState<Document[]>([]);
  const [answer, setAnswer] = useState<string | null>(null);
  const [evidence, setEvidence] = useState<Document[]>([]);
  const [verification, setVerification] = useState<VerificationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Services
  const apiKey = process.env.GEMINI_API_KEY || '';
  const retriever = new Retriever(apiKey);
  const generator = new Generator(apiKey);
  const verifier = new Verifier(apiKey);

  useEffect(() => {
    fetch('/api/kb')
      .then(res => res.json())
      .then(data => setKb(data))
      .catch(() => setError("Knowledge Base offline."));
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    setAnswer(null);
    setEvidence([]);
    setVerification(null);

    try {
      // 1. Retrieve
      const retrievedDocs = await retriever.retrieve(query, kb);
      setEvidence(retrievedDocs);

      // 2. Generate
      const generatedAnswer = await generator.generate(query, retrievedDocs);
      setAnswer(generatedAnswer);

      // 3. Verify
      const verifyResult = await verifier.verify(generatedAnswer, retrievedDocs);
      setVerification(verifyResult);
    } catch (err: any) {
      setError(err.message || "Pipeline failure.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F1115] text-slate-200 font-sans selection:bg-indigo-500/30">
      {/* Top Navigation */}
      <nav className="border-b border-white/5 bg-[#0F1115]/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
              <ShieldCheck size={20} />
            </div>
            <span className="font-bold tracking-tight text-white">Verifiable RAG <span className="text-indigo-400 font-mono text-[10px] ml-2 px-1.5 py-0.5 bg-indigo-500/10 rounded border border-indigo-500/20">PROTOTYPE v1.0</span></span>
          </div>
          <div className="flex items-center gap-6 text-[10px] font-bold uppercase tracking-widest text-slate-500">
            <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> System Ready</div>
            <div className="flex items-center gap-2"><Database size={12} /> FAISS Index Active</div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-12">
        
        {/* Left Column: Query & Answer */}
        <div className="lg:col-span-7 space-y-8">
          <section>
            <h2 className="text-3xl font-bold text-white mb-2 tracking-tight">Research Query</h2>
            <p className="text-slate-500 mb-8">Input your research question to trigger the verifiable generation pipeline.</p>
            
            <form onSubmit={handleSearch} className="relative group">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-2xl blur opacity-20 group-focus-within:opacity-40 transition duration-500"></div>
              <div className="relative flex items-center">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ask about RAG, hallucinations, or vector search..."
                  className="w-full bg-[#1A1D23] border border-white/10 rounded-2xl px-6 py-5 pr-16 text-lg focus:outline-none focus:border-indigo-500/50 transition-all placeholder:text-slate-600"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="absolute right-3 p-3 bg-indigo-500 text-white rounded-xl hover:bg-indigo-600 transition-all disabled:opacity-50"
                >
                  {loading ? <Loader2 className="animate-spin" size={24} /> : <Search size={24} />}
                </button>
              </div>
            </form>
          </section>

          <AnimatePresence mode="wait">
            {answer && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="bg-[#1A1D23] rounded-3xl p-8 border border-white/5 shadow-2xl">
                  <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-400">
                      <Cpu size={14} />
                      Neural Generation
                    </div>
                    {verification && (
                      <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-bold border ${
                        verification.score > 80 ? 'border-emerald-500/20 text-emerald-400 bg-emerald-500/5' : 'border-amber-500/20 text-amber-400 bg-amber-500/5'
                      }`}>
                        <Activity size={12} />
                        {verification.score}% FAITHFUL
                      </div>
                    )}
                  </div>
                  
                  <div className="prose prose-invert max-w-none text-slate-300 leading-relaxed text-lg">
                    {answer}
                  </div>
                </div>

                {verification && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-indigo-500/5 border border-indigo-500/10 rounded-2xl p-5">
                      <h4 className="text-[10px] font-bold uppercase tracking-widest text-indigo-400 mb-2 flex items-center gap-2">
                        <Info size={14} /> Auditor Reasoning
                      </h4>
                      <p className="text-xs text-slate-400 italic leading-relaxed">
                        {verification.reasoning}
                      </p>
                    </div>
                    <div className="bg-slate-500/5 border border-white/5 rounded-2xl p-5">
                      <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2 flex items-center gap-2">
                        <ShieldCheck size={14} /> Claim Analysis
                      </h4>
                      <div className="space-y-2">
                        {verification.claims.slice(0, 3).map((claim, i) => (
                          <div key={i} className="flex items-center gap-2 text-[10px]">
                            {claim.supported ? <div className="w-1 h-1 rounded-full bg-emerald-500" /> : <div className="w-1 h-1 rounded-full bg-rose-500" />}
                            <span className="truncate opacity-60">{claim.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Column: Evidence Panel */}
        <div className="lg:col-span-5 space-y-6">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
              <BookOpen size={14} /> Evidence Panel
            </h3>
            <span className="text-[10px] text-slate-600 font-mono">{evidence.length} Passages Found</span>
          </div>

          <div className="space-y-4 max-h-[700px] overflow-y-auto pr-2 custom-scrollbar">
            <AnimatePresence>
              {evidence.length > 0 ? (
                evidence.map((doc, i) => (
                  <motion.div
                    key={doc.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="bg-[#1A1D23] rounded-2xl p-5 border border-white/5 hover:border-indigo-500/30 transition-all group"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[9px] font-bold bg-white/5 px-2 py-0.5 rounded text-slate-500">REF: {doc.id}</span>
                      <div className="flex items-center gap-1 text-indigo-400 font-mono text-[10px]">
                        <Activity size={10} />
                        {(doc.score || 0).toFixed(4)}
                      </div>
                    </div>
                    <h4 className="text-sm font-bold text-white mb-2 group-hover:text-indigo-400 transition-colors">{doc.title}</h4>
                    <p className="text-xs text-slate-400 leading-relaxed mb-4 line-clamp-4">
                      {doc.content}
                    </p>
                    <div className="flex items-center justify-between pt-3 border-t border-white/5">
                      <span className="text-[9px] text-slate-600 italic">{doc.source}</span>
                      <button className="text-[9px] font-bold text-indigo-500 flex items-center gap-1 hover:text-indigo-400">
                        View Full <ChevronRight size={10} />
                      </button>
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="h-64 border-2 border-dashed border-white/5 rounded-3xl flex flex-col items-center justify-center text-slate-700">
                  <Database size={32} className="mb-3 opacity-20" />
                  <p className="text-xs font-medium">No active retrieval</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      {error && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-rose-500 text-white px-6 py-3 rounded-full shadow-2xl flex items-center gap-3 text-sm font-bold animate-bounce">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.1); }
      `}</style>
    </div>
  );
}
