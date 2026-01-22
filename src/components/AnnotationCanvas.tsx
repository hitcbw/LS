// components/AnnotationCanvas.tsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Stage, Layer, Image as KonvaImage, Rect, Circle, Line, Transformer } from 'react-konva';
import Konva from 'konva';
import { Button, Space, Tooltip, Select } from 'antd';
import {
  BorderOuterOutlined,
  HighlightOutlined,
  ScissorOutlined,
  EyeOutlined,
  EyeInvisibleOutlined,
  PlusOutlined,
  MinusOutlined,
  RotateLeftOutlined,
  RotateRightOutlined
} from '@ant-design/icons';
import { ToolState } from '../types';

const { Option } = Select;

interface AnnotationCanvasProps {
  imageUrl: string;
  width: number;
  height: number;
  toolState: ToolState;
  setToolState: (toolState: ToolState) => void;
  annotations: any[];
  onAnnotationAdd: (annotation: any) => void;
  onAnnotationUpdate: (id: number, data: any) => void;
  onAnnotationDelete: (id: number) => void;
}

// 定义标注类型
interface BaseAnnotation {
  id: number;
  type: 'bbox' | 'polygon' | 'brush';
  label: string;
}

interface BBoxAnnotation extends BaseAnnotation {
  type: 'bbox';
  x: number;
  y: number;
  width: number;
  height: number;
}

interface PolygonAnnotation extends BaseAnnotation {
  type: 'polygon';
  points: Array<{ x: number; y: number }>;
  closed: boolean;
}

interface BrushAnnotation extends BaseAnnotation {
  type: 'brush';
  points: Array<{ x: number; y: number }>;
  brushSize: number;
}

type Annotation = BBoxAnnotation | PolygonAnnotation | BrushAnnotation;

