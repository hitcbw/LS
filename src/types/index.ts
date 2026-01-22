// types/project.ts
export interface Project {
  id: number;
  name: string;
  description?: string;
  task_type: 'object_detection' | 'instance_segmentation';
  created_at: string;
  updated_at?: string;
  total_images: number;
  annotated_images: number;
  unannotated_images: number;
}

// types/image.ts
export interface Image {
  id: number;
  filename: string;
  filepath: string;
  width?: number;
  height?: number;
  project_id: number;
  annotation_status: 'unannotated' | 'annotated' | 'skipped';
  created_at: string;
}

// types/annotation.ts
export interface Annotation {
  id: number;
  image_id: number;
  project_id: number;
  label: string;
  annotation_type: 'bbox' | 'polygon' | 'mask' | 'keypoint' | 'brush';
  data: string; // JSON string containing coordinates/points
  confidence?: number;
  created_at: string;
  updated_at?: string;
}

// types/label-config.ts
export interface LabelConfig {
  id: number;
  project_id: number;
  annotation_type: 'bbox' | 'polygon' | 'mask' | 'keypoint' | 'brush';
  labels: string[]; // 标签列表
  created_at: string;
  updated_at?: string;
}

// types/training.ts
export interface TrainingJob {
  id: number;
  project_id: number;
  model_type: string; // "YOLOv8n", "YOLOv11s", etc.
  epochs: number;
  batch_size: number;
  image_size: number;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  log_output?: string;
  metrics?: string; // JSON string containing metrics like mAP
  created_at: string;
  completed_at?: string;
  progress: number;
  current_epoch: number;
  total_epochs: number;
}

// types/ui.ts
export interface ToolState {
  currentTool: 'select' | 'bbox' | 'polygon' | 'brush' | 'keypoint' | 'view';
  currentLabel: string;
  brushSize: number;
  isDrawing: boolean;
  canvasScale: number;
  canvasPosition: { x: number; y: number };
}