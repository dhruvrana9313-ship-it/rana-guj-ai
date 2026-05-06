/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { 
  Mic, 
  MicOff, 
  Copy, 
  Languages, 
  ArrowRight, 
  Play, 
  Pause, 
  Loader2,
  Trash2,
  Check,
  Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { translateToGujarati } from './services/geminiService';
import { speechService } from './services/speechService';
import { cn } from './lib/utils';
import type { Translation } from './types';

export default function App() {
  const [inputText, setInputText] = useState('');
  const [translation, setTranslation] = useState<Translation | null>(null);
  const [history, setHistory] = useState<Translation[]>([]);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const recognitionRef = useRef<any>(null);

  // Load history from localStorage on mount
  useEffect(() => {
    const savedHistory = localStorage.getItem('translation_history');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error('Failed to load history', e);
      }
    }
  }, []);

  // Save history to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('translation_history', JSON.stringify(history));
  }, [history]);

  const handleTranslate = async (text: string = inputText) => {
    if (!text.trim()) {
      setError('Please enter some text to translate.');
      return;
    }

    setIsTranslating(true);
    setError(null);
    try {
      const { translatedText, detectedLanguage } = await translateToGujarati(text);
      
      const newTranslation: Translation = {
        id: crypto.randomUUID(),
        sourceText: text,
        translatedText,
        detectedLanguage,
        timestamp: Date.now(),
      };

      setTranslation(newTranslation);
      
      // Update history (keep last 10)
      setHistory(prev => {
        const filtered = prev.filter(item => item.sourceText !== text);
        return [newTranslation, ...filtered].slice(0, 10);
      });
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setIsTranslating(false);
    }
  };

  const startListening = () => {
    const recognition = speechService.getSpeechRecognition();
    if (!recognition) {
      setError('Speech recognition is not supported in this browser.');
      return;
    }

    recognitionRef.current = recognition;
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = (event: any) => {
      console.error('Speech recognition error', event.error);
      setIsListening(false);
      setError('Wait, we couldn\'t catch that. Please try again.');
    };
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInputText(transcript);
      handleTranslate(transcript);
    };

    recognition.start();
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  const togglePlayback = () => {
    if (isPlaying) {
      speechService.stop();
      setIsPlaying(false);
    } else if (translation) {
      setIsPlaying(true);
      speechService.speak(translation.translatedText, () => setIsPlaying(false));
    }
  };

  const copyToClipboard = () => {
    if (translation) {
      navigator.clipboard.writeText(translation.translatedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const clearHistory = () => {
    setHistory([]);
  };

  return (
    <div className="flex flex-col md:flex-row h-screen w-full bg-[#F8F9FA] overflow-hidden font-sans">
      {/* Sidebar - Desktop Only or Collapsible */}
      <aside className="w-full md:w-[320px] bg-white border-b md:border-b-0 md:border-r border-slate-200 flex flex-col h-[40vh] md:h-full shrink-0 overflow-hidden">
        <div className="p-6 border-b border-slate-100 shrink-0">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400">Recent Translations</h2>
            {history.length > 0 && (
              <button onClick={clearHistory} className="text-slate-400 hover:text-red-500 transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-6 scrollbar-hide space-y-4">
          <AnimatePresence initial={false}>
            {history.length === 0 ? (
              <div className="text-center py-12 text-slate-300">
                <Clock className="w-8 h-8 mx-auto mb-2 opacity-20" />
                <p className="text-xs font-medium uppercase tracking-tighter">No history yet</p>
              </div>
            ) : (
              history.map((item) => (
                <motion.button
                  layout
                  key={item.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  onClick={() => {
                    setTranslation(item);
                    setInputText(item.sourceText);
                  }}
                  className={cn(
                    "w-full text-left p-3 rounded-xl border transition-all group",
                    translation?.id === item.id 
                      ? "bg-slate-50 border-slate-200" 
                      : "bg-white border-transparent hover:bg-slate-50 hover:border-slate-100"
                  )}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-xs font-semibold text-slate-500">{item.detectedLanguage}</span>
                    <span className="text-[10px] text-slate-400 italic">
                      {format(item.timestamp, 'HH:mm')}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-800 line-clamp-1 group-hover:text-slate-900 transition-colors">
                    {item.sourceText}
                  </p>
                  <div className="mt-2 pt-2 border-t border-slate-100">
                    <p className="text-sm text-indigo-700 font-gujarati line-clamp-1">
                      {item.translatedText}
                    </p>
                  </div>
                </motion.button>
              ))
            )}
          </AnimatePresence>
        </div>

        <div className="mt-auto p-6 bg-slate-50 border-t border-slate-200 hidden md:block">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-xs">AI</div>
            <div>
              <p className="text-sm font-bold text-slate-800">Gujarati Pro</p>
              <p className="text-xs text-slate-500">Gemini Engine V2</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto flex flex-col p-6 md:p-12 lg:p-20 bg-slate-50 relative">
        <div className="max-w-2xl mx-auto w-full space-y-12">
          {/* Header */}
          <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-4">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-indigo-900 rounded-2xl flex items-center justify-center shadow-lg transform rotate-3 shrink-0">
                <Languages className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
                  Gujarati Voice <span className="text-indigo-700">Translator</span>
                </h1>
                <p className="text-xs text-slate-500 uppercase tracking-[0.2em] font-bold">
                  Powered by Gemini AI Engine
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <div className="px-3 py-1 bg-amber-100 text-amber-800 text-[10px] font-bold rounded-full uppercase tracking-wider">HD Audio</div>
              <div className="px-3 py-1 bg-green-100 text-green-800 text-[10px] font-bold rounded-full uppercase tracking-wider">Online</div>
            </div>
          </header>

          <div className="space-y-8">
            {/* Input Card */}
            <div className="glass-card rounded-3xl overflow-hidden group transition-all duration-500 focus-within:shadow-xl focus-within:shadow-indigo-900/5">
              <div className="p-8 bg-white relative">
                <div className="flex items-center justify-between mb-6">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />
                    Input Source
                  </label>
                  <div className="flex items-center text-indigo-600 text-xs font-semibold bg-indigo-50 px-3 py-1 rounded-full">
                    Auto-Detect Language
                  </div>
                </div>
                
                <div className="relative">
                  <textarea
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Type something here or use the microphone..."
                    className="w-full min-h-[160px] p-0 text-xl md:text-2xl font-medium text-slate-800 placeholder-slate-200 border-none focus:ring-0 resize-none leading-relaxed"
                  />
                  <div className="absolute bottom-0 right-0">
                    <button
                      onClick={isListening ? stopListening : startListening}
                      className={cn(
                        "p-4 rounded-full transition-all duration-300 shadow-sm",
                        isListening 
                          ? "bg-red-500 text-white scale-110 shadow-red-200" 
                          : "bg-slate-50 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                      )}
                    >
                      {isListening ? <MicOff className="w-6 h-6 animate-pulse" /> : <Mic className="w-6 h-6" />}
                    </button>
                  </div>
                </div>
              </div>
              <button
                disabled={isTranslating || !inputText.trim()}
                onClick={() => handleTranslate()}
                className="w-full py-5 bg-indigo-900 hover:bg-black text-white font-bold tracking-[0.2em] uppercase text-sm transition-all flex items-center justify-center space-x-2 disabled:opacity-50 group"
              >
                {isTranslating ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <span>Translate to Gujarati</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </div>

            {/* Error Message */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="p-4 bg-red-50 border-l-4 border-red-500 text-red-600 text-sm font-medium"
                >
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Output Card */}
            <AnimatePresence mode="wait">
              {translation && (
                <motion.div
                  key={translation.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="relative group pt-4"
                >
                  <div className="absolute -inset-1 bg-gradient-to-r from-amber-400 to-amber-600 rounded-[2.5rem] blur opacity-20 group-hover:opacity-30 transition-opacity"></div>
                  <div className="relative glass-card rounded-[2rem] p-8 md:p-12 bg-white">
                    <div className="flex items-center justify-between mb-8">
                      <span className="text-xs font-bold text-amber-600 uppercase tracking-[0.2em]">Gujarati Translation</span>
                      <div className="flex space-x-3">
                        <button 
                          onClick={copyToClipboard}
                          className={cn(
                            "w-11 h-11 rounded-full flex items-center justify-center transition-all border",
                            copied ? "bg-green-50 border-green-200 text-green-600" : "text-slate-400 border-slate-100 hover:border-indigo-200 hover:text-indigo-600"
                          )}
                        >
                          {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                        </button>
                        <button
                          onClick={togglePlayback}
                          className={cn(
                            "w-11 h-11 rounded-full flex items-center justify-center transition-all shadow-sm border",
                            isPlaying
                              ? "bg-indigo-600 text-white border-indigo-600"
                              : "bg-indigo-50 text-indigo-700 border-indigo-100 hover:bg-white hover:border-indigo-300"
                          )}
                        >
                          {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
                        </button>
                      </div>
                    </div>
                    
                    <div className="min-h-[100px] flex items-center">
                      <p className="text-4xl md:text-5xl font-gujarati font-bold text-slate-900 leading-tight tracking-normal">
                        {translation.translatedText}
                      </p>
                    </div>

                    <div className="mt-12 pt-8 border-t border-slate-50 flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 bg-indigo-100 rounded-full" />
                        Detected: {translation.detectedLanguage}
                      </div>
                      <div className="flex items-center gap-6">
                        <span>Characters: {translation.translatedText.length}</span>
                        <span className="text-indigo-600">Model: Gemini Flash</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-20 py-8 border-t border-slate-100 text-center">
          <p className="text-[10px] text-slate-300 font-black uppercase tracking-[0.3em]">
            Studio Quality Translation • Precision Voice Synthesis
          </p>
        </footer>
      </main>

      <style>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}
