import { useState } from 'react';
import { X, Palette, ZoomIn, ZoomOut, Grid, AlignJustify, Globe, Settings, Undo2, Layout, Sliders } from 'lucide-react';
import { ColorPickerModal } from './ColorPickerModal';
import { motion, AnimatePresence } from 'framer-motion';
import { LanguageCode, translations, LANGUAGES } from '../i18n';
import { ToolbarPosition, ZoomPosition, UndoRedoPosition } from '../types';
import { SettingsSection } from './SettingsSection';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  backgroundColor: string;
  setBackgroundColor: (color: string) => void;
  backgroundPattern: 'dots' | 'lines';
  setBackgroundPattern: (pattern: 'dots' | 'lines') => void;
  backgroundPatternColor: string;
  setBackgroundPatternColor: (color: string) => void;
  toolbarPosition: ToolbarPosition;
  setToolbarPosition: (pos: ToolbarPosition) => void;
  zoomPosition: ZoomPosition;
  setZoomPosition: (pos: ZoomPosition) => void;
  separateUndoRedo: boolean;
  setSeparateUndoRedo: (separate: boolean) => void;
  undoRedoPosition: UndoRedoPosition;
  setUndoRedoPosition: (pos: UndoRedoPosition) => void;
  transparentModals: boolean;
  setTransparentModals: (transparent: boolean) => void;
  blurAmount: number;
  setBlurAmount: (amount: number) => void;
  transparentElements: string[];
  setTransparentElements: (elements: string[]) => void;
  minZoom: number;
  setMinZoom: (zoom: number) => void;
  maxZoom: number;
  setMaxZoom: (zoom: number) => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  language,
  setLanguage,
  backgroundColor,
  setBackgroundColor,
  backgroundPattern,
  setBackgroundPattern,
  backgroundPatternColor,
  setBackgroundPatternColor,
  toolbarPosition,
  setToolbarPosition,
  zoomPosition,
  setZoomPosition,
  separateUndoRedo,
  setSeparateUndoRedo,
  undoRedoPosition,
  setUndoRedoPosition,
  transparentModals,
  setTransparentModals,
  blurAmount,
  setBlurAmount,
  transparentElements,
  setTransparentElements,
  minZoom,
  setMinZoom,
  maxZoom,
  setMaxZoom,
}: SettingsModalProps) {
  const [showBgPicker, setShowBgPicker] = useState(false);
  const [showPatternPicker, setShowPatternPicker] = useState(false);
  const [activeTab, setActiveTab] = useState<'appearance' | 'layout' | 'controls'>('appearance');
  const t = translations[language];

  const tabs = [
    { id: 'appearance', label: t.appearance || 'Appearance', icon: Palette },
    { id: 'layout', label: t.layout || 'Layout', icon: Layout },
    { id: 'controls', label: t.controls || 'Controls', icon: Sliders },
  ] as const;

  return (
    <>
      <AnimatePresence>
        {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className={`fixed inset-0 z-[100] flex items-center justify-center ${
            transparentModals && transparentElements.includes('settings') ? 'backdrop-blur-sm' : 'bg-black/40 backdrop-blur-sm'
          }`}
          onClick={onClose}
        >
          <motion.div 
            initial={{ scale: 0.95, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            transition={{ type: "spring", duration: 0.4, bounce: 0.2 }}
            className={`w-full h-full flex flex-col overflow-hidden ${
              transparentModals && transparentElements.includes('settings') ? '' : 'bg-zinc-900'
            }`}
            style={transparentModals && transparentElements.includes('settings') ? { backdropFilter: `blur(${blurAmount}px)`, WebkitBackdropFilter: `blur(${blurAmount}px)` } : {}}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-6 pb-4 border-b border-zinc-800/50">
              <h2 className="text-lg font-semibold text-zinc-100 tracking-wide">{t.settings}</h2>
              <button 
                onClick={onClose} 
                className="p-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex border-b border-zinc-800/50 px-6">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors border-b-2 ${
                    activeTab === tab.id
                      ? 'border-indigo-500 text-indigo-400'
                      : 'border-transparent text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <tab.icon size={16} />
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
              {activeTab === 'appearance' && (
                <>
                  <SettingsSection title={t.language} icon={<Globe size={16} />}>
                    <div className="flex gap-2">
                      {(Object.entries(LANGUAGES) as [LanguageCode, string][]).map(([code, name]) => (
                        <button
                          key={code}
                          onClick={() => setLanguage(code)}
                          className={`flex-1 py-2 px-3 rounded-lg border flex items-center justify-center gap-2 transition-all ${
                            language === code 
                              ? 'bg-indigo-500/20 border-indigo-500 text-indigo-400' 
                              : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700'
                          }`}
                        >
                          <span className="text-sm font-medium">{name}</span>
                        </button>
                      ))}
                    </div>
                  </SettingsSection>

                  <SettingsSection title={t.backgroundColor} icon={<Palette size={16} />}>
                    <button
                      onClick={() => setShowBgPicker(true)}
                      className="w-full h-10 rounded-lg border border-zinc-700 hover:border-indigo-500 transition-all shadow-inner"
                      style={{ backgroundColor }}
                    />
                  </SettingsSection>

                  <SettingsSection title={t.backgroundPattern} icon={<Grid size={16} />}>
                    <div className="flex gap-2 mb-3">
                      <button
                        onClick={() => setBackgroundPattern('dots')}
                        className={`flex-1 py-2 px-3 rounded-lg border flex items-center justify-center gap-2 transition-all ${
                          backgroundPattern === 'dots' 
                            ? 'bg-indigo-500/20 border-indigo-500 text-indigo-400' 
                            : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700'
                        }`}
                      >
                        <Grid size={16} />
                        <span className="text-sm font-medium">{t.dots}</span>
                      </button>
                      <button
                        onClick={() => setBackgroundPattern('lines')}
                        className={`flex-1 py-2 px-3 rounded-lg border flex items-center justify-center gap-2 transition-all ${
                          backgroundPattern === 'lines' 
                            ? 'bg-indigo-500/20 border-indigo-500 text-indigo-400' 
                            : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700'
                        }`}
                      >
                        <AlignJustify size={16} />
                        <span className="text-sm font-medium">{t.lines}</span>
                      </button>
                    </div>
                    <button
                      onClick={() => setShowPatternPicker(true)}
                      className="w-full h-10 rounded-lg border border-zinc-700 hover:border-indigo-500 transition-all shadow-inner"
                      style={{ backgroundColor: backgroundPatternColor }}
                      title={t.backgroundPatternColor}
                    />
                  </SettingsSection>

                  <SettingsSection title={t.transparentModals} icon={<Grid size={16} />}>
                    <div className="flex items-center justify-between mb-4">
                      <label className="text-sm font-medium text-zinc-300">{t.transparentModals}</label>
                      <button
                        onClick={() => setTransparentModals(!transparentModals)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          transparentModals ? 'bg-indigo-500' : 'bg-zinc-700'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            transparentModals ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    {transparentModals && (
                      <div className="space-y-6">
                        <div className="pt-2">
                          <div className="flex items-center justify-between mb-3">
                            <label className="text-sm font-medium text-zinc-300">{t.blurAmount}</label>
                            <span className="text-xs font-medium text-zinc-400 bg-zinc-800 px-2 py-1 rounded-md">
                              {blurAmount}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min="1"
                            max="50"
                            step="1"
                            value={blurAmount}
                            onChange={(e) => setBlurAmount(Number(e.target.value))}
                            className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-zinc-300 mb-3">{t.transparentElements}</label>
                          <div className="space-y-2">
                            {[
                              { id: 'settings', label: t.uiSettings },
                              { id: 'colorPicker', label: t.uiColorPicker },
                              { id: 'zoom', label: t.uiZoom },
                              { id: 'undoRedo', label: t.uiUndoRedo },
                              { id: 'toolbar', label: t.uiToolbar },
                            ].map((item) => (
                              <label key={item.id} className="flex items-center justify-between p-3 rounded-xl border border-zinc-800/50 bg-zinc-800/20 cursor-pointer hover:bg-zinc-800/40 transition-colors">
                                <span className="text-sm text-zinc-300">{item.label}</span>
                                <div className="relative flex items-center">
                                  <input
                                    type="checkbox"
                                    className="sr-only"
                                    checked={transparentElements.includes(item.id)}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setTransparentElements([...transparentElements, item.id]);
                                      } else {
                                        setTransparentElements(transparentElements.filter(id => id !== item.id));
                                      }
                                    }}
                                  />
                                  <div className={`w-10 h-5 rounded-full transition-colors ${transparentElements.includes(item.id) ? 'bg-indigo-500' : 'bg-zinc-700'}`}>
                                    <div className={`absolute top-1 left-1 bg-white w-3 h-3 rounded-full transition-transform ${transparentElements.includes(item.id) ? 'translate-x-5' : 'translate-x-0'}`}></div>
                                  </div>
                                </div>
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </SettingsSection>
                </>
              )}

              {activeTab === 'layout' && (
                <>
                  <SettingsSection title={t.toolbarPosition} icon={<Layout size={16} />}>
                    <div className="grid grid-cols-2 gap-2">
                      {(['top', 'bottom', 'left', 'right'] as ToolbarPosition[]).map((pos) => (
                        <button
                          key={pos}
                          onClick={() => setToolbarPosition(pos)}
                          className={`py-2 px-3 rounded-lg border flex items-center justify-center gap-2 transition-all ${
                            toolbarPosition === pos 
                              ? 'bg-indigo-500/20 border-indigo-500 text-indigo-400' 
                              : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700'
                          }`}
                        >
                          <span className="text-sm font-medium capitalize">{t[pos]}</span>
                        </button>
                      ))}
                    </div>
                  </SettingsSection>

                  <SettingsSection title={t.zoomPosition} icon={<ZoomIn size={16} />}>
                    <div className="grid grid-cols-2 gap-2">
                      {(['top-left', 'top-right', 'bottom-left', 'bottom-right'] as ZoomPosition[]).map((pos) => (
                        <button
                          key={pos}
                          onClick={() => setZoomPosition(pos)}
                          className={`py-2 px-3 rounded-lg border flex items-center justify-center gap-2 transition-all ${
                            zoomPosition === pos 
                              ? 'bg-indigo-500/20 border-indigo-500 text-indigo-400' 
                              : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700'
                          }`}
                        >
                          <span className="text-xs font-medium">{t[pos]}</span>
                        </button>
                      ))}
                    </div>
                  </SettingsSection>
                </>
              )}

              {activeTab === 'controls' && (
                <>
                  <SettingsSection title={t.separateUndoRedo} icon={<Undo2 size={16} />}>
                    <div className="flex items-center justify-between mb-4">
                      <label className="text-sm font-medium text-zinc-300">{t.separateUndoRedo}</label>
                      <button
                        onClick={() => setSeparateUndoRedo(!separateUndoRedo)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          separateUndoRedo ? 'bg-indigo-500' : 'bg-zinc-700'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            separateUndoRedo ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                    {separateUndoRedo && (
                      <div className="grid grid-cols-2 gap-2">
                        {(['top-left', 'top-right', 'bottom-left', 'bottom-right'] as UndoRedoPosition[]).map((pos) => (
                          <button
                            key={pos}
                            onClick={() => setUndoRedoPosition(pos)}
                            className={`py-2 px-3 rounded-lg border flex items-center justify-center gap-2 transition-all ${
                              undoRedoPosition === pos 
                                ? 'bg-indigo-500/20 border-indigo-500 text-indigo-400' 
                                : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700'
                            }`}
                          >
                            <span className="text-xs font-medium">{t[pos]}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </SettingsSection>

                  <SettingsSection title={t.minZoom} icon={<ZoomOut size={16} />}>
                    <div className="flex items-center gap-4">
                      <input
                        type="range"
                        min="0.05"
                        max="0.5"
                        step="0.05"
                        value={minZoom}
                        onChange={(e) => setMinZoom(parseFloat(e.target.value))}
                        className="flex-1 h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                      />
                      <span className="text-xs font-mono text-zinc-400 w-12 text-right">
                        {Math.round(minZoom * 100)}%
                      </span>
                    </div>
                  </SettingsSection>

                  <SettingsSection title={t.maxZoom} icon={<ZoomIn size={16} />}>
                    <div className="flex items-center gap-4">
                      <input
                        type="range"
                        min="2"
                        max="10"
                        step="0.5"
                        value={maxZoom}
                        onChange={(e) => setMaxZoom(parseFloat(e.target.value))}
                        className="flex-1 h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                      />
                      <span className="text-xs font-mono text-zinc-400 w-12 text-right">
                        {Math.round(maxZoom * 100)}%
                      </span>
                    </div>
                  </SettingsSection>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
    <ColorPickerModal
      isOpen={showBgPicker}
      onClose={() => setShowBgPicker(false)}
      color={backgroundColor}
      onChange={setBackgroundColor}
      title={t.backgroundColor}
      transparentModals={transparentModals && transparentElements.includes('colorPicker')}
      blurAmount={blurAmount}
    />
    <ColorPickerModal
      isOpen={showPatternPicker}
      onClose={() => setShowPatternPicker(false)}
      color={backgroundPatternColor}
      onChange={setBackgroundPatternColor}
      title={t.backgroundPatternColor}
      transparentModals={transparentModals && transparentElements.includes('colorPicker')}
      blurAmount={blurAmount}
    />
  </>
  );
}
