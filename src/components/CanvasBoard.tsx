import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Stage, Layer, Rect, Circle, Arrow, Line, Path, Transformer, Image } from 'react-konva';
import useImage from 'use-image';
import { v4 as uuidv4 } from 'uuid';
import { Shape, ToolType, ToolbarPosition, ZoomPosition, UndoRedoPosition, ImageShape } from '../types';
import { LanguageCode, translations } from '../i18n';
import { ZoomIn, ZoomOut, Trash2, Copy, ArrowUpToLine, ArrowDownToLine, Lock, Unlock, ClipboardPaste, MousePointer2, Undo2, Redo2 } from 'lucide-react';

const ImageNode = ({ shape, onTransformEnd, onDragEnd, onClick, onTap }: { 
  shape: ImageShape, 
  onTransformEnd: (e: any, id: string) => void, 
  onDragEnd: (e: any, id: string) => void,
  onClick: (e: any) => void,
  onTap: (e: any) => void
}) => {
  const [image] = useImage(shape.src);
  return (
    <Image
      id={shape.id}
      image={image}
      x={shape.x}
      y={shape.y}
      width={shape.width}
      height={shape.height}
      draggable={!shape.isLocked}
      onDragEnd={(e) => onDragEnd(e, shape.id)}
      onTransformEnd={(e) => onTransformEnd(e, shape.id)}
      onClick={onClick}
      onTap={onTap}
      scaleX={shape.scaleX || 1}
      scaleY={shape.scaleY || 1}
      rotation={shape.rotation || 0}
    />
  );
};

interface CanvasBoardProps {
  language: LanguageCode;
  activeTool: ToolType;
  strokeColor: string;
  fillColor: string;
  strokeWidth: number;
  cornerRadius: number;
  shapes: Shape[];
  setShapes: React.Dispatch<React.SetStateAction<Shape[]>>;
  commitHistory: (shapes: Shape[]) => void;
  onExportRef: React.MutableRefObject<(() => void) | null>;
  onGetImageRef?: React.MutableRefObject<((selectedIds?: string[]) => string | null) | null>;
  minZoom: number;
  maxZoom: number;
  backgroundColor: string;
  backgroundPattern: 'dots' | 'lines';
  backgroundPatternColor: string;
  toolbarPosition: ToolbarPosition;
  zoomPosition: ZoomPosition;
  selectedIds: string[];
  setSelectedIds: (ids: string[]) => void;
  separateUndoRedo?: boolean;
  undoRedoPosition?: UndoRedoPosition;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  transparentModals?: boolean;
  blurAmount?: number;
  transparentElements?: string[];
}

