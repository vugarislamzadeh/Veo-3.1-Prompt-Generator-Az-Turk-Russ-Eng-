import React, { useState, useEffect, useRef } from 'react';
import { generateVeoPrompt } from './services/geminiService';
import { ModelVersion, VeoPromptResult, PromptHistoryItem } from './types';
import { 
  Clapperboard, 
  Zap, 
  Settings2, 
  Wand2, 
  Copy, 
  CheckCircle2, 
  History, 
  Trash2,
  Video,
  Camera,
  Sun,
  Activity,
  AlertCircle,
  Image as ImageIcon,
  Upload,
  X,
  Plus
} from 'lucide-react';

// --- Icons wrapper for cleaner usage ---
const Icons = {
  Clapperboard, Zap, Settings2, Wand2, Copy, CheckCircle2, History, Trash2, Video, Camera, Sun, Activity, AlertCircle, Image: ImageIcon, Upload, X, Plus
};

const App: React.FC = () => {
  const [input, setInput] = useState('');
  const [modelVersion, setModelVersion] = useState<ModelVersion>(ModelVersion.STANDARD);
  const [startFrame, setStartFrame] = useState<string | null>(null);
  const [endFrame, setEndFrame] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VeoPromptResult | null>(null);
  const [history, setHistory] = useState<PromptHistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Load history on mount
  useEffect(() => {
    const saved = localStorage.getItem('veo_history');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  const handleGenerate = async () => {
    if (!input.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await generateVeoPrompt(input, modelVersion, { startFrame, endFrame });
      setResult(data);

      const newItem: PromptHistoryItem = {
        id: crypto.randomUUID(),
        originalInput: input,
        modelVersion,
        result: data,
        timestamp: Date.now()
      };

      const newHistory = [newItem, ...history].slice(0, 10); // Keep last 10
      setHistory(newHistory);
      localStorage.setItem('veo_history', JSON.stringify(newHistory));
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred while generating the prompt.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!result) return;
    navigator.clipboard.writeText(JSON.stringify(result, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const loadFromHistory = (item: PromptHistoryItem) => {
    setInput(item.originalInput);
    setModelVersion(item.modelVersion);
    setResult(item.result);
    // Note: We don't restore images from history to avoid complexity/storage limits
    setStartFrame(null);
    setEndFrame(null);
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('veo_history');
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, isStart: boolean) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size (e.g., max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError("Image size too large. Max 5MB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      if (isStart) setStartFrame(result);
      else setEndFrame(result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="min-h-screen text-slate-200 p-4 md:p-8 max-w-7xl mx-auto flex flex-col gap-8">
      
      {/* Header */}
      <header className="flex flex-col gap-2 border-b border-slate-800 pb-6">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-br from-blue-600 to-purple-600 p-2.5 rounded-xl shadow-lg shadow-blue-900/20">
            <Icons.Clapperboard className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
              Veo 3.1 Prompt Generator
            </h1>
            <p className="text-slate-500 text-sm font-medium tracking-wide">
              by Vugar Islamzadeh
            </p>
          </div>
        </div>
        <p className="text-slate-400 max-w-2xl mt-2">
          Transform your raw ideas into engineering-grade JSON prompts optimized for Google's Veo 3.1 video generation model. Supports Russian, Azerbaijani, Turkish, and English inputs.
        </p>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Input */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          
          <div className="bg-veo-card rounded-2xl p-6 border border-slate-700/50 shadow-xl transition-all duration-300">
            <div className="flex justify-between items-center mb-4">
              <label className="text-sm font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <Icons.Settings2 className="w-4 h-4 text-blue-400" />
                Configuration
              </label>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mb-6">
              <button
                onClick={() => setModelVersion(ModelVersion.STANDARD)}
                className={`flex items-center justify-center gap-2 p-3 rounded-lg border transition-all duration-200 ${
                  modelVersion === ModelVersion.STANDARD
                    ? 'bg-blue-600/20 border-blue-500 text-blue-100 shadow-[0_0_15px_rgba(59,130,246,0.2)]'
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'
                }`}
              >
                <Icons.Video className="w-4 h-4" />
                <span className="font-medium">Standard</span>
              </button>
              <button
                onClick={() => setModelVersion(ModelVersion.FAST)}
                className={`flex items-center justify-center gap-2 p-3 rounded-lg border transition-all duration-200 ${
                  modelVersion === ModelVersion.FAST
                    ? 'bg-purple-600/20 border-purple-500 text-purple-100 shadow-[0_0_15px_rgba(147,51,234,0.2)]'
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'
                }`}
              >
                <Icons.Zap className="w-4 h-4" />
                <span className="font-medium">Fast</span>
              </button>
            </div>

            {/* Image Uploads for FAST model */}
            {modelVersion === ModelVersion.FAST && (
              <div className="mb-6 grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-4 duration-300">
                {/* Start Frame */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Icons.Image className="w-3 h-3 text-purple-400" /> Start Frame
                  </label>
                  <div className="relative group">
                    {startFrame ? (
                      <div className="relative rounded-lg overflow-hidden border border-slate-600 h-24 bg-black/50">
                        <img src={startFrame} alt="Start" className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                        <button 
                          onClick={() => setStartFrame(null)}
                          className="absolute top-1 right-1 bg-black/60 text-white p-1 rounded-full hover:bg-red-500/80 transition-colors"
                        >
                          <Icons.X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center h-24 border border-dashed border-slate-700 rounded-lg hover:border-purple-500 hover:bg-slate-800/50 cursor-pointer transition-all text-slate-500 hover:text-purple-300">
                        <Icons.Upload className="w-5 h-5 mb-1" />
                        <span className="text-[10px] font-medium">Upload Image</span>
                        <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, true)} className="hidden" />
                      </label>
                    )}
                  </div>
                </div>

                {/* End Frame */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Icons.Image className="w-3 h-3 text-purple-400" /> Last Frame
                  </label>
                  <div className="relative group">
                    {endFrame ? (
                      <div className="relative rounded-lg overflow-hidden border border-slate-600 h-24 bg-black/50">
                        <img src={endFrame} alt="End" className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                        <button 
                          onClick={() => setEndFrame(null)}
                          className="absolute top-1 right-1 bg-black/60 text-white p-1 rounded-full hover:bg-red-500/80 transition-colors"
                        >
                          <Icons.X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center h-24 border border-dashed border-slate-700 rounded-lg hover:border-purple-500 hover:bg-slate-800/50 cursor-pointer transition-all text-slate-500 hover:text-purple-300">
                        <Icons.Upload className="w-5 h-5 mb-1" />
                        <span className="text-[10px] font-medium">Upload Image</span>
                        <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, false)} className="hidden" />
                      </label>
                    )}
                  </div>
                </div>
              </div>
            )}

            <label className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-3 block">
              Your Vision
            </label>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Describe your scene here... (e.g., A cyberpunk samurai freezing in mid-air, neon rain, Matrix style)"
              className="w-full h-40 bg-slate-900/50 border border-slate-700 rounded-xl p-4 text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all resize-none text-base leading-relaxed"
            />
            
            <button
              onClick={handleGenerate}
              disabled={loading || !input.trim()}
              className="w-full mt-6 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:from-slate-700 disabled:to-slate-800 disabled:text-slate-500 text-white font-bold py-4 rounded-xl shadow-lg transition-all duration-200 flex items-center justify-center gap-2 group"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Processing Logic...
                </>
              ) : (
                <>
                  <Icons.Wand2 className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                  Generate Prompt Structure
                </>
              )}
            </button>
          </div>

          {/* History Section */}
          <div className="bg-veo-card rounded-2xl p-6 border border-slate-700/50">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <Icons.History className="w-4 h-4 text-purple-400" />
                Recent History
              </h3>
              {history.length > 0 && (
                <button onClick={clearHistory} className="text-xs text-slate-500 hover:text-red-400 transition-colors flex items-center gap-1">
                  <Icons.Trash2 className="w-3 h-3" /> Clear
                </button>
              )}
            </div>
            
            <div className="space-y-3">
              {history.length === 0 ? (
                <p className="text-slate-600 text-sm italic">No prompts generated yet.</p>
              ) : (
                history.map((item) => (
                  <div 
                    key={item.id} 
                    onClick={() => loadFromHistory(item)}
                    className="p-3 bg-slate-800/50 rounded-lg hover:bg-slate-700/50 cursor-pointer border border-transparent hover:border-slate-600 transition-all group"
                  >
                    <div className="flex justify-between items-start mb-1">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider ${
                        item.modelVersion === ModelVersion.FAST ? 'bg-purple-900/40 text-purple-300' : 'bg-blue-900/40 text-blue-300'
                      }`}>
                        {item.modelVersion}
                      </span>
                      <span className="text-[10px] text-slate-500">{new Date(item.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <p className="text-slate-400 text-sm line-clamp-2 group-hover:text-slate-200 transition-colors">
                      {item.originalInput}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Output */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {error && (
            <div className="bg-red-900/20 border border-red-500/50 rounded-xl p-4 flex items-start gap-3 text-red-200">
              <Icons.AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-sm">Generation Failed</h4>
                <p className="text-sm opacity-90">{error}</p>
              </div>
            </div>
          )}

          {!result && !loading && !error && (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-slate-600 bg-slate-900/20 border-2 border-dashed border-slate-800 rounded-3xl">
              <Icons.Clapperboard className="w-16 h-16 mb-4 opacity-20" />
              <p className="text-lg font-medium">Ready to create</p>
              <p className="text-sm">Enter your idea and select a model to begin.</p>
            </div>
          )}

          {loading && (
             <div className="h-full min-h-[400px] flex flex-col items-center justify-center gap-6 bg-slate-900/20 border border-slate-800 rounded-3xl animate-pulse">
                <div className="w-24 h-24 relative">
                  <div className="absolute inset-0 border-4 border-blue-500/30 rounded-full"></div>
                  <div className="absolute inset-0 border-4 border-t-blue-500 rounded-full animate-spin"></div>
                  <Icons.Zap className="absolute inset-0 m-auto text-blue-400 w-8 h-8 animate-pulse" />
                </div>
                <div className="text-center space-y-2">
                  <p className="text-slate-300 font-medium text-lg">Thinking...</p>
                  <p className="text-slate-500 text-sm">Engineering perfect cinematography details</p>
                </div>
             </div>
          )}

          {result && !loading && (
            <>
              {/* Visual Preview of the Structure */}
              <div className="bg-veo-card rounded-2xl border border-slate-700/50 shadow-2xl overflow-hidden">
                <div className="bg-slate-900/80 p-4 border-b border-slate-800 flex justify-between items-center backdrop-blur-sm sticky top-0 z-10">
                  <h2 className="font-bold text-slate-200 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>
                    Generated JSON Output
                  </h2>
                  <button 
                    onClick={handleCopy}
                    className="flex items-center gap-2 bg-slate-800 hover:bg-blue-600 text-slate-300 hover:text-white px-3 py-1.5 rounded-lg text-sm transition-all border border-slate-700 hover:border-blue-500"
                  >
                    {copied ? <Icons.CheckCircle2 className="w-4 h-4" /> : <Icons.Copy className="w-4 h-4" />}
                    {copied ? 'Copied' : 'Copy JSON'}
                  </button>
                </div>
                
                {/* Visual Cards Layout */}
                <div className="p-6 grid gap-4">
                  <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-800">
                    <div className="flex items-center gap-2 mb-2 text-purple-400">
                      <Icons.Camera className="w-4 h-4" />
                      <span className="text-xs font-bold uppercase tracking-wider">Cinematography</span>
                    </div>
                    <p className="text-slate-200 leading-relaxed font-mono text-sm">{result.cinematography}</p>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                     <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-800">
                      <div className="flex items-center gap-2 mb-2 text-blue-400">
                        <Icons.Video className="w-4 h-4" />
                        <span className="text-xs font-bold uppercase tracking-wider">Subject</span>
                      </div>
                      <p className="text-slate-200 leading-relaxed font-mono text-sm">{result.subject}</p>
                    </div>

                    <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-800">
                      <div className="flex items-center gap-2 mb-2 text-orange-400">
                        <Icons.Activity className="w-4 h-4" />
                        <span className="text-xs font-bold uppercase tracking-wider">Action</span>
                      </div>
                      <p className="text-slate-200 leading-relaxed font-mono text-sm">{result.action}</p>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                     <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-800">
                      <div className="flex items-center gap-2 mb-2 text-yellow-400">
                        <Icons.Sun className="w-4 h-4" />
                        <span className="text-xs font-bold uppercase tracking-wider">Lighting</span>
                      </div>
                      <p className="text-slate-200 leading-relaxed font-mono text-sm">{result.lighting_and_atmosphere}</p>
                    </div>

                    <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-800">
                      <div className="flex items-center gap-2 mb-2 text-slate-400">
                        <Icons.Settings2 className="w-4 h-4" />
                        <span className="text-xs font-bold uppercase tracking-wider">Technical</span>
                      </div>
                      <div className="flex flex-col gap-2">
                        <div className="flex justify-between items-center text-sm border-b border-slate-800 pb-1">
                          <span className="text-slate-500">Aspect Ratio</span>
                          <span className="font-mono text-slate-200">{result.technical.aspect_ratio}</span>
                        </div>
                        <div className="mt-1">
                          <span className="text-slate-500 text-xs block mb-1">Negative Prompt</span>
                          <p className="font-mono text-red-200 text-xs bg-red-900/20 p-2 rounded border border-red-900/30">
                            {result.technical.negative_prompt}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Raw JSON View */}
                <div className="bg-[#0d1117] p-6 border-t border-slate-800 overflow-x-auto">
                   <pre className="text-xs font-mono text-slate-300 leading-5">
                    {JSON.stringify(result, null, 2)}
                   </pre>
                </div>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;