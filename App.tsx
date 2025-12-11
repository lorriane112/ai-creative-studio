// App.tsx
import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { CanvasEditor } from './components/CanvasEditor';
import { ChatInterface } from './components/ChatInterface';
import { ColorTestPage } from './components/ColorTestPage';
import { removeObjectFromImage, applyBeautyFilter, generateImageFromText } from './services/apiService';
import { VoiceInputButton } from './components/VoiceInputButton';
import { ProcessingStatus } from './types';
import { BEAUTY_PROMPTS, IMAGE_STYLES } from './constants';
import { Upload, Download, Loader2, Sparkles, Image as ImageIcon, Eraser, Wand2, Shirt,UserRound, Palette, RefreshCcw, MessageCircle } from 'lucide-react';

type AppMode = 'chat' | 'eraser' | 'beauty' | 'generate' | 'colorTest';

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [mode, setMode] = useState<AppMode>('chat'); // Default is now chat
  
  // Eraser State
  const [maskBlob, setMaskBlob] = useState<Blob | null>(null);
  
  // Beauty State
  const [beautyPrompt, setBeautyPrompt] = useState<string>("");

  // Generation State (Form based)
  const [generationPrompt, setGenerationPrompt] = useState<string>("");
  const [selectedStyle, setSelectedStyle] = useState<string>("");

  // Shared State
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<ProcessingStatus>(ProcessingStatus.IDLE);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (file) {
      const url = URL.createObjectURL(file);
      setFileUrl(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [file]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      // If uploading directly in main app wrapper (not chat or colorTest), default to eraser
      if (mode === 'chat' || mode === 'generate' || mode === 'colorTest') setMode('eraser'); // <<<<<<< 修改这里
      resetState();
    }
  };

  const resetState = () => {
    setStatus(ProcessingStatus.IDLE);
    setResultUrl(null);
    setMaskBlob(null);
    setErrorMessage(null);
  };

  const handleMaskGenerated = (blob: Blob) => {
    setMaskBlob(blob);
  };

  const handleModeChange = (newMode: AppMode) => {
    setMode(newMode);
    // Only reset state if we are moving between the tool-based modes
    // ColorTestPage manages its own state, so it shouldn't trigger a reset of resultUrl etc.
    if (newMode !== 'chat' && newMode !== 'colorTest') {
        setResultUrl(null); 
        setErrorMessage(null);
    }
    // For ColorTest, if we switch back, ensure file and result are cleared for other modes
    if (newMode === 'colorTest') {
        setFile(null); // Clear file for other modes if returning to colorTest
        setFileUrl(null);
        setResultUrl(null);
        setErrorMessage(null);
    }
  };

  const handleBeautyPreset = (prompt: string) => {
    setBeautyPrompt(prompt);
  };

  const handleVoiceTranscription = (text: string) => {
    if (mode === 'generate') {
        setGenerationPrompt(prev => {
            const separator = prev.trim().length > 0 ? " " : "";
            return prev + separator + text;
        });
    } else {
        setBeautyPrompt(prev => {
            const separator = prev.trim().length > 0 ? " " : "";
            return prev + separator + text;
        });
    }
  };

  const handleSubmit = async () => {
    try {
      setStatus(ProcessingStatus.PROCESSING);
      setErrorMessage(null);
      
      let url: string;

      if (mode === 'eraser') {
        if (!file || !maskBlob) {
          throw new Error("Please upload an image and paint over the object.");
        }
        url = await removeObjectFromImage(file, maskBlob);
      } else if (mode === 'beauty') {
        if (!file || !beautyPrompt.trim()) {
           throw new Error("Please upload an image and enter a prompt.");
        }
        url = await applyBeautyFilter(file, beautyPrompt);
      } else if (mode === 'generate') {
        if (!generationPrompt.trim()) {
            throw new Error("Please enter a prompt to generate an image.");
        }
        let finalPrompt = generationPrompt;
        if (selectedStyle && IMAGE_STYLES[selectedStyle]) {
            finalPrompt += IMAGE_STYLES[selectedStyle];
        }
        url = await generateImageFromText(finalPrompt);
      } else {
          return; // For 'chat' and 'colorTest' modes, handleSubmit is not used here
      }
      
      setResultUrl(url);
      setStatus(ProcessingStatus.SUCCESS);
    } catch (error: any) {
      console.error(error);
      setStatus(ProcessingStatus.ERROR);
      setErrorMessage(error.message || "Something went wrong. Please check your inputs and try again.");
    }
  };

  const handleDownload = async () => {
      if (!resultUrl) return;
      try {
        const response = await fetch(resultUrl);
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `ai-result-${Date.now()}.png`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
      } catch (err) {
        console.error("Download failed", err);
        window.open(resultUrl, '_blank');
      }
  };

  const handleDownloadMask = () => {
    if (!maskBlob) return;
    const url = window.URL.createObjectURL(maskBlob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = `mask-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    setFile(null);
    setFileUrl(null);
    resetState();
  };

  const formatStyleName = (key: string) => {
    return key.replace('style_', '').replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase());
  };

  return (
    <div className="h-screen flex flex-col bg-slate-950 font-sans text-slate-200 overflow-hidden">
      <Header />

      <main className="flex-grow flex flex-col h-full overflow-hidden">
        
        {/* Navigation / Mode Switcher */}
        <div className="shrink-0 p-4 flex justify-center border-b border-slate-800 bg-slate-900/50">
             <div className="bg-slate-900/80 p-1 rounded-xl flex items-center border border-slate-800 overflow-x-auto max-w-full">
                <button 
                  onClick={() => handleModeChange('chat')}
                  className={`flex items-center gap-2 px-4 md:px-6 py-2.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${mode === 'chat' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  <MessageCircle className="w-4 h-4" />
                  AI Chat
                </button>
                <div className="w-px h-6 bg-slate-800 mx-1"></div>
                <button 
                  onClick={() => handleModeChange('eraser')}
                  className={`flex items-center gap-2 px-4 md:px-6 py-2.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${mode === 'eraser' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  <Eraser className="w-4 h-4" />
                  Magic Eraser
                </button>
                <button 
                  onClick={() => handleModeChange('beauty')}
                  className={`flex items-center gap-2 px-4 md:px-6 py-2.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${mode === 'beauty' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  <Sparkles className="w-4 h-4" />
                  AI Beauty
                </button>
                <button 
                  onClick={() => handleModeChange('generate')}
                  className={`flex items-center gap-2 px-4 md:px-6 py-2.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${mode === 'generate' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  <Palette className="w-4 h-4" />
                  Styles
                </button>
                <button 
                  onClick={() => handleModeChange('colorTest')}
                  className={`flex items-center gap-2 px-4 md:px-6 py-2.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${mode === 'colorTest' ? 'bg-orange-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  <Shirt className="w-4 h-4" />
                  Color Test
                </button>
             </div>
        </div>

        {/* --- CHAT INTERFACE --- */}
        {mode === 'chat' && (
            <ChatInterface />
        )}

        {mode === 'colorTest' && (
            <ColorTestPage />
        )}

        {/* --- TRADITIONAL TOOL INTERFACE (Eraser/Beauty/Generate Form) --- */}
        {mode !== 'chat' && mode !== 'colorTest' && ( 
        <div className="flex-grow overflow-y-auto p-4 md:p-8 max-w-7xl mx-auto w-full flex flex-col gap-6">

            {/* Upload Screen (Only for Eraser/Beauty when no file) */}
            {!file && mode !== 'generate' && (
            <div className="flex flex-col items-center justify-center py-10 animate-in fade-in zoom-in duration-500 min-h-[50vh]">
                <div className="w-full max-w-xl text-center space-y-8">
                    <div className="space-y-4">
                    <h2 className="text-3xl md:text-4xl font-extrabold text-white">
                        Standard <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-purple-600">Tools</span>.
                    </h2>
                    <p className="text-slate-400 text-lg">
                        Upload an image to start editing with specialized tools.
                    </p>
                    </div>

                    <div className="relative group cursor-pointer">
                    <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleFileChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    />
                    <div className="bg-slate-900 border-2 border-dashed border-slate-700 rounded-2xl p-12 flex flex-col items-center gap-4 group-hover:border-brand-500 group-hover:bg-slate-800/50 transition-all duration-300 shadow-xl">
                        <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                        <Upload className="w-8 h-8 text-brand-400" />
                        </div>
                        <div className="space-y-1">
                        <p className="text-lg font-semibold text-white">Click or drag image here</p>
                        <p className="text-sm text-slate-500">Supports PNG, JPG, WEBP</p>
                        </div>
                    </div>
                    </div>
                </div>
            </div>
            )}

            {/* Tool Interface */}
            {(file || mode === 'generate') && (
            <div className="flex flex-col lg:flex-row gap-8">
                
                {/* Left Column: Editor/Canvas/Input */}
                <div className={`flex-1 flex flex-col gap-4 transition-all duration-500 ${resultUrl ? 'lg:w-1/2' : 'w-full'}`}>
                
                {/* Header for Left Column */}
                <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                        {mode === 'generate' ? <Palette className="w-5 h-5 text-slate-400" /> : <ImageIcon className="w-5 h-5 text-slate-400" />}
                        {mode === 'generate' ? 'Generation Settings' : 'Original Image'}
                    </h3>
                    {mode !== 'generate' && (
                        <button 
                            onClick={handleReset} 
                            className="text-sm text-slate-400 hover:text-white underline underline-offset-4"
                        >
                            Upload different image
                        </button>
                    )}
</div>

                {/* Main Content Area */}
                <div className={`flex-grow ${mode === 'generate' ? 'min-h-0' : 'min-h-[400px]'}`}>
                    {mode === 'eraser' && file && (
                        <CanvasEditor 
                            imageFile={file} 
                            onMaskGenerated={handleMaskGenerated} 
                            isProcessing={status === ProcessingStatus.PROCESSING}
                        />
                    )}
                    
                    {mode === 'beauty' && file && (
                        <div className="relative w-full h-full bg-slate-900 rounded-xl overflow-hidden border border-slate-800 shadow-2xl flex items-center justify-center min-h-[400px] p-4">
                            {fileUrl && (
                                <img 
                                    src={fileUrl} 
                                    alt="Original" 
                                    className="max-w-full max-h-[60vh] object-contain"
                                />
                            )}
                        </div>
                    )}

                    {mode === 'generate' && (
                        <div className="space-y-6">
                            {/* Prompt Input */}
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-slate-300">Image Description</label>
                                <div className="relative">
                                    <textarea 
                                        value={generationPrompt}
                                        onChange={(e) => setGenerationPrompt(e.target.value)}
                                        placeholder="Describe the image you want to create..."
                                        className="w-full bg-slate-900 border border-slate-700 rounded-xl p-4 pr-12 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none h-32 shadow-inner"
                                    />
                                    {/* Positioned voice button for the form mode */}
                                    <div className="absolute bottom-3 right-3">
                                        <VoiceInputButton 
                                            onTranscriptionComplete={handleVoiceTranscription}
                                            disabled={status === ProcessingStatus.PROCESSING}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Style Selector */}
                            <div className="space-y-3">
                                <label className="text-sm font-medium text-slate-300">Art Style</label>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                    <button
                                        onClick={() => setSelectedStyle("")}
                                        className={`p-3 rounded-xl border text-sm font-medium transition-all ${
                                            selectedStyle === "" 
                                            ? 'bg-blue-600/20 border-blue-500 text-blue-200' 
                                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800'
                                        }`}
                                    >
                                        None
                                    </button>
                                    {Object.keys(IMAGE_STYLES).map((key) => (
                                        <button
                                            key={key}
                                            onClick={() => setSelectedStyle(key)}
                                            className={`p-3 rounded-xl border text-sm font-medium transition-all ${
                                                selectedStyle === key 
                                                ? 'bg-blue-600/20 border-blue-500 text-blue-200' 
                                                : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800'
                                            }`}
                                        >
                                            {formatStyleName(key)}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Action Area (Only visible if no result yet) */}
                {!resultUrl && (
                    <div className="mt-4 flex flex-col gap-4">
                    
                    {/* Beauty Mode Input (Only for beauty mode) */}
                    {mode === 'beauty' && (
                        <div className="space-y-4 bg-slate-900 p-4 rounded-xl border border-slate-800">
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-slate-300">Beauty Prompt</label>
                                <div className="relative">
                                    <textarea 
                                        value={beautyPrompt}
                                        onChange={(e) => setBeautyPrompt(e.target.value)}
                                        placeholder="Describe how you want to enhance the image, or use voice input..."
                                        className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 pr-12 text-sm text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none resize-none h-24"
                                    />
                                    <div className="absolute bottom-3 right-3">
                                        <VoiceInputButton 
                                            onTranscriptionComplete={handleVoiceTranscription}
                                            disabled={status === ProcessingStatus.PROCESSING}
                                        />
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-medium text-slate-500 uppercase tracking-wider">Presets</label>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                                    <button 
                                        onClick={() => handleBeautyPreset(BEAUTY_PROMPTS.SMOOTHING)}
                                        className="px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs text-slate-300 transition-colors text-left"
                                    >
                                        <span className="block font-bold text-brand-300 mb-1">Smart Smooth</span>
                                        Soft skin
                                    </button>
                                    <button 
                                        onClick={() => handleBeautyPreset(BEAUTY_PROMPTS.WHITENING)}
                                        className="px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs text-slate-300 transition-colors text-left"
                                    >
                                        <span className="block font-bold text-blue-300 mb-1">Brighten</span>
                                        Luminous look
                                    </button>
                                    <button 
                                        onClick={() => handleBeautyPreset(BEAUTY_PROMPTS.BLEMISH)}
                                        className="px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs text-slate-300 transition-colors text-left"
                                    >
                                        <span className="block font-bold text-pink-300 mb-1">Fix Blemish</span>
                                        Clear skin
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Error Message */}
                    {status === ProcessingStatus.ERROR && errorMessage && (
                        <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-sm text-center animate-in fade-in slide-in-from-top-2">
                            {errorMessage}
                        </div>
                    )}

                    {/* Main Action Button */}
                    <button
                        onClick={handleSubmit}
                        disabled={
                            status === ProcessingStatus.PROCESSING || 
                            (mode === 'eraser' && !maskBlob)
                        }
                        className={`w-full py-4 text-white font-bold rounded-xl shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                            mode === 'generate' 
                            ? 'bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 shadow-blue-900/20' 
                            : 'bg-gradient-to-r from-brand-600 to-purple-700 hover:from-brand-500 hover:to-purple-600 shadow-brand-900/20'
                        }`}
                    >
                        {status === ProcessingStatus.PROCESSING ? (
                        <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Processing...
                        </>
                        ) : (
                        mode === 'eraser' ? (
                            <>
                                <Eraser className="w-5 h-5" />
                                Erase Object
                            </>
                        ) : mode === 'beauty' ? (
                            <>
                                <Wand2 className="w-5 h-5" />
                                Apply Beauty Filter
                            </>
                        ) : (
                            <>
                                <Sparkles className="w-5 h-5" />
                                Generate Image
                            </>
                        )
                        )}
                    </button>
                    
                    {mode === 'eraser' && (
                        <p className="text-center text-xs text-slate-500">
                            Paint over the object with the purple brush, then click Erase.
                        </p>
                    )}
                    </div>
                )}
                </div>

                {/* Result Section (FOR TOOLS) */}
                {resultUrl && (
                <div className="flex-1 flex flex-col gap-4 animate-in slide-in-from-right-8 duration-500 fade-in">
                    <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-brand-400" />
                        {mode === 'generate' ? 'Generated Image' : 'AI Result'}
                    </h3>
                    
                    <div className="relative w-full flex-grow bg-slate-900 rounded-xl overflow-hidden border border-brand-500/30 shadow-2xl flex items-center justify-center p-4 min-h-[400px]">
                        <img 
                            src={resultUrl} 
                            alt="Result" 
                            className="max-w-full max-h-[600px] object-contain rounded-lg shadow-lg" 
                        />
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3">
                        <button
                            onClick={handleReset}
                            className="py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl transition-colors border border-slate-700 flex items-center justify-center gap-2"
                        >
                            {mode === 'generate' ? <RefreshCcw className="w-4 h-4" /> : null}
                            {mode === 'generate' ? 'Generate New' : 'Start Over'}
                        </button>
                        
                        {mode === 'eraser' ? (
                            <button
                                onClick={handleDownloadMask}
                                disabled={!maskBlob}
                                className="py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl transition-colors border border-slate-700 flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                                <ImageIcon className="w-4 h-4 text-slate-400" />
                                Save Mask
                            </button>
                        ) : (
                            <button
                                onClick={() => {
                                    const textToCopy = mode === 'generate' 
                                        ? generationPrompt + (selectedStyle ? IMAGE_STYLES[selectedStyle] : "")
                                        : beautyPrompt;
                                    navigator.clipboard.writeText(textToCopy);
                                }}
                                className="py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl transition-colors border border-slate-700 flex items-center justify-center gap-2"
                            >
                                <UserRound className="w-4 h-4 text-slate-400" />
                                Copy Prompt
                            </button>
                        )}
                        
                        <button
                            onClick={handleDownload}
                            className="col-span-2 py-3 bg-white text-slate-900 hover:bg-slate-200 font-bold rounded-xl shadow-lg flex items-center justify-center gap-2 transition-colors"
                        >
                            <Download className="w-5 h-5" />
                            Download Result
                        </button>
                    </div>
                </div>
                )}
            </div>
            )}
        </div>
        )}

      </main>
      
      {mode !== 'chat' && ( 
        <footer className="w-full py-6 text-center text-slate-600 text-sm border-t border-slate-900 shrink-0">
            <p>© {new Date().getFullYear()} AI Photo Studio.</p>
        </footer>
      )}
    </div>
  );
}

export default App;