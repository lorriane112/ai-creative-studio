import React, { useState, useEffect, useRef } from 'react';
import { Send, Image as ImageIcon, X, Loader2, MessageSquare, History, Upload, Download } from 'lucide-react';
import { VoiceInputButton } from './VoiceInputButton';
import { generateImageFromText, applyBeautyFilter } from '../services/apiService';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content?: string;
  image?: string; // URL for display
}

interface GalleryItem {
  id: string;
  url: string;
  prompt: string;
}

export const ChatInterface: React.FC = () => {
  // Chat State
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputPrompt, setInputPrompt] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  // Attachment State
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(null);
  
  // History State
  const [gallery, setGallery] = useState<GalleryItem[]>([]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isProcessing]);

  // Clean up object URLs
  useEffect(() => {
    return () => {
      if (selectedImageUrl && !gallery.find(g => g.url === selectedImageUrl)) {
        URL.revokeObjectURL(selectedImageUrl);
      }
    };
  }, [selectedImageUrl, gallery]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedImage(file);
      setSelectedImageUrl(URL.createObjectURL(file));
    }
  };

  const handleVoiceInput = (text: string) => {
    setInputPrompt(prev => {
        const separator = prev.trim().length > 0 ? " " : "";
        return prev + separator + text;
    });
  };

  const clearAttachment = () => {
    setSelectedImage(null);
    setSelectedImageUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleHistorySelect = async (item: GalleryItem) => {
    try {
      // We need to convert the URL back to a File object for the API
      // Note: This works for object URLs or if CORS allows fetching the remote URL
      const response = await fetch(item.url);
      const blob = await response.blob();
      const file = new File([blob], "history_image.png", { type: blob.type });
      
      setSelectedImage(file);
      setSelectedImageUrl(item.url); 
      // Focus input
      const textarea = document.querySelector('textarea');
      if (textarea) textarea.focus();
    } catch (error) {
      console.error("Failed to load history image", error);
      alert("Could not load image from history. It might have expired.");
    }
  };

  const handleDownload = async (url: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = blobUrl;
      a.download = `ai-generated-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error("Download failed", err);
      window.open(url, '_blank');
    }
  };

  const handleSubmit = async () => {
    if ((!inputPrompt.trim() && !selectedImage) || isProcessing) return;

    const currentUserPrompt = inputPrompt.trim();
    const currentImage = selectedImage;
    const currentImageUrl = selectedImageUrl;

    // 1. Add User Message
    const userMsgId = Date.now().toString();
    setMessages(prev => [...prev, {
      id: userMsgId,
      role: 'user',
      content: currentUserPrompt,
      image: currentImageUrl || undefined
    }]);

    // Reset Input
    setInputPrompt("");
    setSelectedImage(null);
    setSelectedImageUrl(null);
    setIsProcessing(true);

    try {
      let resultUrl: string;

      // 2. Logic: If Image exists -> Apply Filter/Edit. If Text only -> Generate.
      if (currentImage) {
        // Image to Image (Beauty/Edit filter logic)
        // If prompt is empty, use a default to avoid API errors
        const effectivePrompt = currentUserPrompt || "Enhance this image";
        resultUrl = await applyBeautyFilter(currentImage, effectivePrompt);
      } else {
        // Text to Image
        if (!currentUserPrompt) throw new Error("Please enter a prompt.");
        resultUrl = await generateImageFromText(currentUserPrompt);
      }

      // 3. Add Assistant Message
      const aiMsgId = (Date.now() + 1).toString();
      setMessages(prev => [...prev, {
        id: aiMsgId,
        role: 'assistant',
        image: resultUrl
      }]);

      // 4. Add to Gallery
      setGallery(prev => [{
        id: aiMsgId,
        url: resultUrl,
        prompt: currentUserPrompt || "Image Edit"
      }, ...prev]);

    } catch (error: any) {
      console.error(error);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'assistant',
        content: `Error: ${error.message || "Something went wrong."}`
      }]);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex-grow flex overflow-hidden h-full max-h-[calc(100vh-80px)]">
      
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col relative min-w-0 bg-slate-950">
        
        {/* Messages List */}
        <div ref={scrollRef} className="flex-grow overflow-y-auto p-4 md:p-6 space-y-6 scroll-smooth">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-slate-500 opacity-60">
              <MessageSquare className="w-16 h-16 mb-4" />
              <h2 className="text-2xl font-bold text-slate-300">AI Chat Studio</h2>
              <p className="mt-2 text-center max-w-md">
                Chat to generate images. Upload a photo to edit it, or type a prompt to create something new.
              </p>
            </div>
          )}

          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] md:max-w-[70%] space-y-2 ${msg.role === 'user' ? 'items-end flex flex-col' : 'items-start'}`}>
                
                {/* Text Content */}
                {msg.content && (
                  <div className={`p-4 rounded-2xl text-sm md:text-base leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user' 
                      ? 'bg-brand-600 text-white rounded-br-none' 
                      : 'bg-slate-800 text-slate-200 rounded-bl-none'
                  }`}>
                    {msg.content}
                  </div>
                )}

                {/* Image Content */}
                {msg.image && (
                  <div className={`relative group rounded-xl overflow-hidden border border-slate-700 shadow-lg ${msg.role === 'user' ? 'w-48' : 'w-full max-w-md'}`}>
                     <img src={msg.image} alt="content" className="w-full h-auto object-cover" />
                     {msg.role === 'assistant' && (
                       <button
                         onClick={() => msg.image && handleDownload(msg.image)}
                         className="absolute top-2 right-2 p-2 bg-black/60 hover:bg-black/80 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm shadow-md"
                         title="Download Image"
                       >
                         <Download className="w-4 h-4" />
                       </button>
                     )}
                  </div>
                )}
              </div>
            </div>
          ))}

          {isProcessing && (
            <div className="flex justify-start">
              <div className="bg-slate-800 p-4 rounded-2xl rounded-bl-none flex items-center gap-3">
                <Loader2 className="w-5 h-5 animate-spin text-brand-400" />
                <span className="text-slate-400 text-sm">Generating...</span>
              </div>
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="p-4 bg-slate-900/80 backdrop-blur-md border-t border-slate-800 shrink-0">
          <div className="max-w-3xl mx-auto space-y-3">
            
            {/* Attachment Preview */}
            {selectedImageUrl && (
              <div className="relative inline-block animate-in fade-in slide-in-from-bottom-2">
                <div className="relative group rounded-lg overflow-hidden border border-slate-600 w-20 h-20 bg-slate-800">
                  <img src={selectedImageUrl} alt="Selected" className="w-full h-full object-cover" />
                  <button 
                    onClick={clearAttachment}
                    className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-1 hover:bg-red-500 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
                <span className="text-xs text-brand-300 mt-1 block font-medium">Image attached</span>
              </div>
            )}

            {/* Input Bar */}
            <div className="relative flex items-end gap-2 bg-slate-800 rounded-2xl border border-slate-700 p-2 shadow-lg focus-within:border-brand-500 transition-colors">
              
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="p-3 mb-0.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded-xl transition-colors shrink-0"
                title="Upload Image"
              >
                <ImageIcon className="w-5 h-5" />
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileSelect} 
                accept="image/*" 
                className="hidden" 
              />

              <textarea
                value={inputPrompt}
                onChange={(e) => setInputPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                placeholder={selectedImage ? "Describe how to change this image..." : "Describe an image to generate..."}
                className="w-full bg-transparent border-none text-white placeholder-slate-500 focus:ring-0 resize-none max-h-32 py-3 min-h-[44px]"
                rows={1}
              />

              <div className="mb-0.5 shrink-0">
                  <VoiceInputButton 
                      onTranscriptionComplete={handleVoiceInput} 
                      disabled={isProcessing}
                  />
              </div>

              <button
                onClick={() => handleSubmit()}
                disabled={isProcessing || (!inputPrompt.trim() && !selectedImage)}
                className="p-3 mb-0.5 bg-brand-600 text-white rounded-xl hover:bg-brand-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md shrink-0"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Sidebar: History / Gallery */}
      <div className="w-72 hidden xl:flex flex-col border-l border-slate-800 bg-slate-900/50">
        <div className="p-4 border-b border-slate-800 flex items-center gap-2 text-slate-300 font-semibold">
          <History className="w-5 h-5" />
          <h3>Generation History</h3>
        </div>
        
        <div className="flex-grow overflow-y-auto p-4 space-y-4">
          {gallery.length === 0 ? (
             <div className="text-center text-slate-600 text-sm mt-10">
               <Upload className="w-8 h-8 mx-auto mb-2 opacity-50" />
               <p>Generated images will appear here.</p>
             </div>
          ) : (
            gallery.map((item) => (
              <div 
                key={item.id} 
                onClick={() => handleHistorySelect(item)}
                className="group relative cursor-pointer rounded-xl overflow-hidden border border-slate-800 hover:border-brand-500 transition-all shadow-sm hover:shadow-md bg-slate-800"
              >
                <img src={item.url} alt="History" className="w-full h-32 object-cover" />
                <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-2 text-center">
                   <span className="text-white text-xs font-bold mb-1 bg-brand-600 px-2 py-1 rounded-full">Use this Image</span>
                   <p className="text-xs text-slate-300 line-clamp-2 px-1">{item.prompt}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};