export function CanvasBoard({
  activeTool,
  strokeColor,
  fillColor,
  strokeWidth,
  cornerRadius,
  shapes,
  setShapes,
  commitHistory,
  onExportRef,
  onGetImageRef,
  minZoom,
  maxZoom,
  backgroundColor,
  backgroundPattern,
  backgroundPatternColor,
  toolbarPosition,
  zoomPosition,
  selectedIds,
  setSelectedIds,
  language,
  separateUndoRedo,
  undoRedoPosition,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  transparentModals,
  blurAmount = 10,
  transparentElements = [],
}: CanvasBoardProps) {
  const t = translations[language];
  const stageRef = useRef<any>(null);
  const layerRef = useRef<any>(null);
  const transformerRef = useRef<any>(null);
  const eraserCursorRef = useRef<any>(null);
  const isDrawingRef = useRef(false);
  const hasErasedRef = useRef(false);
  const longPressTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const longPressTriggeredRef = useRef(false);
  const touchStartPosRef = useRef<{x: number, y: number} | null>(null);
  const [stageConfig, setStageConfig] = useState({ x: 0, y: 0, scale: 1 });
  const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });
  const [clipboard, setClipboard] = useState<Shape[]>([]);

  const patternImage = React.useMemo(() => createGridPattern(backgroundPattern, backgroundPatternColor), [backgroundPattern, backgroundPatternColor]);

  useEffect(() => {
    const handleResize = () => {
      setDimensions({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    onExportRef.current = () => {
      if (stageRef.current) {
        const uri = stageRef.current.toDataURL({ pixelRatio: 2 });
        const link = document.createElement('a');
        link.download = 'board-export.png';
        link.href = uri;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    };
  }, [onExportRef]);

  useEffect(() => {
    if (onGetImageRef) {
      onGetImageRef.current = (targetIds?: string[]) => {
        if (stageRef.current) {
          // Temporarily hide transformer for clean export
          const currentNodes = transformerRef.current?.nodes() || [];
          if (transformerRef.current) {
            transformerRef.current.nodes([]);
            transformerRef.current.getLayer().batchDraw();
          }
          
          let uri: string;
          
          if (targetIds && targetIds.length > 0) {
            // Find all nodes
            const nodes = targetIds.map(id => layerRef.current.findOne(`#${id}`)).filter(Boolean);
            
            if (nodes.length > 0) {
              // Get combined bounding box
              let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
              nodes.forEach(node => {
                const box = node.getClientRect();
                minX = Math.min(minX, box.x);
                minY = Math.min(minY, box.y);
                maxX = Math.max(maxX, box.x + box.width);
                maxY = Math.max(maxY, box.y + box.height);
              });
              
              const padding = 20;
              uri = stageRef.current.toDataURL({
                x: minX - padding,
                y: minY - padding,
                width: (maxX - minX) + padding * 2,
                height: (maxY - minY) + padding * 2,
                pixelRatio: 2
              });
            } else {
              uri = stageRef.current.toDataURL({ pixelRatio: 2 });
            }
          } else {
            uri = stageRef.current.toDataURL({ pixelRatio: 2 });
          }
          
          // Restore transformer
          if (transformerRef.current) {
            transformerRef.current.nodes(currentNodes);
            transformerRef.current.getLayer().batchDraw();
          }
          
          return uri;
        }
        return null;
      };
    }
  }, [onGetImageRef]);

  // Handle Transformer attachment
  useEffect(() => {
    if (activeTool === 'select' && selectedIds.length > 0 && transformerRef.current) {
      const nodes = selectedIds.map(id => layerRef.current.findOne(`#${id}`)).filter(Boolean);
      transformerRef.current.nodes(nodes);
      transformerRef.current.getLayer().batchDraw();
    } else if (transformerRef.current) {
      transformerRef.current.nodes([]);
      transformerRef.current.getLayer().batchDraw();
    }
  }, [selectedIds, activeTool, shapes]);

  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; shapeIds: string[] } | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent deleting if typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if ((e.key === 'Backspace' || e.key === 'Delete') && selectedIds.length > 0) {
        const newShapes = shapes.filter((s) => !selectedIds.includes(s.id));
        setShapes(newShapes);
        commitHistory(newShapes);
        setSelectedIds([]);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIds, shapes, commitHistory]);

  const eraseAtPointer = (stage: any) => {
    const pointerPos = stage.getPointerPosition();
    if (!pointerPos) return;

    const radius = strokeWidth / 2;
    const pointsToCheck = [
      pointerPos,
      { x: pointerPos.x - radius, y: pointerPos.y },
      { x: pointerPos.x + radius, y: pointerPos.y },
      { x: pointerPos.x, y: pointerPos.y - radius },
      { x: pointerPos.x, y: pointerPos.y + radius },
      { x: pointerPos.x - radius * 0.7, y: pointerPos.y - radius * 0.7 },
      { x: pointerPos.x + radius * 0.7, y: pointerPos.y - radius * 0.7 },
      { x: pointerPos.x - radius * 0.7, y: pointerPos.y + radius * 0.7 },
      { x: pointerPos.x + radius * 0.7, y: pointerPos.y + radius * 0.7 },
    ];

    const idsToRemove = new Set<string>();

    pointsToCheck.forEach(pt => {
      const shape = stage.getIntersection(pt);
      if (shape) {
        const id = shape.id();
        if (id && id !== 'background' && id !== 'eraser-cursor') {
          idsToRemove.add(id);
        }
      }
    });

    if (idsToRemove.size > 0) {
      setShapes(prev => {
        const next = prev.filter(s => {
          if (idsToRemove.has(s.id) && !s.isLocked) {
            hasErasedRef.current = true;
            return false;
          }
          return true;
        });
        return next;
      });
    }
  };

  const handleMouseDown = (e: any) => {
    if (e.evt.button === 2) return; // Ignore right click
    setContextMenu(null);
    longPressTriggeredRef.current = false;

    if (e.evt.pointerType === 'touch' || e.evt.touches) {
      const touch = e.evt.touches ? e.evt.touches[0] : e.evt;
      const clientX = touch.clientX || e.evt.clientX;
      const clientY = touch.clientY || e.evt.clientY;
      touchStartPosRef.current = { x: clientX, y: clientY };

      longPressTimeoutRef.current = setTimeout(() => {
        longPressTriggeredRef.current = true;
        if (activeTool === 'select') {
          const isElement = e.target !== stageRef.current && e.target.id() !== 'background';
          let currentSelectedIds = selectedIds;

          if (isElement) {
            const shapeId = e.target.id();
            if (shapeId && shapeId !== 'eraser-cursor') {
              if (!selectedIds.includes(shapeId)) {
                setSelectedIds([shapeId]);
                currentSelectedIds = [shapeId];
              }
            }
          }

          let x = clientX;
          let y = clientY;
          const menuWidth = 180;
          const menuHeight = 280;

          if (x + menuWidth > window.innerWidth) {
            x = window.innerWidth - menuWidth - 10;
          }
          if (y + menuHeight > window.innerHeight) {
            y = window.innerHeight - menuHeight - 10;
          }

          if (currentSelectedIds.length > 0) {
            setContextMenu({
              x,
              y,
              shapeIds: currentSelectedIds,
            });
          } else {
            setContextMenu({
              x,
              y,
              shapeIds: [],
            });
          }
        }
      }, 500);
    }

    if (e.evt.touches && e.evt.touches.length > 1) {
      if (longPressTimeoutRef.current) clearTimeout(longPressTimeoutRef.current);
      return;
    }
    
    if (activeTool === 'pan') return;

    const isElement = e.target !== stageRef.current && e.target.id() !== 'background';
    if (activeTool === 'select') {
      // Don't clear selection immediately on pointer down for touch, let onTap handle it
      if (!isElement && e.evt.pointerType !== 'touch' && !e.evt.touches) {
        setSelectedIds([]);
      }
      return;
    }

    if (activeTool === 'eraser') {
      isDrawingRef.current = true;
      hasErasedRef.current = false;
      eraseAtPointer(e.target.getStage());
      return;
    }

    isDrawingRef.current = true;
    const pos = e.target.getStage().getRelativePointerPosition();
    const id = uuidv4();

    let newShape: Shape;
    const baseProps = {
      id,
      x: pos.x,
      y: pos.y,
      stroke: strokeColor,
      strokeWidth,
      fill: fillColor === 'transparent' ? undefined : fillColor,
    };

    switch (activeTool) {
      case 'rectangle':
        newShape = { ...baseProps, type: 'rectangle', width: 0, height: 0, cornerRadius };
        break;
      case 'circle':
        newShape = { ...baseProps, type: 'circle', radius: 0 };
        break;
      case 'arrow':
        newShape = { ...baseProps, type: 'arrow', points: [0, 0, 0, 0] };
        break;
      case 'line':
        newShape = { ...baseProps, type: 'line', points: [0, 0, 0, 0] };
        break;
      default:
        return;
    }

    setShapes((prevShapes) => [...prevShapes, newShape]);
  };

  const handlePointerLeave = () => {
    if (activeTool === 'eraser' && eraserCursorRef.current) {
      eraserCursorRef.current.hide();
      eraserCursorRef.current.getLayer().batchDraw();
    }
  };

  const handleMouseMove = (e: any) => {
    if (longPressTimeoutRef.current && touchStartPosRef.current) {
      const touch = e.evt.touches ? e.evt.touches[0] : e.evt;
      const clientX = touch ? touch.clientX : e.evt.clientX;
      const clientY = touch ? touch.clientY : e.evt.clientY;
      const dist = Math.sqrt(Math.pow(clientX - touchStartPosRef.current.x, 2) + Math.pow(clientY - touchStartPosRef.current.y, 2));
      if (dist > 10) {
        clearTimeout(longPressTimeoutRef.current);
        longPressTimeoutRef.current = null;
      }
    }

    if (e.evt.touches && e.evt.touches.length > 1) return;

    const stage = e.target.getStage();
    const point = stage.getRelativePointerPosition();

    if (activeTool === 'eraser' && eraserCursorRef.current) {
      eraserCursorRef.current.show();
      eraserCursorRef.current.position({ x: point.x, y: point.y });
      eraserCursorRef.current.getLayer().batchDraw();
    }

    if (!isDrawingRef.current || activeTool === 'select' || activeTool === 'pan') return;

    if (activeTool === 'eraser') {
      eraseAtPointer(stage);
      return;
    }

    setShapes((prevShapes) => {
      const lastShape = { ...prevShapes[prevShapes.length - 1] };

      switch (lastShape.type) {
        case 'rectangle':
          lastShape.width = point.x - lastShape.x;
          lastShape.height = point.y - lastShape.y;
          break;
        case 'circle':
          const dx = point.x - lastShape.x;
          const dy = point.y - lastShape.y;
          lastShape.radius = Math.sqrt(dx * dx + dy * dy);
          break;
        case 'arrow':
          lastShape.points = [0, 0, point.x - lastShape.x, point.y - lastShape.y];
          break;
        case 'line':
          lastShape.points = lastShape.points.concat([point.x - lastShape.x, point.y - lastShape.y]);
          break;
      }

      const newShapes = [...prevShapes];
      newShapes[newShapes.length - 1] = lastShape as Shape;
      return newShapes;
    });
  };

  const handleMouseUp = () => {
    if (longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
      longPressTimeoutRef.current = null;
    }

    if (isDrawingRef.current) {
      isDrawingRef.current = false;
      if (activeTool === 'eraser') {
        if (hasErasedRef.current) {
          setShapes((prevShapes) => {
            setTimeout(() => commitHistory(prevShapes), 0);
            return prevShapes;
          });
          hasErasedRef.current = false;
        }
      } else {
        setShapes((prevShapes) => {
          setTimeout(() => commitHistory(prevShapes), 0);
          return prevShapes;
        });
      }
    }
  };

  const lastDistRef = useRef<number>(0);
  const initialPinchRef = useRef<{
    dist: number;
    scale: number;
    center: { x: number; y: number };
    stagePos: { x: number; y: number };
  } | null>(null);

  const zoomToPoint = (newScale: number, point: { x: number; y: number }) => {
    const stage = stageRef.current;
    if (!stage) return;

    newScale = Math.max(minZoom, Math.min(newScale, maxZoom));
    const oldScale = stage.scaleX();
    const currentPos = { x: stage.x(), y: stage.y() };

    const pointTo = {
      x: (point.x - currentPos.x) / oldScale,
      y: (point.y - currentPos.y) / oldScale,
    };

    const newPos = {
      x: point.x - pointTo.x * newScale,
      y: point.y - pointTo.y * newScale,
    };

    setStageConfig({
      scale: newScale,
      x: newPos.x,
      y: newPos.y
    });
  };

  const handleZoom = (direction: 'in' | 'out') => {
    const scaleBy = 1.2;
    let newScale = direction === 'in' ? stageConfig.scale * scaleBy : stageConfig.scale / scaleBy;
    newScale = Math.max(minZoom, Math.min(newScale, maxZoom));
    const center = { x: dimensions.width / 2, y: dimensions.height / 2 };
    zoomToPoint(newScale, center);
  };

  const handleZoomSlider = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newScale = parseFloat(e.target.value);
    const center = { x: dimensions.width / 2, y: dimensions.height / 2 };
    zoomToPoint(newScale, center);
  };

  const handleResetZoom = () => {
    const center = { x: dimensions.width / 2, y: dimensions.height / 2 };
    zoomToPoint(1, center);
  };

  const handleTouchMove = (e: any) => {
    const touch1 = e.evt.touches?.[0];
    const touch2 = e.evt.touches?.[1];

    if (touch1 && touch2) {
      e.evt.preventDefault();
      
      if (activeTool !== 'pan') return;

      const stage = stageRef.current;
      if (!stage) return;

      if (stage.isDragging()) {
        stage.stopDrag();
      }

      if (isDrawingRef.current) {
        isDrawingRef.current = false;
      }

      const dist = Math.sqrt(
        Math.pow(touch2.clientX - touch1.clientX, 2) +
        Math.pow(touch2.clientY - touch1.clientY, 2)
      );

      const center = {
        x: (touch1.clientX + touch2.clientX) / 2,
        y: (touch1.clientY + touch2.clientY) / 2,
      };

      if (!initialPinchRef.current) {
        initialPinchRef.current = {
          dist,
          scale: stageConfig.scale,
          center,
          stagePos: { x: stageConfig.x, y: stageConfig.y }
        };
        return;
      }

      const { dist: startDist, scale: startScale, center: startCenter, stagePos: startStagePos } = initialPinchRef.current;

      // Calculate new scale based on initial distance
      let newScale = startScale * (dist / startDist);
      newScale = Math.max(minZoom, Math.min(newScale, maxZoom));

      // The point on the stage that was at startCenter should now be at current center
      // Point on stage (in stage coords) = (screenPos - stagePos) / scale
      const pointOnStage = {
        x: (startCenter.x - startStagePos.x) / startScale,
        y: (startCenter.y - startStagePos.y) / startScale,
      };

      const newPos = {
        x: center.x - pointOnStage.x * newScale,
        y: center.y - pointOnStage.y * newScale,
      };

      setStageConfig({
        scale: newScale,
        x: newPos.x,
        y: newPos.y
      });
    }
  };

  const handleTouchEnd = () => {
    if (longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
      longPressTimeoutRef.current = null;
    }
    initialPinchRef.current = null;
  };

  const handleWheel = (e: any) => {
    e.evt.preventDefault();
    const scaleBy = 1.1;
    const stage = e.target.getStage();
    const oldScale = stage.scaleX();
    const pointer = stage.getPointerPosition();

    // How to scale? Zoom in/out
    let newScale = e.evt.deltaY > 0 ? oldScale / scaleBy : oldScale * scaleBy;
    
    // Limit scale
    newScale = Math.max(minZoom, Math.min(newScale, maxZoom));

    zoomToPoint(newScale, pointer);
  };

  const handleDragEnd = (e: any, id: string) => {
    if (activeTool !== 'select') return;
    
    // If multiple items are selected, they are all being dragged together by Konva's Transformer/Stage logic if handled correctly,
    // but here we need to update all selected shapes' positions.
    // Actually, Konva's Transformer handles the visual movement, but we need to update the state.
    
    const isSelected = selectedIds.includes(id);
    const targetIds = isSelected ? selectedIds : [id];
    
    const newShapes = shapes.map((shape) => {
      if (targetIds.includes(shape.id)) {
        const node = layerRef.current.findOne(`#${shape.id}`);
        if (node) {
          return {
            ...shape,
            x: node.x(),
            y: node.y(),
          };
        }
      }
      return shape;
    });
    
    setShapes(newShapes);
    commitHistory(newShapes);
  };

  const handleTransformEnd = (e: any, id: string) => {
    const isSelected = selectedIds.includes(id);
    const targetIds = isSelected ? selectedIds : [id];

    const newShapes = shapes.map((shape) => {
      if (targetIds.includes(shape.id)) {
        const node = layerRef.current.findOne(`#${shape.id}`);
        if (node) {
          return {
            ...shape,
            x: node.x(),
            y: node.y(),
            scaleX: node.scaleX(),
            scaleY: node.scaleY(),
            rotation: node.rotation(),
          };
        }
      }
      return shape;
    });
    setShapes(newShapes);
    commitHistory(newShapes);
  };

  const handleContextMenu = (e: any) => {
    e.evt.preventDefault();
    if (activeTool !== 'select') return;

    const menuWidth = 180;
    const menuHeight = 280;
    let x = e.evt.clientX;
    let y = e.evt.clientY;

    if (x + menuWidth > window.innerWidth) {
      x = window.innerWidth - menuWidth - 10;
    }
    if (y + menuHeight > window.innerHeight) {
      y = window.innerHeight - menuHeight - 10;
    }

    const isElement = e.target !== stageRef.current && e.target.id() !== 'background';
    if (isElement) {
      const shapeId = e.target.id();
      if (shapeId && shapeId !== 'eraser-cursor') {
        if (!selectedIds.includes(shapeId)) {
          setSelectedIds([shapeId]);
        }
        setContextMenu({
          x,
          y,
          shapeIds: selectedIds.includes(shapeId) ? selectedIds : [shapeId],
        });
      }
    } else {
      if (selectedIds.length > 0) {
        setContextMenu({
          x,
          y,
          shapeIds: selectedIds,
        });
      } else {
        setContextMenu({
          x,
          y,
          shapeIds: [],
        });
      }
    }
  };

  const handleCopy = (ids: string[]) => {
    const selectedShapes = shapes.filter(s => ids.includes(s.id));
    setClipboard(selectedShapes);
    setContextMenu(null);
  };

  const handlePaste = (x: number, y: number) => {
    if (clipboard.length === 0) return;
    
    const minX = Math.min(...clipboard.map(s => s.x));
    const minY = Math.min(...clipboard.map(s => s.y));
    
    const newShapes = clipboard.map(shape => ({
      ...shape,
      id: uuidv4(),
      x: shape.x - minX + (x - stageConfig.x) / stageConfig.scale,
      y: shape.y - minY + (y - stageConfig.y) / stageConfig.scale,
    }));
    
    const updatedShapes = [...shapes, ...newShapes];
    setShapes(updatedShapes);
    commitHistory(updatedShapes);
    setSelectedIds(newShapes.map(s => s.id));
    setContextMenu(null);
  };

  const handleSelectAll = () => {
    setSelectedIds(shapes.map(s => s.id));
    setContextMenu(null);
  };

  const handleDelete = (ids: string[]) => {
    const newShapes = shapes.filter((s) => !ids.includes(s.id));
    setShapes(newShapes);
    commitHistory(newShapes);
    setSelectedIds(selectedIds.filter(id => !ids.includes(id)));
    setContextMenu(null);
  };

  const handleBringToFront = (ids: string[]) => {
    const selectedShapes = shapes.filter((s) => ids.includes(s.id));
    const otherShapes = shapes.filter((s) => !ids.includes(s.id));
    const newShapes = [...otherShapes, ...selectedShapes];
    setShapes(newShapes);
    commitHistory(newShapes);
    setContextMenu(null);
  };

  const handleSendToBack = (ids: string[]) => {
    const selectedShapes = shapes.filter((s) => ids.includes(s.id));
    const otherShapes = shapes.filter((s) => !ids.includes(s.id));
    const newShapes = [...selectedShapes, ...otherShapes];
    setShapes(newShapes);
    commitHistory(newShapes);
    setContextMenu(null);
  };

  const handleDuplicate = (ids: string[]) => {
    const selectedShapes = shapes.filter((s) => ids.includes(s.id));
    const newDuplicates = selectedShapes.map(shape => ({
      ...shape,
      id: uuidv4(),
      x: shape.x + 20,
      y: shape.y + 20
    }));
    const newShapes = [...shapes, ...newDuplicates];
    setShapes(newShapes);
    commitHistory(newShapes);
    setSelectedIds(newDuplicates.map(d => d.id));
    setContextMenu(null);
  };

  const handleToggleLock = (ids: string[]) => {
    const allLocked = shapes.filter(s => ids.includes(s.id)).every(s => s.isLocked);
    const newShapes = shapes.map((shape) => {
      if (ids.includes(shape.id)) {
        return { ...shape, isLocked: !allLocked };
      }
      return shape;
    });
    setShapes(newShapes);
    commitHistory(newShapes);
    setContextMenu(null);
  };

  const isAnyLocked = shapes.filter(s => selectedIds.includes(s.id)).some(s => s.isLocked);

  return (
    <div className="w-full h-full bg-transparent overflow-hidden relative touch-none" style={{ cursor: activeTool === 'pan' ? 'grab' : activeTool === 'select' ? 'default' : activeTool === 'eraser' ? 'none' : 'crosshair' }}>
      {contextMenu && (
        <div
          className="absolute z-50 bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl py-2 min-w-[160px] overflow-hidden"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onContextMenu={(e) => e.preventDefault()}
        >
          {contextMenu.shapeIds.length > 0 ? (
            <>
              <button
                className="w-full text-left px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white flex items-center gap-2"
                onClick={() => handleBringToFront(contextMenu.shapeIds)}
              >
                <ArrowUpToLine size={16} /> {t.bringToFront}
              </button>
              <button
                className="w-full text-left px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white flex items-center gap-2"
                onClick={() => handleSendToBack(contextMenu.shapeIds)}
              >
                <ArrowDownToLine size={16} /> {t.sendToBack}
              </button>
              <button
                className="w-full text-left px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white flex items-center gap-2"
                onClick={() => handleCopy(contextMenu.shapeIds)}
              >
                <Copy size={16} /> {t.copy}
              </button>
              <button
                className="w-full text-left px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white flex items-center gap-2"
                onClick={() => handleDuplicate(contextMenu.shapeIds)}
              >
                <Copy size={16} className="opacity-50" /> {t.duplicate}
              </button>
              <button
                className="w-full text-left px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white flex items-center gap-2"
                onClick={() => handleToggleLock(contextMenu.shapeIds)}
              >
                {shapes.filter(s => contextMenu.shapeIds.includes(s.id)).every(s => s.isLocked) ? (
                  <><Unlock size={16} /> {t.unlock}</>
                ) : (
                  <><Lock size={16} /> {t.lock}</>
                )}
              </button>
              <div className="h-px bg-zinc-800 my-1"></div>
              <button
                className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 hover:text-red-300 flex items-center gap-2"
                onClick={() => handleDelete(contextMenu.shapeIds)}
              >
                <Trash2 size={16} /> {t.delete}
              </button>
            </>
          ) : (
            <>
              <button
                className="w-full text-left px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white flex items-center gap-2 disabled:opacity-30 disabled:hover:bg-transparent"
                onClick={() => handlePaste(contextMenu.x, contextMenu.y)}
                disabled={clipboard.length === 0}
              >
                <ClipboardPaste size={16} /> {t.paste}
              </button>
              <button
                className="w-full text-left px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white flex items-center gap-2"
                onClick={handleSelectAll}
              >
                <MousePointer2 size={16} /> {t.selectAll}
              </button>
            </>
          )}
        </div>
      )}
      {(() => {
        const isZoomTransparent = transparentModals && transparentElements.includes('zoom');
        return (
          <div className={`absolute flex items-center gap-1 border border-zinc-800 p-1.5 rounded-xl shadow-2xl z-40 transition-all duration-300 ${
            isZoomTransparent ? 'bg-zinc-900/60' : 'bg-zinc-900/90 backdrop-blur'
          } ${
            zoomPosition.split('-')[0] === 'top' 
              ? (toolbarPosition === 'top' ? 'top-20' : 'top-4') 
              : (toolbarPosition === 'bottom' ? 'bottom-20' : 'bottom-4')
          } ${
            zoomPosition.split('-')[1] === 'left' 
              ? (toolbarPosition === 'left' ? 'left-20' : 'left-4') 
              : (toolbarPosition === 'right' ? 'right-20' : 'right-4')
          }`}
          style={isZoomTransparent ? { backdropFilter: `blur(${blurAmount}px)`, WebkitBackdropFilter: `blur(${blurAmount}px)` } : {}}
          >
            <button onClick={() => handleZoom('out')} className="p-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-lg transition-colors" title={t.zoomOut}>
              <ZoomOut size={18} />
            </button>
            <button onClick={() => handleZoom('in')} className="p-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-lg transition-colors" title={t.zoomIn}>
              <ZoomIn size={18} />
            </button>
            <button onClick={handleResetZoom} className="px-2 py-1 text-xs font-mono text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-lg transition-colors min-w-[3rem]" title={t.resetZoom}>
              {Math.round(stageConfig.scale * 100)}%
            </button>
          </div>
        );
      })()}
      {separateUndoRedo && undoRedoPosition && (() => {
        const isUndoRedoTransparent = transparentModals && transparentElements.includes('undoRedo');
        return (
          <div className={`absolute flex items-center gap-1 border border-zinc-800 p-1.5 rounded-xl shadow-2xl z-40 transition-all duration-300 ${
            isUndoRedoTransparent ? 'bg-zinc-900/60' : 'bg-zinc-900/90 backdrop-blur'
          } ${
            undoRedoPosition.split('-')[0] === 'top' 
              ? (toolbarPosition === 'top' ? 'top-20' : 'top-4') 
              : (toolbarPosition === 'bottom' ? 'bottom-20' : 'bottom-4')
          } ${
            undoRedoPosition.split('-')[1] === 'left' 
              ? (toolbarPosition === 'left' ? 'left-20' : 'left-4') 
              : (toolbarPosition === 'right' ? 'right-20' : 'right-4')
          } ${
            undoRedoPosition === zoomPosition ? (
              undoRedoPosition.split('-')[0] === 'top' ? 'mt-14' : 'mb-14'
            ) : ''
          }`}
          style={isUndoRedoTransparent ? { backdropFilter: `blur(${blurAmount}px)`, WebkitBackdropFilter: `blur(${blurAmount}px)` } : {}}
          >
            <button
              onClick={onUndo}
              disabled={!canUndo}
              className={`p-1.5 rounded-lg transition-colors ${canUndo ? 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100' : 'text-zinc-700 cursor-not-allowed'}`}
              title={t.undo}
            >
              <Undo2 size={18} />
            </button>
            <button
              onClick={onRedo}
              disabled={!canRedo}
              className={`p-1.5 rounded-lg transition-colors ${canRedo ? 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100' : 'text-zinc-700 cursor-not-allowed'}`}
              title={t.redo}
            >
              <Redo2 size={18} />
            </button>
          </div>
        );
      })()}
      <Stage
        width={dimensions.width}
        height={dimensions.height}
        onPointerDown={handleMouseDown}
        onPointerMove={handleMouseMove}
        onPointerUp={handleMouseUp}
        onPointerLeave={handlePointerLeave}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onWheel={handleWheel}
        onContextMenu={handleContextMenu}
        onClick={(e: any) => {
          if ((e.evt as any).pointerType !== 'touch' && !(e.evt as any).touches) return; // Handled by pointerdown for mouse
          const isElement = e.target !== stageRef.current && e.target.id() !== 'background';
          if (activeTool === 'select' && !isElement) {
            setSelectedIds([]);
          }
        }}
        onTap={(e) => {
          if (longPressTriggeredRef.current) return;
          const isElement = e.target !== stageRef.current && e.target.id() !== 'background';
          if (activeTool === 'select' && !isElement) {
            setSelectedIds([]);
          }
        }}
        draggable={activeTool === 'pan' && !initialPinchRef.current}
        x={stageConfig.x}
        y={stageConfig.y}
        scaleX={stageConfig.scale}
        scaleY={stageConfig.scale}
        onDragEnd={(e) => {
          if (activeTool === 'pan') {
            setStageConfig({
              ...stageConfig,
              x: e.target.x(),
              y: e.target.y()
            });
          }
        }}
        ref={stageRef}
      >
        <Layer>
          {/* Background color */}
          <Rect
            id="background"
            x={-stageConfig.x / stageConfig.scale}
            y={-stageConfig.y / stageConfig.scale}
            width={dimensions.width / stageConfig.scale}
            height={dimensions.height / stageConfig.scale}
            fill={backgroundColor}
            listening={false}
          />
          {/* Grid background */}
          <Rect
            x={-stageConfig.x / stageConfig.scale}
            y={-stageConfig.y / stageConfig.scale}
            width={dimensions.width / stageConfig.scale}
            height={dimensions.height / stageConfig.scale}
            fillPatternImage={patternImage}
            fillPatternRepeat="repeat"
            fillPatternOffsetX={-stageConfig.x / stageConfig.scale}
            fillPatternOffsetY={-stageConfig.y / stageConfig.scale}
            listening={false}
            opacity={0.3}
          />
        </Layer>
        <Layer ref={layerRef}>
          {shapes.map((shape) => {
            const isSelected = selectedIds.includes(shape.id);
            const commonProps = {
              id: shape.id,
              x: shape.x,
              y: shape.y,
              stroke: shape.stroke,
              strokeWidth: shape.strokeWidth,
              fill: shape.fill,
              draggable: activeTool === 'select' && !shape.isLocked,
              onClick: (e: any) => {
                if (activeTool === 'select') {
                  const isShift = e.evt.shiftKey;
                  if (isShift) {
                    if (isSelected) {
                      setSelectedIds(selectedIds.filter(id => id !== shape.id));
                    } else {
                      setSelectedIds([...selectedIds, shape.id]);
                    }
                  } else {
                    setSelectedIds([shape.id]);
                  }
                }
              },
              onTap: (e: any) => {
                if (activeTool === 'select') {
                  setSelectedIds([shape.id]);
                }
              },
              onDragEnd: (e: any) => {
                if (shape.isLocked) return;
                handleDragEnd(e, shape.id);
              },
              onTransformEnd: (e: any) => {
                if (shape.isLocked) return;
                handleTransformEnd(e, shape.id);
              },
              rotation: shape.rotation || 0,
              scaleX: shape.scaleX || 1,
              scaleY: shape.scaleY || 1,
              dash: shape.dash,
              strokeScaleEnabled: false,
            };

            switch (shape.type) {
              case 'rectangle':
                return <Rect key={shape.id} {...commonProps} width={shape.width} height={shape.height} cornerRadius={shape.cornerRadius} />;
              case 'circle':
                return <Circle key={shape.id} {...commonProps} radius={shape.radius} />;
              case 'arrow':
                return <Arrow key={shape.id} {...commonProps} points={shape.points} pointerLength={10} pointerWidth={10} />;
              case 'line':
                return <Line key={shape.id} {...commonProps} points={shape.points} tension={shape.tension ?? 0.5} lineCap="round" lineJoin="round" />;
              case 'eraser':
                return <Line key={shape.id} {...commonProps} points={shape.points} tension={shape.tension ?? 0.5} lineCap="round" lineJoin="round" globalCompositeOperation="destination-out" />;
              case 'path':
                return <Path key={shape.id} {...commonProps} data={shape.data} />;
              case 'image':
                return <ImageNode key={shape.id} shape={shape as ImageShape} onTransformEnd={handleTransformEnd} onDragEnd={handleDragEnd} onClick={commonProps.onClick} onTap={commonProps.onTap} />;
              default:
                return null;
            }
          })}
          <Transformer
            ref={transformerRef}
            resizeEnabled={!isAnyLocked}
            rotateEnabled={!isAnyLocked}
            boundBoxFunc={(oldBox, newBox) => {
              // limit resize
              if (newBox.width < 5 || newBox.height < 5) {
                return oldBox;
              }
              return newBox;
            }}
            anchorSize={8}
            anchorCornerRadius={4}
            borderStroke={isAnyLocked ? "#ef4444" : "#6366f1"}
            anchorStroke={isAnyLocked ? "#ef4444" : "#6366f1"}
            anchorFill="#1e1e2e"
          />
        </Layer>
        {activeTool === 'eraser' && (
          <Layer>
            <Circle
              id="eraser-cursor"
              ref={eraserCursorRef}
              radius={strokeWidth / 2}
              stroke="rgba(255, 255, 255, 0.8)"
              strokeWidth={1 / stageConfig.scale}
              fill="rgba(255, 255, 255, 0.2)"
              listening={false}
              visible={false}
            />
          </Layer>
        )}
      </Stage>
    </div>
  );
}

// Helper to create a grid pattern image
function createGridPattern(pattern: 'dots' | 'lines', color: string) {
  if (typeof document === 'undefined') return undefined;
  const canvas = document.createElement('canvas');
  canvas.width = 40;
  canvas.height = 40;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    if (pattern === 'dots') {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(20, 20, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (pattern === 'lines') {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 39.5);
      ctx.lineTo(40, 39.5);
      ctx.stroke();
    }
  }
  return canvas as any;
}
