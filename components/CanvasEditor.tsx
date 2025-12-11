import React, { useRef, useEffect, useState, useCallback } from 'react';
import { BRUSH_COLOR, BRUSH_COLOR_HEX } from '../constants';
import { Undo, Trash2, Brush } from 'lucide-react';

interface CanvasEditorProps {
  imageFile: File;
  onMaskGenerated: (blob: Blob) => void;
  isProcessing: boolean;
}

export const CanvasEditor: React.FC<CanvasEditorProps> = ({ 
  imageFile, 
  onMaskGenerated,
  isProcessing
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [brushSize, setBrushSize] = useState<number>(30);
  const [isDrawing, setIsDrawing] = useState(false);
  const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 });

  // Load image from file
  useEffect(() => {
    if (!imageFile) return;
    const url = URL.createObjectURL(imageFile);
    setImageUrl(url);
    
    // Cleanup URL on unmount or change
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  // Setup canvas size when image loads
  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    const { naturalWidth, naturalHeight } = img;
    
    setImageDimensions({ width: naturalWidth, height: naturalHeight });
    
    if (canvasRef.current) {
      canvasRef.current.width = naturalWidth;
      canvasRef.current.height = naturalHeight;
      clearCanvas();
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Also clear the mask in parent
    canvas.toBlob((blob) => {
        if (blob) onMaskGenerated(blob);
    });
  };

  const getCoordinates = (e: React.MouseEvent | React.TouchEvent): { x: number, y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    let clientX, clientY;

    if ('touches' in e) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
    } else {
        clientX = (e as React.MouseEvent).clientX;
        clientY = (e as React.MouseEvent).clientY;
    }

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (isProcessing) return;
    setIsDrawing(true);
    const coords = getCoordinates(e);
    if (!coords || !canvasRef.current) return;

    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = BRUSH_COLOR; // Purple transparent for visual
    ctx.lineWidth = brushSize;
    
    ctx.beginPath();
    ctx.moveTo(coords.x, coords.y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || isProcessing || !canvasRef.current) return;
    e.preventDefault(); // Prevent scrolling on touch

    const coords = getCoordinates(e);
    if (!coords) return;

    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();
  };

  // Helper to generate a solid mask from the visual canvas
  const getSolidMaskBlob = async (canvas: HTMLCanvasElement): Promise<Blob | null> => {
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const ctx = tempCanvas.getContext('2d');
    if (!ctx) return null;

    // Draw the visual canvas content (the user's strokes)
    ctx.drawImage(canvas, 0, 0);

    // Get pixel data to enforce Binary Black/White Mask (No Transparency)
    const imageData = ctx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
    const data = imageData.data;
    
    for (let i = 0; i < data.length; i += 4) {
      // data[i+3] is Alpha. If > 0, the user painted here.
      if (data[i + 3] > 0) { 
        // Painted Area -> Pure WHITE (Mask/Remove)
        data[i] = 255;     // R
        data[i + 1] = 255; // G
        data[i + 2] = 255; // B
        data[i + 3] = 255; // A (Force Fully Opaque)
      } else {
        // Unpainted Area -> Pure BLACK (Keep/Background)
        data[i] = 0;       // R
        data[i + 1] = 0;   // G
        data[i + 2] = 0;   // B
        data[i + 3] = 255; // A (Force Fully Opaque - Important!)
      }
    }
    
    ctx.putImageData(imageData, 0, 0);

    return new Promise((resolve) => {
      tempCanvas.toBlob((blob) => resolve(blob), 'image/png');
    });
  };

  const stopDrawing = async () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    ctx?.closePath();

    // Export solid mask for API
    const blob = await getSolidMaskBlob(canvas);
    if (blob) {
      onMaskGenerated(blob);
    }
  };

  return (
    <div className="flex flex-col gap-4 w-full h-full">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-4 bg-slate-800/80 p-3 rounded-xl border border-slate-700">
        <div className="flex items-center gap-2">
          <Brush className="w-4 h-4 text-brand-400" />
          <span className="text-sm font-medium text-slate-300">Brush Size</span>
        </div>
        <input
          type="range"
          min="10"
          max="100"
          value={brushSize}
          onChange={(e) => setBrushSize(parseInt(e.target.value))}
          className="w-32 h-2 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-brand-500"
          disabled={isProcessing}
        />
        <div className="w-8 h-8 rounded-full border border-slate-500 flex items-center justify-center bg-slate-900" title="Brush Preview">
             <div 
                className="rounded-full bg-brand-500" 
                style={{ width: `${Math.min(24, brushSize / 3)}px`, height: `${Math.min(24, brushSize / 3)}px` }} 
             />
        </div>

        <div className="w-px h-6 bg-slate-600 mx-2"></div>

        <button
          onClick={clearCanvas}
          disabled={isProcessing}
          className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors disabled:opacity-50"
        >
          <Trash2 className="w-4 h-4" />
          Clear Mask
        </button>
      </div>

      {/* Editor Area */}
      <div 
        ref={containerRef}
        className="relative w-full flex-grow min-h-[400px] bg-slate-900 rounded-xl border border-slate-800 shadow-2xl flex items-center justify-center checkered-bg p-4"
      >
        {imageUrl && (
          <div className="relative inline-flex justify-center items-center max-w-full max-h-full">
            <img 
              src={imageUrl} 
              alt="Original" 
              className="max-w-full max-h-[60vh] object-contain block select-none pointer-events-none"
              onLoad={handleImageLoad}
            />
            <canvas
              ref={canvasRef}
              className={`absolute top-0 left-0 w-full h-full touch-none cursor-crosshair ${isProcessing ? 'pointer-events-none opacity-50' : ''}`}
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onTouchStart={startDrawing}
              onTouchMove={draw}
              onTouchEnd={stopDrawing}
            />
          </div>
        )}
        
        {!imageUrl && (
            <div className="text-slate-500">Error loading image</div>
        )}
      </div>
      
      <style>{`
        .checkered-bg {
          background-image: 
            linear-gradient(45deg, #1e293b 25%, transparent 25%), 
            linear-gradient(-45deg, #1e293b 25%, transparent 25%), 
            linear-gradient(45deg, transparent 75%, #1e293b 75%), 
            linear-gradient(-45deg, transparent 75%, #1e293b 75%);
          background-size: 20px 20px;
          background-position: 0 0, 0 10px, 10px -10px, -10px 0px;
        }
      `}</style>
    </div>
  );
};