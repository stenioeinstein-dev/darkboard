"use client"
import { useState, useRef, useEffect, useCallback } from 'react';
import { Toolbar } from '@/components/Toolbar';
import { CanvasBoard } from '@/components/CanvasBoard';
import { SettingsModal } from '@/components/SettingsModal';
import { Shape, ToolType, ToolbarPosition, ZoomPosition, UndoRedoPosition } from '@/types';
import { LanguageCode, translations, LANGUAGES } from '@/i18n';
import { v4 as uuidv4 } from 'uuid';

export default function App() {
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const [language, setLanguage] = useState<LanguageCode>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('wb_language');
      if (saved) return saved as LanguageCode;
    }
    return 'pt';
  });
  const t = translations[language];

  const [activeTool, setActiveTool] = useState<ToolType>('line');
  const [strokeColor, setStrokeColor] = useState(() => typeof window !== 'undefined' ? localStorage.getItem('wb_strokeColor') || '#ffffff' : '#ffffff');
  const [fillColor, setFillColor] = useState(() => typeof window !== 'undefined' ? localStorage.getItem('wb_fillColor') || 'transparent' : 'transparent');
  const [strokeWidth, setStrokeWidth] = useState(() => typeof window !== 'undefined' ? Number(localStorage.getItem('wb_strokeWidth')) || 2 : 2);
  const [cornerRadius, setCornerRadius] = useState(() => typeof window !== 'undefined' ? Number(localStorage.getItem('wb_cornerRadius')) || 0 : 0);
  const [shapes, setShapes] = useState<Shape[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('wb_shapes');
      if (saved) return JSON.parse(saved);
    }
    return [];
  });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const exportRef = useRef<(() => void) | null>(null);
  const getImageRef = useRef<((selectedIds?: string[]) => string | null) | null>(null);

  const [showClearModal, setShowClearModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const [backgroundColor, setBackgroundColor] = useState(() => typeof window !== 'undefined' ? localStorage.getItem('wb_backgroundColor') || '#121212' : '#121212');
  const [backgroundPattern, setBackgroundPattern] = useState<'dots' | 'lines'>(() => typeof window !== 'undefined' ? (localStorage.getItem('wb_backgroundPattern') as 'dots' | 'lines') || 'dots' : 'dots');
  const [backgroundPatternColor, setBackgroundPatternColor] = useState(() => typeof window !== 'undefined' ? localStorage.getItem('wb_backgroundPatternColor') || '#333333' : '#333333');
  const [toolbarPosition, setToolbarPosition] = useState<ToolbarPosition>(() => typeof window !== 'undefined' ? (localStorage.getItem('wb_toolbarPosition') as ToolbarPosition) || 'bottom' : 'bottom');
  const [zoomPosition, setZoomPosition] = useState<ZoomPosition>(() => typeof window !== 'undefined' ? (localStorage.getItem('wb_zoomPosition') as ZoomPosition) || 'bottom-right' : 'bottom-right');
  const [separateUndoRedo, setSeparateUndoRedo] = useState(() => typeof window !== 'undefined' ? localStorage.getItem('wb_separateUndoRedo') === 'true' : false);
  const [undoRedoPosition, setUndoRedoPosition] = useState<UndoRedoPosition>(() => typeof window !== 'undefined' ? (localStorage.getItem('wb_undoRedoPosition') as UndoRedoPosition) || 'top-left' : 'top-left');
  const [transparentModals, setTransparentModals] = useState(() => typeof window !== 'undefined' ? localStorage.getItem('wb_transparentModals') === 'true' : false);
  const [blurAmount, setBlurAmount] = useState(() => typeof window !== 'undefined' ? parseInt(localStorage.getItem('wb_blurAmount') || '10', 10) : 10);
  const [transparentElements, setTransparentElements] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('wb_transparentElements');
      if (saved) return JSON.parse(saved);
    }
    return ['settings', 'colorPicker', 'zoom', 'undoRedo', 'toolbar'];
  });
  const [minZoom, setMinZoom] = useState(0.1);
  const [maxZoom, setMaxZoom] = useState(5);

  const [history, setHistory] = useState<Shape[][]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('wb_shapes');
      if (saved) return [JSON.parse(saved)];
    }
    return [[]];
  });
  const [historyStep, setHistoryStep] = useState(0);

  // Persistence effects
  useEffect(() => { localStorage.setItem('wb_language', language); }, [language]);
  useEffect(() => { localStorage.setItem('wb_strokeColor', strokeColor); }, [strokeColor]);
  useEffect(() => { localStorage.setItem('wb_fillColor', fillColor); }, [fillColor]);
  useEffect(() => { localStorage.setItem('wb_strokeWidth', strokeWidth.toString()); }, [strokeWidth]);
  useEffect(() => { localStorage.setItem('wb_cornerRadius', cornerRadius.toString()); }, [cornerRadius]);
  useEffect(() => { localStorage.setItem('wb_shapes', JSON.stringify(shapes)); }, [shapes]);
  useEffect(() => { localStorage.setItem('wb_backgroundColor', backgroundColor); }, [backgroundColor]);
  useEffect(() => { localStorage.setItem('wb_backgroundPattern', backgroundPattern); }, [backgroundPattern]);
  useEffect(() => { localStorage.setItem('wb_backgroundPatternColor', backgroundPatternColor); }, [backgroundPatternColor]);
  useEffect(() => { localStorage.setItem('wb_toolbarPosition', toolbarPosition); }, [toolbarPosition]);
  useEffect(() => { localStorage.setItem('wb_zoomPosition', zoomPosition); }, [zoomPosition]);
  useEffect(() => { localStorage.setItem('wb_separateUndoRedo', separateUndoRedo.toString()); }, [separateUndoRedo]);
  useEffect(() => { localStorage.setItem('wb_undoRedoPosition', undoRedoPosition); }, [undoRedoPosition]);
  useEffect(() => { localStorage.setItem('wb_transparentModals', transparentModals.toString()); }, [transparentModals]);
  useEffect(() => { localStorage.setItem('wb_blurAmount', blurAmount.toString()); }, [blurAmount]);
  useEffect(() => { localStorage.setItem('wb_transparentElements', JSON.stringify(transparentElements)); }, [transparentElements]);

  const commitHistory = useCallback((newShapes: Shape[]) => {
    setHistoryStep((currentStep) => {
      setHistory((prevHistory) => {
        const newHistory = prevHistory.slice(0, currentStep + 1);
        newHistory.push(newShapes);
        return newHistory;
      });
      return currentStep + 1;
    });
    setShapes(newShapes);
  }, []);

  const handleUndo = useCallback(() => {
    if (historyStep > 0) {
      setHistoryStep((prev) => prev - 1);
      setShapes(history[historyStep - 1]);
    }
  }, [historyStep, history]);

  const handleRedo = useCallback(() => {
    if (historyStep < history.length - 1) {
      setHistoryStep((prev) => prev + 1);
      setShapes(history[historyStep + 1]);
    }
  }, [historyStep, history]);

  // Sync toolbar with selected shape (use the first one if multiple)
  useEffect(() => {
    if (selectedIds.length > 0) {
      const selectedShape = shapes.find(s => s.id === selectedIds[0]);
      if (selectedShape) {
        setStrokeColor(selectedShape.stroke);
        setFillColor(selectedShape.fill || 'transparent');
        setStrokeWidth(selectedShape.strokeWidth);
        if (selectedShape.type === 'rectangle') {
          setCornerRadius(selectedShape.cornerRadius || 0);
        }
      }
    }
  }, [selectedIds, shapes]);

  const updateSelectedShapes = useCallback((updates: Partial<Shape>) => {
    if (selectedIds.length === 0) return;
    const newShapes = shapes.map(s => selectedIds.includes(s.id) ? ({ ...s, ...updates } as Shape) : s);
    setShapes(newShapes);
    commitHistory(newShapes);
  }, [selectedIds, shapes, commitHistory]);

  const handleStrokeColorChange = (color: string) => {
    setStrokeColor(color);
    if (selectedIds.length > 0) updateSelectedShapes({ stroke: color });
  };

  const handleFillColorChange = (color: string) => {
    setFillColor(color);
    if (selectedIds.length > 0) updateSelectedShapes({ fill: color === 'transparent' ? undefined : color });
  };

  const handleStrokeWidthChange = (width: number) => {
    setStrokeWidth(width);
    if (selectedIds.length > 0) updateSelectedShapes({ strokeWidth: width });
  };

  const handleCornerRadiusChange = (radius: number) => {
    setCornerRadius(radius);
    if (selectedIds.length > 0) updateSelectedShapes({ cornerRadius: radius });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent undo/redo if typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleRedo]);

  const handleClear = () => {
    setShowClearModal(true);
  };

  const confirmClear = () => {
    commitHistory([]);
    setShowClearModal(false);
  };

  const handleExport = () => {
    if (exportRef.current) {
      exportRef.current();
    }
  };

  const isRectangleSelected = selectedIds.length > 0 && shapes.some(s => selectedIds.includes(s.id) && s.type === 'rectangle');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImportImage = () => {
    fileInputRef.current?.click();
  };

  const handleImageFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const newShape: Shape = {
          id: uuidv4(),
          type: 'image',
          x: 100,
          y: 100,
          width: img.width,
          height: img.height,
          src,
          stroke: 'transparent',
          strokeWidth: 0,
        };
        commitHistory([...shapes, newShape]);
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (items) {
        for (let i = 0; i < items.length; i++) {
          if (items[i].type.startsWith('image/')) {
            const file = items[i].getAsFile();
            if (file) {
              handleImageFile(file);
            }
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [shapes, commitHistory]);

  if (!isMounted) return null;

  return (
    <div className="w-screen h-screen overflow-hidden text-zinc-100 font-sans selection:bg-indigo-500/30" style={{ backgroundColor }}>
      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => {
          if (e.target.files && e.target.files[0]) {
            handleImageFile(e.target.files[0]);
          }
        }}
        className="hidden"
        accept="image/*"
      />
      <Toolbar
        language={language}
        activeTool={activeTool}
        setActiveTool={setActiveTool}
        toolbarPosition={toolbarPosition}
        strokeColor={strokeColor}
        setStrokeColor={handleStrokeColorChange}
        fillColor={fillColor}
        setFillColor={handleFillColorChange}
        strokeWidth={strokeWidth}
        setStrokeWidth={handleStrokeWidthChange}
        cornerRadius={cornerRadius}
        setCornerRadius={handleCornerRadiusChange}
        isRectangleSelected={isRectangleSelected}
        onClear={handleClear}
        onExport={handleExport}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onOpenSettings={() => setShowSettingsModal(true)}
        onImportImage={handleImportImage}
        canUndo={historyStep > 0}
        canRedo={historyStep < history.length - 1}
        selectedIds={selectedIds}
        separateUndoRedo={separateUndoRedo}
        transparentModals={transparentModals}
        blurAmount={blurAmount}
        transparentElements={transparentElements}
      />
      
      <main className="w-full h-full relative">
        <CanvasBoard
          language={language}
          activeTool={activeTool}
          strokeColor={strokeColor}
          fillColor={fillColor}
          strokeWidth={strokeWidth}
          cornerRadius={cornerRadius}
          shapes={shapes}
          setShapes={setShapes}
          commitHistory={commitHistory}
          onExportRef={exportRef}
          onGetImageRef={getImageRef}
          minZoom={minZoom}
          maxZoom={maxZoom}
          backgroundColor={backgroundColor}
          backgroundPattern={backgroundPattern}
          backgroundPatternColor={backgroundPatternColor}
          toolbarPosition={toolbarPosition}
          zoomPosition={zoomPosition}
          selectedIds={selectedIds}
          setSelectedIds={setSelectedIds}
          separateUndoRedo={separateUndoRedo}
          undoRedoPosition={undoRedoPosition}
          onUndo={handleUndo}
          onRedo={handleRedo}
          canUndo={historyStep > 0}
          canRedo={historyStep < history.length - 1}
          transparentModals={transparentModals}
          blurAmount={blurAmount}
          transparentElements={transparentElements}
        />
      </main>

      <SettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        language={language}
        setLanguage={setLanguage}
        backgroundColor={backgroundColor}
        setBackgroundColor={setBackgroundColor}
        backgroundPattern={backgroundPattern}
        setBackgroundPattern={setBackgroundPattern}
        backgroundPatternColor={backgroundPatternColor}
        setBackgroundPatternColor={setBackgroundPatternColor}
        toolbarPosition={toolbarPosition}
        setToolbarPosition={setToolbarPosition}
        zoomPosition={zoomPosition}
        setZoomPosition={setZoomPosition}
        separateUndoRedo={separateUndoRedo}
        setSeparateUndoRedo={setSeparateUndoRedo}
        undoRedoPosition={undoRedoPosition}
        setUndoRedoPosition={setUndoRedoPosition}
        transparentModals={transparentModals}
        setTransparentModals={setTransparentModals}
        blurAmount={blurAmount}
        setBlurAmount={setBlurAmount}
        transparentElements={transparentElements}
        setTransparentElements={setTransparentElements}
        minZoom={minZoom}
        setMinZoom={setMinZoom}
        maxZoom={maxZoom}
        setMaxZoom={setMaxZoom}
      />

      {showClearModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-2xl max-w-sm w-full mx-4">
            <h2 className="text-xl font-semibold mb-2">{t.clearConfirmTitle}</h2>
            <p className="text-zinc-400 mb-6">{t.clearConfirmText}</p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowClearModal(false)}
                className="px-4 py-2 rounded-xl text-zinc-300 hover:bg-zinc-800 transition-colors"
              >
                {t.cancel}
              </button>
              <button
                onClick={confirmClear}
                className="px-4 py-2 rounded-xl bg-red-500 text-white hover:bg-red-600 transition-colors font-medium"
              >
                {t.clearBoard}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
