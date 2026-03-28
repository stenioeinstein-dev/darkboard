import React from 'react';
import { Page, Shape } from '@/types';

interface SidebarProps {
  pages: Page[];
  setPages: React.Dispatch<React.SetStateAction<Page[]>>;
  shapes: Shape[];
  selectedIds: string[];
  setSelectedIds: React.Dispatch<React.SetStateAction<string[]>>;
}

export const Sidebar: React.FC<SidebarProps> = ({ pages, setPages, shapes, selectedIds, setSelectedIds }) => {
  return (
    <div className="w-64 h-full bg-zinc-900 border-r border-zinc-800 flex flex-col">
      <div className="p-4 border-b border-zinc-800">
        <h2 className="text-sm font-medium text-zinc-400 uppercase tracking-wider">Páginas</h2>
        <div className="mt-2 space-y-1">
          {pages.map((page, index) => (
            <div key={page.id} className="px-3 py-2 rounded-lg bg-zinc-800 text-sm text-white">
              Page {index + 1}
            </div>
          ))}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        <h2 className="text-sm font-medium text-zinc-400 uppercase tracking-wider">Camadas</h2>
        <div className="mt-2 space-y-1">
          {shapes.map((shape) => (
            <div 
              key={shape.id} 
              className={`px-3 py-2 rounded-lg text-sm cursor-pointer ${selectedIds.includes(shape.id) ? 'bg-indigo-600 text-white' : 'text-zinc-300 hover:bg-zinc-800'}`}
              onClick={() => setSelectedIds([shape.id])}
            >
              {shape.type.charAt(0).toUpperCase() + shape.type.slice(1)} {shape.id.slice(0, 4)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
