export type ToolType = 'select' | 'pan' | 'rectangle' | 'circle' | 'arrow' | 'line' | 'path' | 'eraser' | 'image';

export interface BaseShape {
  id: string;
  type: ToolType;
  x: number;
  y: number;
  stroke: string;
  strokeWidth: number;
  fill?: string;
  rotation?: number;
  scaleX?: number;
  scaleY?: number;
  dash?: number[];
  isLocked?: boolean;
}

export interface RectangleShape extends BaseShape {
  type: 'rectangle';
  width: number;
  height: number;
  cornerRadius?: number;
}

export interface CircleShape extends BaseShape {
  type: 'circle';
  radius: number;
}

export interface ArrowShape extends BaseShape {
  type: 'arrow';
  points: number[];
}

export interface LineShape extends BaseShape {
  type: 'line' | 'eraser';
  points: number[];
  tension?: number;
}

export interface PathShape extends BaseShape {
  type: 'path';
  data: string;
}

export interface ImageShape extends BaseShape {
  type: 'image';
  src: string;
  width: number;
  height: number;
}

export type Shape = RectangleShape | CircleShape | ArrowShape | LineShape | PathShape | ImageShape;

export type ToolbarPosition = 'top' | 'bottom' | 'left' | 'right';

export type ZoomPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export type UndoRedoPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export interface Page {
  id: string;
  name?: string;
  shapes?: Shape[];
}
