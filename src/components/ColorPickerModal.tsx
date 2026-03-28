import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { SketchPicker, ColorResult } from 'react-color';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ColorPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  color: string;
  onChange: (color: string) => void;
  title: string;
  transparentModals?: boolean;
  blurAmount?: number;
}

export function ColorPickerModal({ isOpen, onClose, color, onChange, title, transparentModals, blurAmount = 10 }: ColorPickerModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const handleChange = (newColor: ColorResult) => {
    // If alpha is less than 1, use rgba, otherwise use hex
    if (newColor.rgb.a !== undefined && newColor.rgb.a < 1) {
      onChange(`rgba(${newColor.rgb.r}, ${newColor.rgb.g}, ${newColor.rgb.b}, ${newColor.rgb.a})`);
    } else {
      onChange(newColor.hex);
    }
  };

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[9999]"
          onClick={onClose}
        >
          <motion.div 
            initial={{ x: 20, opacity: 0, scale: 0.95 }}
            animate={{ x: 0, opacity: 1, scale: 1 }}
            exit={{ x: 20, opacity: 0, scale: 0.95 }}
            transition={{ type: "spring", duration: 0.4, bounce: 0.2 }}
            className={`absolute sm:top-20 sm:right-6 border border-zinc-800 p-6 sm:rounded-2xl shadow-2xl w-full h-full sm:w-[280px] sm:h-auto flex flex-col ${
              transparentModals ? 'bg-zinc-900/60' : 'bg-zinc-900'
            }`}
            style={transparentModals ? { backdropFilter: `blur(${blurAmount}px)`, WebkitBackdropFilter: `blur(${blurAmount}px)` } : {}}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6 relative">
              <h2 className="text-lg font-semibold text-zinc-100 tracking-wide text-center w-full absolute pointer-events-none">{title}</h2>
              <div className="flex-1"></div>
              <button
                onClick={onClose}
                className="p-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-full transition-colors relative z-10"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="custom-sketch-picker flex-1 flex flex-col items-center justify-center sm:block">
              <SketchPicker
                color={color === 'transparent' ? 'rgba(0,0,0,0)' : color}
                onChange={handleChange}
                disableAlpha={false}
                presetColors={[
                  '#ffffff', '#e11d48', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', 'transparent', '#121212'
                ]}
                styles={{
                  default: {
                    picker: {
                      background: 'transparent',
                      padding: '0',
                      boxShadow: 'none',
                      borderRadius: '0',
                      border: 'none',
                    }
                  }
                }}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return createPortal(modalContent, document.body);
}
