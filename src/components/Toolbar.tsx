import { useState } from 'react';
import { MousePointer2, Hand, Square, Circle, ArrowUpRight, Pencil, Eraser, Download, Trash2, Undo2, Redo2, Settings, Image as ImageIcon } from 'lucide-react';
import { ToolType, ToolbarPosition } from '@/types';
import { ColorPickerModal } from '@/components/ColorPickerModal';
import { LanguageCode, translations } from '@/i18n';

interface ToolbarProps {
  language: LanguageCode;
  activeTool: ToolType;
  setActiveTool: (tool: ToolType) => void;
  toolbarPosition: ToolbarPosition;
  strokeColor: string;
  setStrokeColor: (color: string) => void;
  fillColor: string;
  setFillColor: (color: string) => void;
  strokeWidth: number;
  setStrokeWidth: (width: number) => void;
  cornerRadius: number;
  setCornerRadius: (radius: number) => void;
  isRectangleSelected: boolean;
  onClear: () => void;
  onExport: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenSettings: () => void;
  onImportImage: () => void;
  canUndo: boolean;
  canRedo: boolean;
  selectedIds: string[];
  separateUndoRedo: boolean;
  transparentModals: boolean;
  blurAmount: number;
  transparentElements: string[];
}

const COLORS = ['#ffffff', '#e11d48', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', 'transparent'];

export function Toolbar({
  language,
  activeTool,
  setActiveTool,
  toolbarPosition,
  strokeColor,
  setStrokeColor,
  fillColor,
  setFillColor,
  strokeWidth,
  setStrokeWidth,
  cornerRadius,
  setCornerRadius,
  isRectangleSelected,
  onClear,
  onExport,
  onUndo,
  onRedo,
  onOpenSettings,
  onImportImage,
  canUndo,
  canRedo,
  selectedIds,
  separateUndoRedo,
  transparentModals,
  blurAmount,
  transparentElements,
}: ToolbarProps) {
  const [showStrokePicker, setShowStrokePicker] = useState(false);
  const [showFillPicker, setShowFillPicker] = useState(false);
  const t = translations[language];

  const isSelected = selectedIds.length > 0;
  const showCornerRadius = activeTool === 'rectangle' || isRectangleSelected; 

  const tools = [
    { id: 'select', icon: MousePointer2, label: t.select },
    { id: 'pan', icon: Hand, label: t.pan },
    { id: 'rectangle', icon: Square, label: t.rectangle },
    { id: 'circle', icon: Circle, label: t.circle },
    { id: 'arrow', icon: ArrowUpRight, label: t.arrow },
    { id: 'line', icon: Pencil, label: t.draw },
    { id: 'eraser', icon: Eraser, label: t.eraser },
    { id: 'image', icon: ImageIcon, label: 'Import Image' },
  ] as const;

  const isVertical = toolbarPosition === 'left' || toolbarPosition === 'right';

  const positionClasses = {
    top: 'top-4 left-1/2 -translate-x-1/2 flex-row',
    bottom: 'bottom-4 left-1/2 -translate-x-1/2 flex-row',
    left: 'left-4 top-1/2 -translate-y-1/2 flex-col',
    right: 'right-4 top-1/2 -translate-y-1/2 flex-col',
  };

  const isTransparent = transparentModals && transparentElements.includes('toolbar');
  const containerClasses = `fixed ${positionClasses[toolbarPosition]} flex items-center gap-2 border border-zinc-800 p-2 rounded-2xl shadow-2xl z-50 w-auto max-w-[95vw] max-h-[95vh] overflow-auto hide-scrollbar ${
    isTransparent ? 'bg-zinc-900/60' : 'bg-zinc-900/90 backdrop-blur'
  }`;

  const containerStyle = isTransparent ? { backdropFilter: `blur(${blurAmount}px)`, WebkitBackdropFilter: `blur(${blurAmount}px)` } : {};

  const sectionDividerClasses = isVertical ? 'border-b pb-2 mb-1' : 'border-r pr-2 mr-1';

  return (
    <div className={containerClasses} style={containerStyle}>
      {!separateUndoRedo && (
        <div className={`flex ${isVertical ? 'flex-col' : 'flex-row'} items-center gap-1 ${sectionDividerClasses} border-zinc-800 shrink-0`}>
          <button
            onClick={onUndo}
            disabled={!canUndo}
            className={`p-2 rounded-xl transition-colors ${canUndo ? 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100' : 'text-zinc-700 cursor-not-allowed'}`}
            title={t.undo}
          >
            <Undo2 size={20} />
          </button>
          <button
            onClick={onRedo}
            disabled={!canRedo}
            className={`p-2 rounded-xl transition-colors ${canRedo ? 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100' : 'text-zinc-700 cursor-not-allowed'}`}
            title={t.redo}
          >
            <Redo2 size={20} />
          </button>
        </div>
      )}

      <div className={`flex ${isVertical ? 'flex-col' : 'flex-row'} items-center gap-1 ${sectionDividerClasses} border-zinc-800 shrink-0`}>
        {tools.map((tool) => (
          <button
            key={tool.id}
            onClick={() => {
              if (tool.id === 'image') {
                onImportImage();
              } else {
                setActiveTool(tool.id as ToolType);
              }
            }}
            className={`p-2 rounded-xl transition-colors ${
              activeTool === tool.id
                ? 'bg-indigo-500/20 text-indigo-400'
                : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
            }`}
            title={tool.label}
          >
            <tool.icon size={20} />
          </button>
        ))}
      </div>

      <div className={`flex ${isVertical ? 'flex-col' : 'flex-row'} items-center gap-4 ${isVertical ? 'py-4' : 'px-4'} ${sectionDividerClasses} border-zinc-800 shrink-0 transition-all duration-300 ${isSelected ? 'bg-indigo-500/5 rounded-xl' : ''}`}>
        <div className="flex items-center relative">
          <button
            onClick={() => setShowStrokePicker(true)}
            className={`w-5 h-5 rounded-full border-2 transition-all shadow-sm ${isSelected ? 'border-indigo-500' : 'border-zinc-700 hover:border-indigo-400 hover:scale-110'}`}
            style={{ backgroundColor: strokeColor }}
            title={t.strokeColor}
          />
        </div>

        <div className="flex items-center relative">
          <button
            onClick={() => setShowFillPicker(true)}
            className={`w-5 h-5 rounded-md border-2 transition-all shadow-sm relative overflow-hidden flex items-center justify-center bg-zinc-800/50 ${isSelected ? 'border-indigo-500' : 'border-zinc-700 hover:border-indigo-400 hover:scale-110'}`}
            style={{ backgroundColor: fillColor === 'transparent' ? 'transparent' : fillColor }}
            title={t.fillColor}
          >
            {fillColor === 'transparent' && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-[120%] h-[2px] bg-red-500/80 rotate-45" />
              </div>
            )}
          </button>
        </div>

        <div className={`flex ${isVertical ? 'flex-col' : 'flex-row'} items-center gap-2 ${isVertical ? 'min-h-[100px]' : 'min-w-[100px] ml-2'}`} title="Stroke Width">
          <input
            type="range"
            min="1"
            max="20"
            value={strokeWidth}
            onChange={(e) => setStrokeWidth(Number(e.target.value))}
            className={`${isVertical ? 'w-1.5 h-16 sm:h-20 [writing-mode:vertical-lr] direction-rtl' : 'w-16 sm:w-20 h-1.5'} bg-zinc-700/50 rounded-full appearance-none cursor-pointer accent-indigo-500 hover:accent-indigo-400 transition-all`}
          />
          <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border min-w-[28px] text-center transition-colors ${isSelected ? 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30' : 'text-zinc-400 bg-zinc-800/80 border-zinc-700/50'}`}>
            {strokeWidth}
          </span>
        </div>

        {showCornerRadius && (
          <div className={`flex ${isVertical ? 'flex-col' : 'flex-row'} items-center gap-2 ${isVertical ? 'min-h-[100px]' : 'min-w-[100px] ml-2'}`} title={t.cornerRadius}>
            <input
              type="range"
              min="0"
              max="100"
              value={cornerRadius}
              onChange={(e) => setCornerRadius(Number(e.target.value))}
              className={`${isVertical ? 'w-1.5 h-16 sm:h-20 [writing-mode:vertical-lr] direction-rtl' : 'w-16 sm:w-20 h-1.5'} bg-zinc-700/50 rounded-full appearance-none cursor-pointer accent-indigo-500 hover:accent-indigo-400 transition-all`}
            />
            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border min-w-[28px] text-center transition-colors ${isSelected ? 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30' : 'text-zinc-400 bg-zinc-800/80 border-zinc-700/50'}`}>
              {cornerRadius}
            </span>
          </div>
        )}
      </div>

      <div className={`flex ${isVertical ? 'flex-col' : 'flex-row'} items-center gap-1 ${isVertical ? 'pt-2' : 'pl-2'} shrink-0`}>
        <button
          onClick={onOpenSettings}
          className="p-2 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 rounded-xl transition-colors"
          title={t.settings}
        >
          <Settings size={20} />
        </button>
        <button
          onClick={onExport}
          className="p-2 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 rounded-xl transition-colors"
          title={t.exportPng}
        >
          <Download size={20} />
        </button>
        <button
          onClick={onClear}
          className="p-2 text-zinc-400 hover:bg-red-500/20 hover:text-red-400 rounded-xl transition-colors"
          title={t.clearBoard}
        >
          <Trash2 size={20} />
        </button>
      </div>

      <ColorPickerModal
        isOpen={showStrokePicker}
        onClose={() => setShowStrokePicker(false)}
        color={strokeColor}
        onChange={setStrokeColor}
        title={t.strokeColor}
        transparentModals={transparentModals && transparentElements.includes('colorPicker')}
        blurAmount={blurAmount}
      />
      <ColorPickerModal
        isOpen={showFillPicker}
        onClose={() => setShowFillPicker(false)}
        color={fillColor}
        onChange={setFillColor}
        title={t.fillColor}
        transparentModals={transparentModals && transparentElements.includes('colorPicker')}
        blurAmount={blurAmount}
      />
    </div>
  );
}