const AnnotationCanvas: React.FC<AnnotationCanvasProps> = ({
  imageUrl,
  width,
  height,
  toolState,
  setToolState,
  annotations,
  onAnnotationAdd,
  onAnnotationUpdate,
  onAnnotationDelete
}) => {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentShape, setCurrentShape] = useState<Annotation | null>(null);
  const [shapes, setShapes] = useState<Annotation[]>([]);
  const [selectedShape, setSelectedShape] = useState<Annotation | null>(null);
  const [showAnnotations, setShowAnnotations] = useState<boolean>(true);

  // 当图片URL变化时，完成当前标注并重置状态
  useEffect(() => {
    // 仅在imageUrl变化时执行此逻辑
    if (currentShape) {
      // 如果当前形状未完成（例如多边形未闭合或画笔未释放），则完成它
      if (currentShape.type === 'polygon' && (currentShape as PolygonAnnotation).points.length >= 3) {
        // 完成多边形
        const completedPolygon: PolygonAnnotation = {
          ...currentShape as PolygonAnnotation,
          closed: true
        };
        setShapes(prev => [...prev, completedPolygon]);
      } else if (currentShape.type === 'brush' && (currentShape as BrushAnnotation).points.length > 0) {
        // 完成画笔轨迹
        setShapes(prev => [...prev, currentShape as BrushAnnotation]);
      } else if (currentShape.type === 'bbox') {
        // 完成矩形（如果尺寸足够大）
        const bbox = currentShape as BBoxAnnotation;
        if (Math.abs(bbox.width) > 5 && Math.abs(bbox.height) > 5) {
          const finalBbox: BBoxAnnotation = {
            ...bbox,
            width: Math.abs(bbox.width),
            height: Math.abs(bbox.height),
            x: bbox.width < 0 ? bbox.x + bbox.width : bbox.x,
            y: bbox.height < 0 ? bbox.y + bbox.height : bbox.y
          };
          setShapes(prev => [...prev, finalBbox]);
        }
      }
    }

    // 保存所有标注到父组件
    [...shapes, currentShape].filter((shape): shape is Annotation => shape !== null).forEach(shape => {
      if (shape.type === 'bbox') {
        onAnnotationAdd({
          type: 'bbox',
          x: (shape as BBoxAnnotation).x,
          y: (shape as BBoxAnnotation).y,
          width: (shape as BBoxAnnotation).width,
          height: (shape as BBoxAnnotation).height,
          label: shape.label,
          id: shape.id
        });
      } else if (shape.type === 'polygon') {
        onAnnotationAdd({
          type: 'polygon',
          points: (shape as PolygonAnnotation).points,
          label: shape.label,
          id: shape.id
        });
      } else if (shape.type === 'brush') {
        onAnnotationAdd({
          type: 'brush',
          points: (shape as BrushAnnotation).points,
          label: shape.label,
          id: shape.id
        });
      }
    });

    // 重置状态
    setCurrentShape(null);
    setSelectedShape(null);
    setIsDrawing(false);
  }, [imageUrl, onAnnotationAdd]); // 添加onAnnotationAdd到依赖数组

  // 同步外部传入的annotations到内部状态
  useEffect(() => {
    // 将外部annotations转换为内部格式
    const convertedShapes: Annotation[] = annotations.map(annotation => {
      if (annotation.type === 'bbox') {
        return {
          id: annotation.id,
          type: 'bbox',
          x: annotation.x,
          y: annotation.y,
          width: annotation.width,
          height: annotation.height,
          label: annotation.label
        } as BBoxAnnotation;
      } else if (annotation.type === 'polygon') {
        return {
          id: annotation.id,
          type: 'polygon',
          points: annotation.points,
          label: annotation.label,
          closed: annotation.closed || true
        } as PolygonAnnotation;
      } else if (annotation.type === 'brush') {
        return {
          id: annotation.id,
          type: 'brush',
          points: annotation.points,
          label: annotation.label,
          brushSize: annotation.brushSize || 5
        } as BrushAnnotation;
      }
      return null as any;
    }).filter(Boolean);

    setShapes(convertedShapes);
  }, [JSON.stringify(annotations)]); // 使用JSON.stringify作为依赖，避免引用比较

  // 当前图片URL变化时，确保同步最新的annotations
  useEffect(() => {
    const convertedShapes: Annotation[] = annotations.map(annotation => {
      if (annotation.type === 'bbox') {
        return {
          id: annotation.id,
          type: 'bbox',
          x: annotation.x,
          y: annotation.y,
          width: annotation.width,
          height: annotation.height,
          label: annotation.label
        } as BBoxAnnotation;
      } else if (annotation.type === 'polygon') {
        return {
          id: annotation.id,
          type: 'polygon',
          points: annotation.points,
          label: annotation.label,
          closed: annotation.closed || true
        } as PolygonAnnotation;
      } else if (annotation.type === 'brush') {
        return {
          id: annotation.id,
          type: 'brush',
          points: annotation.points,
          label: annotation.label,
          brushSize: annotation.brushSize || 5
        } as BrushAnnotation;
      }
      return null as any;
    }).filter(Boolean);

    setShapes(convertedShapes);
  }, [imageUrl, JSON.stringify(annotations)]); // 在图片URL变化或annotations变化时同步

  // 更新activePoints状态
  useEffect(() => {
    if (currentShape && currentShape.type === 'polygon') {
      setActivePoints((currentShape as PolygonAnnotation).points);
    } else {
      setActivePoints([]);
    }
  }, [currentShape]);

  // 保存所有标注的函数
  const saveAnnotations = useCallback(() => {
    // 保存当前正在进行的标注
    if (currentShape) {
      if (currentShape.type === 'polygon' && (currentShape as PolygonAnnotation).points.length >= 3) {
        const completedPolygon: PolygonAnnotation = {
          ...currentShape as PolygonAnnotation,
          closed: true
        };
        setShapes(prev => [...prev, completedPolygon]);
      } else if (currentShape.type === 'brush' && (currentShape as BrushAnnotation).points.length > 0) {
        setShapes(prev => [...prev, currentShape as BrushAnnotation]);
      } else if (currentShape.type === 'bbox') {
        const bbox = currentShape as BBoxAnnotation;
        if (Math.abs(bbox.width) > 5 && Math.abs(bbox.height) > 5) {
          const finalBbox: BBoxAnnotation = {
            ...bbox,
            width: Math.abs(bbox.width),
            height: Math.abs(bbox.height),
            x: bbox.width < 0 ? bbox.x + bbox.width : bbox.x,
            y: bbox.height < 0 ? bbox.y + bbox.height : bbox.y
          };
          setShapes(prev => [...prev, finalBbox]);
        }
      }
      setCurrentShape(null);
    }

    // 通知父组件保存所有标注
    [...shapes, currentShape].filter((shape): shape is Annotation => shape !== null).forEach(shape => {
      if (shape.type === 'bbox') {
        onAnnotationAdd({
          type: 'bbox',
          x: (shape as BBoxAnnotation).x,
          y: (shape as BBoxAnnotation).y,
          width: (shape as BBoxAnnotation).width,
          height: (shape as BBoxAnnotation).height,
          label: shape.label,
          id: shape.id
        });
      } else if (shape.type === 'polygon') {
        onAnnotationAdd({
          type: 'polygon',
          points: (shape as PolygonAnnotation).points,
          label: shape.label,
          id: shape.id
        });
      } else if (shape.type === 'brush') {
        onAnnotationAdd({
          type: 'brush',
          points: (shape as BrushAnnotation).points,
          label: shape.label,
          id: shape.id
        });
      }
    });
  }, [currentShape, shapes, onAnnotationAdd]);

  // 键盘事件处理
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+S 保存标注
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        saveAnnotations();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [shapes, currentShape, saveAnnotations]);
  const [rotation, setRotation] = useState(0);
  const stageRef = useRef<Konva.Stage>(null);
  const transformerRef = useRef<Konva.Transformer>(null);
  const [activePoints, setActivePoints] = useState<Array<{x: number, y: number}>>([]);

  // Load image
  useEffect(() => {
    const img = new window.Image();
    img.src = imageUrl;
    img.onload = () => {
      setImage(img);
    };
    img.onerror = () => {
      console.error('Failed to load image:', imageUrl);
    };
  }, [imageUrl]);

  // Update transformer when selected shape changes
  useEffect(() => {
    if (selectedShape && transformerRef.current && stageRef.current) {
      const selectedNode = stageRef.current.findOne(`#shape-${selectedShape.id}`);
      if (selectedNode) {
        transformerRef.current.nodes([selectedNode]);
        transformerRef.current.getLayer()?.batchDraw();
      }
    } else if (transformerRef.current) {
      transformerRef.current.nodes([]);
      transformerRef.current.getLayer()?.batchDraw();
    }
  }, [selectedShape]);

  // Handle mouse down
  const handleMouseDown = (e: Konva.KonvaEvent<MouseEvent>) => {
    if (toolState.currentTool === 'select') {
      // Deselect current shape
      const clickedShape = e.target;
      if (clickedShape && clickedShape.attrs.id) {
        const shapeId = parseInt(clickedShape.attrs.id.split('-')[1]);
        const shape = shapes.find(s => s.id === shapeId);
        if (shape) setSelectedShape(shape);
      } else {
        setSelectedShape(null);
      }
      return;
    }

    if (!image) return;

    const pos = e.target.getStage().getPointerPosition();
    if (!pos) return;

    const x = (pos.x - toolState.canvasPosition.x) / toolState.canvasScale;
    const y = (pos.y - toolState.canvasPosition.y) / toolState.canvasScale;

    if (toolState.currentTool === 'bbox') {
      setIsDrawing(true);
      const newShape: BBoxAnnotation = {
        id: Date.now(),
        type: 'bbox',
        x,
        y,
        width: 0,
        height: 0,
        label: toolState.currentLabel
      };
      setCurrentShape(newShape);
    } else if (toolState.currentTool === 'polygon') {
      // 添加多边形点
      const newPoint = { x, y };
      if (isDrawing && currentShape && currentShape.type === 'polygon') {
        // 正在绘制多边形，添加新点
        const updatedShape: PolygonAnnotation = {
          ...currentShape,
          points: [...currentShape.points, newPoint]
        };
        setCurrentShape(updatedShape);
        setActivePoints(updatedShape.points);
      } else {
        // 开始绘制新多边形
        setIsDrawing(true);
        const newShape: PolygonAnnotation = {
          id: Date.now(),
          type: 'polygon',
          points: [newPoint],
          label: toolState.currentLabel,
          closed: false
        };
        setCurrentShape(newShape);
        setActivePoints([newPoint]);
      }
    } else if (toolState.currentTool === 'brush') {
      // 开始绘制画笔轨迹
      setIsDrawing(true);
      const newShape: BrushAnnotation = {
        id: Date.now(),
        type: 'brush',
        points: [{ x, y }],
        label: toolState.currentLabel,
        brushSize: 5 // 默认画笔大小
      };
      setCurrentShape(newShape);
    }
  };

  // Handle mouse move
  const handleMouseMove = (e: Konva.KonvaEvent<MouseEvent>) => {
    if (!isDrawing || !currentShape || !stageRef.current) return;

    const stage = stageRef.current;
    const point = stage.getPointerPosition();

    if (!point) return;

    const x = (point.x - toolState.canvasPosition.x) / toolState.canvasScale;
    const y = (point.y - toolState.canvasPosition.y) / toolState.canvasScale;

    if (toolState.currentTool === 'bbox' && currentShape.type === 'bbox') {
      const updatedShape: BBoxAnnotation = {
        ...currentShape,
        width: x - currentShape.x,
        height: y - currentShape.y
      };
      setCurrentShape(updatedShape);
    } else if (toolState.currentTool === 'brush' && currentShape.type === 'brush') {
      // 添加画笔轨迹点
      const updatedShape: BrushAnnotation = {
        ...currentShape,
        points: [...currentShape.points, { x, y }]
      };
      setCurrentShape(updatedShape);
    }
  };

  // Handle mouse up
  const handleMouseUp = () => {
    if (isDrawing && currentShape) {
      if (toolState.currentTool === 'bbox' && currentShape.type === 'bbox') {
        setIsDrawing(false);

        // Only add if the shape has minimum size
        if (Math.abs(currentShape.width) > 5 && Math.abs(currentShape.height) > 5) {
          const finalShape: BBoxAnnotation = {
            ...currentShape,
            width: Math.abs(currentShape.width),
            height: Math.abs(currentShape.height),
            x: currentShape.width < 0 ? currentShape.x + currentShape.width : currentShape.x,
            y: currentShape.height < 0 ? currentShape.y + currentShape.height : currentShape.y
          };

          setShapes([...shapes, finalShape]);
          // 不在这里调用onAnnotationAdd，而是等到用户主动保存时
        }

        setCurrentShape(null);
      } else if (toolState.currentTool === 'brush' && currentShape.type === 'brush') {
        // 结束画笔轨迹绘制
        setIsDrawing(false);

        // 添加画笔标注到本地状态
        setShapes([...shapes, currentShape]);
        // 不在这里调用onAnnotationAdd，而是等到用户主动保存时

        setCurrentShape(null);
      }
      // 对于多边形，鼠标抬起时不结束绘制，等待用户双击或右键结束
    }
  };

  // 结束多边形绘制
  const finishPolygon = () => {
    if (currentShape && currentShape.type === 'polygon' && currentShape.points.length >= 3) {
      setIsDrawing(false);

      // 添加完整的多边形标注
      const finalShape: PolygonAnnotation = {
        ...currentShape,
        closed: true
      };

      setShapes([...shapes, finalShape]);
      // 不在这里调用onAnnotationAdd，而是等到用户主动保存时

      setCurrentShape(null);
      setActivePoints([]);
    }
  };

  // Handle stage wheel for zoom
  const handleWheel = (e: Konva.KonvaEvent<WheelEvent>) => {
    e.evt.preventDefault();
    const stage = e.target.getStage();
    const oldScale = stage.scaleX();
    const pointer = stage.getPointerPosition();

    if (!pointer) return;

    const mousePointTo = {
      x: (pointer.x - stage.x()) / oldScale,
      y: (pointer.y - stage.y()) / oldScale,
    };

    const newScale = e.evt.deltaY > 0 ? oldScale * 0.9 : oldScale * 1.1;

    // Limit zoom range
    const limitedScale = Math.min(Math.max(newScale, 0.1), 5);

    stage.scale({ x: limitedScale, y: limitedScale });

    const newPos = {
      x: pointer.x - mousePointTo.x * limitedScale,
      y: pointer.y - mousePointTo.y * limitedScale,
    };

    stage.position(newPos);

    // Update tool state
    setToolState({
      ...toolState,
      canvasScale: limitedScale,
      canvasPosition: newPos
    });
  };

  // Reset zoom
  const resetZoom = () => {
    if (stageRef.current) {
      stageRef.current.scale({ x: 1, y: 1 });
      stageRef.current.position({ x: 0, y: 0 });
      setToolState({
        ...toolState,
        canvasScale: 1,
        canvasPosition: { x: 0, y: 0 }
      });
    }
  };

  // Delete selected shape
  const deleteSelectedShape = () => {
    if (selectedShape) {
      const id = selectedShape.id;
      setShapes(shapes.filter(shape => shape.id !== id));
      onAnnotationDelete(id);
      setSelectedShape(null);
    }
  };

  // Zoom in/out functions
  const zoomIn = () => {
    if (stageRef.current) {
      const stage = stageRef.current;
      const newScale = stage.scaleX() * 1.2;
      stage.scale({ x: newScale, y: newScale });
      setToolState({
        ...toolState,
        canvasScale: newScale
      });
    }
  };

  const zoomOut = () => {
    if (stageRef.current) {
      const stage = stageRef.current;
      const newScale = stage.scaleX() * 0.8;
      stage.scale({ x: newScale, y: newScale });
      setToolState({
        ...toolState,
        canvasScale: newScale
      });
    }
  };

  // Rotate image
  const rotateLeft = () => {
    setRotation(rotation - 90);
  };

  const rotateRight = () => {
    setRotation(rotation + 90);
  };

  // 双击事件处理 - 完成多边形绘制
  const handleDblClick = () => {
    if (toolState.currentTool === 'polygon' && isDrawing) {
      finishPolygon();
    }
  };

  // 渲染矩形标注
  const renderBBox = (shape: BBoxAnnotation) => {
    const isSelected = selectedShape?.id === shape.id;
    const strokeColor = isSelected ? '#00ff00' : '#ff0000';
    const fillColor = isSelected ? 'rgba(0, 255, 0, 0.1)' : 'rgba(255, 0, 0, 0.1)';

    return (
      <Rect
        key={`bbox-${shape.id}`}
        id={`shape-${shape.id}`}
        x={shape.x}
        y={shape.y}
        width={shape.width}
        height={shape.height}
        stroke={strokeColor}
        strokeWidth={2}
        fill={fillColor}
        onClick={() => setSelectedShape(shape)}
        onTap={() => setSelectedShape(shape)}
      />
    );
  };

  // 渲染多边形标注
  const renderPolygon = (shape: PolygonAnnotation) => {
    const isSelected = selectedShape?.id === shape.id;
    const strokeColor = isSelected ? '#00ff00' : '#0000ff';
    const fillColor = isSelected ? 'rgba(0, 255, 0, 0.1)' : 'rgba(0, 0, 255, 0.1)';
    const points = shape.points.flatMap(p => [p.x, p.y]);

    return (
      <React.Fragment key={`polygon-${shape.id}`}>
        <Line
          id={`shape-${shape.id}`}
          points={points}
          stroke={strokeColor}
          strokeWidth={2}
          fill={fillColor}
          closed={shape.closed}
          onClick={() => setSelectedShape(shape)}
          onTap={() => setSelectedShape(shape)}
        />
        {/* 绘制多边形顶点 */}
        {shape.points.map((point, idx) => (
          <Circle
            key={`point-${shape.id}-${idx}`}
            x={point.x}
            y={point.y}
            radius={4}
            fill={strokeColor}
            stroke="#ffffff"
            strokeWidth={1}
          />
        ))}
      </React.Fragment>
    );
  };

  // 渲染画笔标注
  const renderBrush = (shape: BrushAnnotation) => {
    const isSelected = selectedShape?.id === shape.id;
    const strokeColor = isSelected ? '#00ff00' : '#ff00ff';

    return (
      <Line
        key={`brush-${shape.id}`}
        id={`shape-${shape.id}`}
        points={shape.points.flatMap(p => [p.x, p.y])}
        stroke={strokeColor}
        strokeWidth={shape.brushSize}
        lineJoin="round"
        lineCap="round"
        onClick={() => setSelectedShape(shape)}
        onTap={() => setSelectedShape(shape)}
      />
    );
  };

  return (
    <div style={{ border: '1px solid #d9d9d9', borderRadius: '4px', overflow: 'hidden' }}>
      {/* Toolbar */}
      <div style={{
        padding: '8px',
        backgroundColor: '#f5f5f5',
        borderBottom: '1px solid #d9d9d9',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <Space>
          <Tooltip title="选择工具">
            <Button
              type={toolState.currentTool === 'select' ? 'primary' : 'default'}
              onClick={() => setToolState({ ...toolState, currentTool: 'select' })}
              size="small"
            >
              <EyeOutlined />
            </Button>
          </Tooltip>
          <Tooltip title="矩形框标注">
            <Button
              type={toolState.currentTool === 'bbox' ? 'primary' : 'default'}
              onClick={() => setToolState({ ...toolState, currentTool: 'bbox' })}
              size="small"
            >
              <BorderOuterOutlined />
            </Button>
          </Tooltip>
          <Tooltip title="多边形标注">
            <Button
              type={toolState.currentTool === 'polygon' ? 'primary' : 'default'}
              onClick={() => setToolState({ ...toolState, currentTool: 'polygon' })}
              size="small"
            >
              <ScissorOutlined />
            </Button>
          </Tooltip>
          <Tooltip title="画笔">
            <Button
              type={toolState.currentTool === 'brush' ? 'primary' : 'default'}
              onClick={() => setToolState({ ...toolState, currentTool: 'brush' })}
              size="small"
            >
              <HighlightOutlined />
            </Button>
          </Tooltip>
        </Space>

        <Space>
          <Tooltip title="放大">
            <Button
              onClick={zoomIn}
              size="small"
              icon={<PlusOutlined />}
            />
          </Tooltip>
          <Tooltip title="缩小">
            <Button
              onClick={zoomOut}
              size="small"
              icon={<MinusOutlined />}
            />
          </Tooltip>
          <Tooltip title="重置缩放">
            <Button
              onClick={resetZoom}
              size="small"
            >
              1:1
            </Button>
          </Tooltip>
          <Tooltip title="向左旋转">
            <Button
              onClick={rotateLeft}
              size="small"
              icon={<RotateLeftOutlined />}
            />
          </Tooltip>
          <Tooltip title="向右旋转">
            <Button
              onClick={rotateRight}
              size="small"
              icon={<RotateRightOutlined />}
            />
          </Tooltip>
        </Space>

        <Space>
          <Select
            value={toolState.currentLabel}
            onChange={(value) => setToolState({ ...toolState, currentLabel: value })}
            size="small"
            style={{ width: 120 }}
          >
            <Option value="人">人</Option>
            <Option value="车">车</Option>
            <Option value="猫">猫</Option>
            <Option value="狗">狗</Option>
            <Option value="自行车">自行车</Option>
            <Option value="交通灯">交通灯</Option>
          </Select>

          <Tooltip title="删除选中">
            <Button
              danger
              onClick={deleteSelectedShape}
              size="small"
              disabled={!selectedShape}
            >
              删除
            </Button>
          </Tooltip>

          <Tooltip title={showAnnotations ? "隐藏标注" : "显示标注"}>
            <Button
              type={showAnnotations ? "default" : "primary"}
              onClick={() => setShowAnnotations(!showAnnotations)}
              size="small"
            >
              {showAnnotations ? "隐藏标注" : "显示标注"}
            </Button>
          </Tooltip>

          {toolState.currentTool === 'polygon' && isDrawing && (
            <Tooltip title="完成多边形">
              <Button
                onClick={finishPolygon}
                size="small"
              >
                完成
              </Button>
            </Tooltip>
          )}
        </Space>
      </div>

      {/* Canvas area */}
      <div
        style={{
          height: '60vh',
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: '#f0f0f0',
          cursor: toolState.currentTool === 'select' ? 'default' : 'crosshair'
        }}
      >
        {/* @ts-ignore - Stage组件确实支持children，但类型定义可能不完整 */}
        <Stage
          width={width}
          height={height}
          scaleX={toolState.canvasScale}
          scaleY={toolState.canvasScale}
          x={toolState.canvasPosition.x}
          y={toolState.canvasPosition.y}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onWheel={handleWheel}
          onDblClick={handleDblClick}
          ref={stageRef}
        >
          <Layer>
            {image && (
              <KonvaImage
                image={image}
                x={0}
                y={0}
                width={image.width}
                height={image.height}
                rotation={rotation}
                onDragMove={(e: Konva.KonvaEvent<DragEvent>) => {
                  console.log('Image drag moved:', e.target.position());
                }}
              />
            )}

            {/* Render existing shapes */}
            {showAnnotations && shapes.map(shape => {
              if (shape.type === 'bbox') {
                return renderBBox(shape);
              } else if (shape.type === 'polygon') {
                return renderPolygon(shape);
              } else if (shape.type === 'brush') {
                return renderBrush(shape);
              }
              return null;
            })}

            {/* Render current shape being drawn */}
            {currentShape && currentShape.type === 'bbox' && (
              renderBBox(currentShape)
            )}

            {currentShape && currentShape.type === 'polygon' && (
              <>
                <Line
                  points={currentShape.points.flatMap(p => [p.x, p.y])}
                  stroke="#0000ff"
                  strokeWidth={2}
                  lineJoin="round"
                  tension={0}
                />
                {/* 当前多边形的顶点 */}
                {currentShape.points.map((point, idx) => (
                  <Circle
                    key={`current-point-${idx}`}
                    x={point.x}
                    y={point.y}
                    radius={4}
                    fill="#0000ff"
                    stroke="#ffffff"
                    strokeWidth={1}
                  />
                ))}
              </>
            )}

            {currentShape && currentShape.type === 'brush' && (
              <Line
                points={currentShape.points.flatMap(p => [p.x, p.y])}
                stroke="#ff00ff"
                strokeWidth={currentShape.brushSize}
                lineJoin="round"
                lineCap="round"
              />
            )}

            <Transformer ref={transformerRef} />
          </Layer>
        </Stage>
      </div>

      {/* Status bar */}
      <div style={{
        padding: '4px 8px',
        backgroundColor: '#f5f5f5',
        borderTop: '1px solid #d9d9d9',
        fontSize: '12px',
        color: '#666'
      }}>
        缩放: {Math.round(toolState.canvasScale * 100)}% |
        工具: {toolState.currentTool} |
        标签: {toolState.currentLabel} |
        标注数量: {shapes.length} |
        {toolState.currentTool === 'polygon' && isDrawing ? '多边形绘制中...' : ''}
      </div>
    </div>
  );
};

export default AnnotationCanvas;