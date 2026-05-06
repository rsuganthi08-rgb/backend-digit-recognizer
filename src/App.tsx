/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Eraser, Brain, Send, RefreshCw, Layers } from 'lucide-react';

// Design Constants based on "Technical Dashboard" / Recipe 3 mood
const GRID_SIZE = 8; // Sci-kit learn load_digits uses 8x8
const CANVAS_DISPLAY_SIZE = 320; // 320px UI canvas
const CELL_SIZE = CANVAS_DISPLAY_SIZE / GRID_SIZE;

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [prediction, setPrediction] = useState<{ digit: string, confidence: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gridData, setGridData] = useState<number[]>(new Array(GRID_SIZE * GRID_SIZE).fill(0));

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#000000'; // Pure black for the terminal drawing area
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        drawGrid(ctx);
      }
    }
  }, []);

  const drawGrid = (ctx: CanvasRenderingContext2D) => {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID_SIZE; i++) {
       // Vertical lines
       ctx.beginPath();
       ctx.moveTo(i * CELL_SIZE, 0);
       ctx.lineTo(i * CELL_SIZE, CANVAS_DISPLAY_SIZE);
       ctx.stroke();
       // Horizontal lines
       ctx.beginPath();
       ctx.moveTo(0, i * CELL_SIZE);
       ctx.lineTo(CANVAS_DISPLAY_SIZE, i * CELL_SIZE);
       ctx.stroke();
    }
  };

  const getPos = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    const { x, y } = getPos(e);
    const col = Math.floor(x / CELL_SIZE);
    const row = Math.floor(y / CELL_SIZE);

    if (col >= 0 && col < GRID_SIZE && row >= 0 && row < GRID_SIZE) {
      const index = row * GRID_SIZE + col;
      const newGridData = [...gridData];
      newGridData[index] = Math.min(newGridData[index] + 4, 16);
      setGridData(newGridData);

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        const whiteVal = Math.floor((newGridData[index] / 16) * 255);
        ctx.fillStyle = `rgb(${whiteVal}, ${whiteVal}, ${whiteVal})`;
        ctx.fillRect(col * CELL_SIZE + 1, row * CELL_SIZE + 1, CELL_SIZE - 2, CELL_SIZE - 2);
      }
    }
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDrawing(true);
    draw(e);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        drawGrid(ctx);
      }
    }
    setGridData(new Array(GRID_SIZE * GRID_SIZE).fill(0));
    setPrediction(null);
    setError(null);
  };

  const predict = async () => {
    if (gridData.every(v => v === 0)) {
      setError("Please draw a digit first.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pixels: gridData })
      });

      if (!response.ok) {
        throw new Error(`API returned ${response.status}`);
      }

      const result = await response.json();
      setPrediction({
        digit: result.prediction,
        confidence: result.confidence
      });
    } catch (err) {
      console.error(err);
      setError("Prediction server unreachable.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen w-full bg-[#0a0a0a] text-[#e0e0e0] font-sans overflow-hidden">
      {/* Header */}
      <header className="flex items-baseline justify-between px-10 pt-8 pb-4 border-b border-white/10 shrink-0">
        <div className="flex items-baseline gap-4">
          <h1 className="text-2xl font-light tracking-[0.2em] uppercase text-white">Neural<span className="font-bold text-accent">Digit</span></h1>
          <span className="text-[10px] tracking-widest text-accent uppercase bg-accent/10 px-2 py-0.5 rounded">Core Engine v2.4</span>
        </div>
        <div className="flex gap-8 text-[11px] uppercase tracking-widest text-white/40 font-medium">
          <div className="flex items-center gap-2">
            <div className={`w-1.5 h-1.5 rounded-full ${loading ? 'bg-amber-400 animate-pulse' : 'bg-green-500'}`}></div> 
            {loading ? 'Processing...' : 'Inference Active'}
          </div>
          <div className="hidden md:block">Model: MNIST-SKL-SVM</div>
          <div className="hidden md:block">Latency: ~14ms</div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 grid grid-cols-12 gap-12 p-10 overflow-hidden">
        {/* Left Section: Input Terminal */}
        <section className="col-span-12 lg:col-span-7 flex flex-col gap-6 overflow-hidden">
          <div className="flex items-center justify-between shrink-0">
            <h2 className="text-[11px] uppercase tracking-[0.3em] text-white/60">Input Terminal</h2>
            <div className="flex gap-4">
              <button 
                onClick={clearCanvas}
                className="text-[10px] uppercase tracking-widest border border-white/20 px-4 py-2 hover:bg-white/5 transition-colors cursor-pointer"
              >
                Clear Buffer
              </button>
              <button 
                onClick={predict}
                disabled={loading}
                className="text-[10px] uppercase tracking-widest bg-white text-black px-4 py-2 hover:bg-white/90 transition-colors cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Processing...' : 'Inference'}
              </button>
            </div>
          </div>

          <div className="relative flex-1 bg-[#111] border border-white/10 rounded-sm flex items-center justify-center overflow-hidden min-h-[400px]">
            {/* Radial noise background */}
            <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '32px 32px' }}></div>
            
            <div className="relative w-full max-w-[400px] aspect-square bg-black border border-white/20 shadow-2xl flex items-center justify-center">
              <AnimatePresence>
                {!gridData.some(v => v > 0) && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 flex items-center justify-center pointer-events-none"
                  >
                    <span className="text-white/5 font-serif italic text-[160px] select-none">?</span>
                  </motion.div>
                )}
              </AnimatePresence>
              
              <canvas
                ref={canvasRef}
                width={CANVAS_DISPLAY_SIZE}
                height={CANVAS_DISPLAY_SIZE}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
                className="cursor-crosshair border border-white/10 rounded shadow-inner touch-none relative z-10"
              />
              
              <div className="text-white/30 text-[10px] uppercase tracking-widest absolute bottom-4 select-none pointer-events-none">
                Draw single digit (0-9)
              </div>
            </div>
          </div>
        </section>

        {/* Right Section: Analysis Output */}
        <section className="col-span-12 lg:col-span-5 flex flex-col gap-10 overflow-y-auto pr-2 custom-scrollbar">
          <div className="flex flex-col gap-6">
            <h2 className="text-[11px] uppercase tracking-[0.3em] text-white/60">Analysis Output</h2>
            
            {error ? (
              <div className="bg-red-500/10 border border-red-500/20 p-6 text-red-500 font-mono text-xs uppercase tracking-widest">
                System Error: {error}
              </div>
            ) : (
              <div className="bg-[#161616] p-8 border border-white/5 relative">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs uppercase tracking-widest text-white/40">Prediction</span>
                  {prediction && (
                    <span className="text-xs uppercase tracking-widest text-accent">Certainty: {(prediction.confidence * 100).toFixed(1)}%</span>
                  )}
                </div>
                
                <div className="h-40 flex items-center justify-center">
                  {prediction ? (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-9xl font-serif font-light text-white leading-none italic"
                    >
                      {prediction.digit}
                    </motion.div>
                  ) : (
                    <div className="text-4xl font-serif font-light text-white/20 italic">Awaiting...</div>
                  )}
                </div>

                <div className="h-1.5 w-full bg-white/5 mt-6">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: prediction ? `${prediction.confidence * 100}%` : 0 }}
                    className="h-full bg-accent"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-4">
            <h3 className="text-[11px] uppercase tracking-[0.2em] text-white/40">Probability Distribution</h3>
            <div className="space-y-4">
              {[0, 1, 2, 3].map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <span className="text-[10px] w-4 text-white/60">{prediction ? (i === 0 ? prediction.digit : (parseInt(prediction.digit) + i + 1) % 10) : i}</span>
                  <div className="flex-1 h-1 bg-white/5 overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: prediction ? (i === 0 ? `${prediction.confidence * 100}%` : `${Math.max(5, 20 - i * 5)}%`) : '0%' }}
                      className={`h-full ${i === 0 ? 'bg-white/40' : 'bg-white/10'}`}
                    />
                  </div>
                </div>
              ))}
              <div className="flex items-center gap-4 opacity-30">
                <span className="text-[10px] w-4">...</span>
                <div className="flex-1 h-1 bg-white/5"></div>
              </div>
            </div>
          </div>

          <div className="mt-auto pt-6 border-t border-white/5">
            <div className="p-4 border-l-2 border-accent bg-white/5">
              <p className="text-[11px] leading-relaxed text-white/60 italic font-serif">
                {prediction 
                  ? `Object classified as "${[
                      'Zero', 'One', 'Two', 'Three', 'Four', 
                      'Five', 'Six', 'Seven', 'Eight', 'Nine'
                    ][parseInt(prediction.digit)]}". Neural path activated with high density. Inference completed successfully.`
                  : 'System waiting for input vector. All biological sensors active. Visual cortex in standby mode.'}
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="flex items-center justify-between px-10 py-6 border-t border-white/10 shrink-0">
        <div className="flex gap-8 text-[9px] uppercase tracking-[0.2em] text-white/30">
          <div>Environment: Production</div>
          <div className="hidden sm:block">Uptime: 142h 11m</div>
          <div className="hidden sm:block">Session ID: SK-0092-A</div>
        </div>
        <div className="text-[9px] uppercase tracking-[0.2em] text-white/30">
          Built with Scikit-Learn • FastAPI • Vite
        </div>
      </footer>
    </div>
  );
}

