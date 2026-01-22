// components/AnnotationCanvas.tsx
import React, { useState, useEffect, useRef, useImperativeHandle } from 'react';
import { Stage, Layer, Image as KonvaImage, Rect, Circle, Line } from 'react-konva';
import Konva from 'konva';
import { Button, Space, Select } from 'antd';
import {
  BorderOuterOutlined,
  HighlightOutlined,
  ScissorOutlined,
  EyeOutlined,
  EyeInvisibleOutlined,
  PlusOutlined,
  MinusOutlined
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

interface BaseAnnotation {
  id: number;
  type: 'bbox' | 'polygon' | 'brush' | 'keypoint';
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

interface KeypointAnnotation extends BaseAnnotation {
  type: 'keypoint';
  points: Array<{ x: number; y: number; id?: string }>;
  keypointLabels?: string[];
}

type Annotation = BBoxAnnotation | PolygonAnnotation | BrushAnnotation | KeypointAnnotation;

export interface AnnotationCanvasHandle {
  saveAnnotations: () => void;
}

interface AnnotationCanvasImplProps extends AnnotationCanvasProps {
  ref?: React.ForwardedRef<AnnotationCanvasHandle>;
}

const AnnotationCanvasImpl: React.ForwardRefRenderFunction<AnnotationCanvasHandle, AnnotationCanvasProps> = ({
  imageUrl,
  width,
  height,
  toolState,
  setToolState,
  annotations,
  onAnnotationAdd,
  onAnnotationUpdate,
  onAnnotationDelete
}, ref) => {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentShape, setCurrentShape] = useState<Annotation | null>(null);
  const [shapes, setShapes] = useState<Annotation[]>([]);
  const [selectedShape, setSelectedShape] = useState<Annotation | null>(null);
  const [showAnnotations, setShowAnnotations] = useState(true);
  const stageRef = useRef<Konva.Stage | null>(null);

  // 加载图片
  useEffect(() => {
    const img = new Image();
    img.src = imageUrl;
    img.onload = () => setImage(img);
  }, [imageUrl]);

  // 同步外部 annotations 到内部状态
  useEffect(() => {
    if (annotations && annotations.length > 0) {
      console.log(`[CANVAS] 加载 ${annotations.length} 个标注到画布`, annotations);
      const converted = annotations.map(ann => ({ ...ann, id: ann.id || Date.now() }));
      setShapes(converted);
    } else {
      console.log(`[CANVAS] 没有标注或注释为空`);
      setShapes([]);
    }
  }, [annotations]);

  // 暴露saveAnnotations方法给父组件
  useImperativeHandle(ref, () => ({
    saveAnnotations: () => {
      console.log(`[CANVAS] 暴露的saveAnnotations被调用`);
      saveAnnotationsImpl();
    }
  }), [shapes]);

  // 鼠标按下
  const handleMouseDown = (e: Konva.KonvaEvent<MouseEvent>) => {
    if (!stageRef.current || toolState.currentTool === 'view') return;

    const stage = stageRef.current;
    const point = stage.getPointerPosition();
    if (!point) return;

    const x = (point.x - toolState.canvasPosition.x) / toolState.canvasScale;
    const y = (point.y - toolState.canvasPosition.y) / toolState.canvasScale;

    if (toolState.currentTool === 'bbox') {
      setIsDrawing(true);
      const newShape: BBoxAnnotation = {
        id: Date.now(),
        type: 'bbox',
        x,
        y,
        width: 0,
        height: 0,
        label: toolState.currentLabel || '标签'
      };
      setCurrentShape(newShape);
    } else if (toolState.currentTool === 'polygon') {
      if (!isDrawing) {
        setIsDrawing(true);
        const newShape: PolygonAnnotation = {
          id: Date.now(),
          type: 'polygon',
          points: [{ x, y }],
          label: toolState.currentLabel || '标签',
          closed: false
        };
        setCurrentShape(newShape);
      } else if (currentShape && currentShape.type === 'polygon') {
        const updated = {
          ...currentShape,
          points: [...currentShape.points, { x, y }]
        };
        setCurrentShape(updated);
      }
    } else if (toolState.currentTool === 'brush') {
      setIsDrawing(true);
      const newShape: BrushAnnotation = {
        id: Date.now(),
        type: 'brush',
        points: [{ x, y }],
        label: toolState.currentLabel || '标签',
        brushSize: 5
      };
      setCurrentShape(newShape);
    }
  };

  // 鼠标移动
  const handleMouseMove = (e: Konva.KonvaEvent<MouseEvent>) => {
    if (!isDrawing || !currentShape || !stageRef.current) return;

    const stage = stageRef.current;
    const point = stage.getPointerPosition();
    if (!point) return;

    const x = (point.x - toolState.canvasPosition.x) / toolState.canvasScale;
    const y = (point.y - toolState.canvasPosition.y) / toolState.canvasScale;

    if (toolState.currentTool === 'bbox' && currentShape.type === 'bbox') {
      setCurrentShape({
        ...currentShape,
        width: x - currentShape.x,
        height: y - currentShape.y
      } as BBoxAnnotation);
    } else if (toolState.currentTool === 'brush' && currentShape.type === 'brush') {
      setCurrentShape({
        ...currentShape,
        points: [...currentShape.points, { x, y }]
      } as BrushAnnotation);
    }
  };

  // 鼠标抬起
  const handleMouseUp = () => {
    if (toolState.currentTool === 'bbox' && currentShape && currentShape.type === 'bbox') {
      setIsDrawing(false);
      if (Math.abs(currentShape.width) > 5 && Math.abs(currentShape.height) > 5) {
        const bbox = currentShape as BBoxAnnotation;
        const finalShape: BBoxAnnotation = {
          ...bbox,
          width: Math.abs(bbox.width),
          height: Math.abs(bbox.height),
          x: bbox.width < 0 ? bbox.x + bbox.width : bbox.x,
          y: bbox.height < 0 ? bbox.y + bbox.height : bbox.y
        };
        setShapes([...shapes, finalShape]);
      }
      setCurrentShape(null);
    } else if (toolState.currentTool === 'brush') {
      setIsDrawing(false);
      if (currentShape && currentShape.type === 'brush' && currentShape.points.length > 0) {
        setShapes([...shapes, currentShape]);
      }
      setCurrentShape(null);
    }
  };

  // 双击完成多边形
  const handleDblClick = () => {
    if (toolState.currentTool === 'polygon' && isDrawing && currentShape && currentShape.type === 'polygon') {
      if ((currentShape as PolygonAnnotation).points.length >= 3) {
        const finalShape: PolygonAnnotation = {
          ...currentShape as PolygonAnnotation,
          closed: true
        };
        setShapes([...shapes, finalShape]);
        setIsDrawing(false);
        setCurrentShape(null);
      }
    }
  };

  // 缩放
  const handleWheel = (e: Konva.KonvaEvent<WheelEvent>) => {
    if (!stageRef.current) return;
    e.evt.preventDefault();

    const stage = stageRef.current;
    const oldScale = stage.scaleX();
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const mousePointTo = {
      x: (pointer.x - stage.x()) / oldScale,
      y: (pointer.y - stage.y()) / oldScale,
    };

    const newScale = e.evt.deltaY > 0 ? oldScale * 0.9 : oldScale * 1.1;
    const limitedScale = Math.min(Math.max(newScale, 0.1), 5);

    stage.scale({ x: limitedScale, y: limitedScale });

    const newPos = {
      x: pointer.x - mousePointTo.x * limitedScale,
      y: pointer.y - mousePointTo.y * limitedScale,
    };

    stage.position(newPos);
    setToolState({
      ...toolState,
      canvasScale: limitedScale,
      canvasPosition: newPos
    });
  };

  // 保存标注
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const saveAnnotationsImpl = () => {
    console.log(`[CANVAS] 保存${shapes.length}个标注`);
    shapes.forEach(shape => {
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
      } else if (shape.type === 'keypoint') {
        onAnnotationAdd({
          type: 'keypoint',
          points: (shape as KeypointAnnotation).points,
          label: shape.label,
          id: shape.id,
          keypointLabels: (shape as KeypointAnnotation).keypointLabels
        });
      }
    });
  };

  // 删除选中的标注
  const deleteSelectedShape = () => {
    if (selectedShape) {
      setShapes(shapes.filter(s => s.id !== selectedShape.id));
      onAnnotationDelete(selectedShape.id);
      setSelectedShape(null);
    }
  };

  // 缩放按钮
  const zoomIn = () => {
    if (stageRef.current) {
      const newScale = stageRef.current.scaleX() * 1.2;
      stageRef.current.scale({ x: newScale, y: newScale });
      setToolState({ ...toolState, canvasScale: newScale });
    }
  };

  const zoomOut = () => {
    if (stageRef.current) {
      const newScale = Math.max(0.1, stageRef.current.scaleX() * 0.8);
      stageRef.current.scale({ x: newScale, y: newScale });
      setToolState({ ...toolState, canvasScale: newScale });
    }
  };

  const resetZoom = () => {
    if (stageRef.current) {
      stageRef.current.scale({ x: 1, y: 1 });
      stageRef.current.position({ x: 0, y: 0 });
      setToolState({ ...toolState, canvasScale: 1, canvasPosition: { x: 0, y: 0 } });
    }
  };

  // 渲染矩形
  const renderBBox = (shape: BBoxAnnotation) => {
    const isSelected = selectedShape?.id === shape.id;
    const stroke = isSelected ? '#00ff00' : '#ff0000';

    return (
      <Rect
        key={shape.id}
        x={shape.x}
        y={shape.y}
        width={shape.width}
        height={shape.height}
        stroke={stroke}
        strokeWidth={2}
        fill="rgba(255, 0, 0, 0.1)"
        onClick={() => setSelectedShape(shape)}
        onTap={() => setSelectedShape(shape)}
      />
    );
  };

  // 渲染多边形
  const renderPolygon = (shape: PolygonAnnotation) => {
    const isSelected = selectedShape?.id === shape.id;
    const stroke = isSelected ? '#00ff00' : '#0000ff';
    const points = shape.points.flatMap(p => [p.x, p.y]);

    return (
      <Line
        key={shape.id}
        points={points}
        stroke={stroke}
        strokeWidth={2}
        closed={shape.closed}
        fill={shape.closed ? 'rgba(0, 0, 255, 0.1)' : 'transparent'}
        onClick={() => setSelectedShape(shape)}
        onTap={() => setSelectedShape(shape)}
      />
    );
  };

  // 渲染画笔
  const renderBrush = (shape: BrushAnnotation) => {
    const isSelected = selectedShape?.id === shape.id;
    const stroke = isSelected ? '#00ff00' : '#ff00ff';
    const points = shape.points.flatMap(p => [p.x, p.y]);

    return (
      <Line
        key={shape.id}
        points={points}
        stroke={stroke}
        strokeWidth={shape.brushSize}
        lineCap="round"
        lineJoin="round"
        onClick={() => setSelectedShape(shape)}
        onTap={() => setSelectedShape(shape)}
      />
    );
  };

  // 渲染关键点
  const renderKeypoint = (shape: KeypointAnnotation) => {
    const isSelected = selectedShape?.id === shape.id;
    const fill = isSelected ? '#00ff00' : '#ff8800';

    return shape.points.map((point, idx) => (
      <Circle
        key={`keypoint-${shape.id}-${idx}`}
        x={point.x}
        y={point.y}
        radius={5}
        fill={fill}
        onClick={() => setSelectedShape(shape)}
      />
    ));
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
        alignItems: 'center',
        gap: '12px'
      }}>
        <Space>
          <Button
            type={showAnnotations ? 'primary' : 'default'}
            onClick={() => setShowAnnotations(!showAnnotations)}
            size="small"
            icon={showAnnotations ? <EyeOutlined /> : <EyeInvisibleOutlined />}
          >
            {showAnnotations ? '隐藏' : '显示'}
          </Button>

          <Button
            type={toolState.currentTool === 'bbox' ? 'primary' : 'default'}
            onClick={() => setToolState({ ...toolState, currentTool: 'bbox' })}
            size="small"
          >
            <BorderOuterOutlined /> 矩形
          </Button>

          <Button
            type={toolState.currentTool === 'polygon' ? 'primary' : 'default'}
            onClick={() => setToolState({ ...toolState, currentTool: 'polygon' })}
            size="small"
          >
            <ScissorOutlined /> 多边形
          </Button>

          <Button
            type={toolState.currentTool === 'brush' ? 'primary' : 'default'}
            onClick={() => setToolState({ ...toolState, currentTool: 'brush' })}
            size="small"
          >
            <HighlightOutlined /> 画笔
          </Button>

          <Button
            type={toolState.currentTool === 'keypoint' ? 'primary' : 'default'}
            onClick={() => setToolState({ ...toolState, currentTool: 'keypoint' as any })}
            size="small"
          >
            关键点
          </Button>
        </Space>

        <Space>
          <Button onClick={zoomIn} size="small" icon={<PlusOutlined />}>放大</Button>
          <Button onClick={zoomOut} size="small" icon={<MinusOutlined />}>缩小</Button>
          <Button onClick={resetZoom} size="small">1:1</Button>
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
          </Select>

          <Button
            danger
            onClick={deleteSelectedShape}
            size="small"
            disabled={!selectedShape}
          >
            删除
          </Button>
        </Space>
      </div>

      {/* Canvas */}
      <div style={{ position: 'relative', backgroundColor: '#f0f0f0', cursor: 'crosshair' }}>
        {image && (
          // @ts-ignore
          <Stage
            ref={stageRef}
            width={width}
            height={height}
            onMouseDown={handleMouseDown}
            onMousemove={handleMouseMove}
            onMouseup={handleMouseUp}
            onDblclick={handleDblClick}
            onWheel={handleWheel}
            scaleX={toolState.canvasScale}
            scaleY={toolState.canvasScale}
            x={toolState.canvasPosition.x}
            y={toolState.canvasPosition.y}
          >
            <Layer>
              <KonvaImage image={image} width={image.width} height={image.height} />

              {showAnnotations && (
                <>
                  {shapes.map(shape => {
                    if (shape.type === 'bbox') return renderBBox(shape as BBoxAnnotation);
                    if (shape.type === 'polygon') return renderPolygon(shape as PolygonAnnotation);
                    if (shape.type === 'brush') return renderBrush(shape as BrushAnnotation);
                    if (shape.type === 'keypoint') return renderKeypoint(shape as KeypointAnnotation);
                    return null;
                  })}

                  {currentShape && (
                    <>
                      {currentShape.type === 'bbox' && renderBBox(currentShape as BBoxAnnotation)}
                      {currentShape.type === 'polygon' && renderPolygon(currentShape as PolygonAnnotation)}
                      {currentShape.type === 'brush' && renderBrush(currentShape as BrushAnnotation)}
                    </>
                  )}
                </>
              )}
            </Layer>
          </Stage>
        )}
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
        标注数: {shapes.length}
      </div>
    </div>
  );
};

export default React.forwardRef<AnnotationCanvasHandle, AnnotationCanvasProps>(AnnotationCanvasImpl);
