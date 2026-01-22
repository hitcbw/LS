// stores/projectStore.ts
import { create } from 'zustand';
import { Project, Image, Annotation, TrainingJob, ToolState } from '../types';

interface ProjectState {
  projects: Project[];
  currentProject: Project | null;
  images: Image[];
  currentImage: Image | null;
  annotations: Annotation[];
  trainingJobs: TrainingJob[];
  toolState: ToolState;
  loading: boolean;
  error: string | null;

  // Project actions
  setProjects: (projects: Project[]) => void;
  setCurrentProject: (project: Project | null) => void;
  createProject: (projectData: Omit<Project, 'id' | 'created_at' | 'total_images' | 'annotated_images' | 'unannotated_images'>) => Promise<void>;
  deleteProject: (projectId: number) => Promise<void>;
  loadProjects: () => Promise<void>;

  // Image actions
  setImages: (images: Image[]) => void;
  setCurrentImage: (image: Image | null) => void;
  loadImages: (projectId: number) => Promise<void>;
  uploadImages: (projectId: number, files: File[]) => Promise<void>;

  // Annotation actions
  setAnnotations: (annotations: Annotation[]) => void;
  addAnnotation: (annotation: Omit<Annotation, 'id' | 'created_at'>) => Promise<void>;
  loadAnnotations: (imageId: number) => Promise<void>;

  // Tool state actions
  setToolState: (toolState: ToolState) => void;

  // Training actions
  setTrainingJobs: (jobs: TrainingJob[]) => void;
  startTraining: (trainingData: Omit<TrainingJob, 'id' | 'status' | 'created_at' | 'progress' | 'current_epoch' | 'total_epochs'>) => Promise<void>;
  cancelTraining: (jobId: number) => Promise<void>;
  loadTrainingJobs: () => Promise<void>;
}

const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  currentProject: null,
  images: [],
  currentImage: null,
  annotations: [],
  trainingJobs: [],
  toolState: {
    currentTool: 'select',
    currentLabel: '人',
    brushSize: 5,
    isDrawing: false,
    canvasScale: 1,
    canvasPosition: { x: 0, y: 0 }
  },
  loading: false,
  error: null,

  setProjects: (projects) => set({ projects }),
  setCurrentProject: (project) => set({ currentProject: project }),

  createProject: async (projectData) => {
    try {
      set({ loading: true });
      const response = await import('../services/api').then(mod => mod.projectApi.createProject(projectData));
      const newProject = response.data;
      set((state) => ({
        projects: [...state.projects, newProject],
        loading: false
      }));
    } catch (error: any) {
      set({ error: error.message || 'Failed to create project', loading: false });
    }
  },

  deleteProject: async (projectId) => {
    try {
      set({ loading: true });
      await import('../services/api').then(mod => mod.projectApi.deleteProject(projectId));
      set((state) => ({
        projects: state.projects.filter(p => p.id !== projectId),
        loading: false
      }));
    } catch (error: any) {
      set({ error: error.message || 'Failed to delete project', loading: false });
    }
  },

  loadProjects: async () => {
    try {
      set({ loading: true });
      const response = await import('../services/api').then(mod => mod.projectApi.getProjects());
      set({ projects: response.data, loading: false });
    } catch (error: any) {
      set({ error: error.message || 'Failed to load projects', loading: false });
    }
  },

  setImages: (images) => set({ images }),
  setCurrentImage: (image) => set({ currentImage: image }),

  loadImages: async (projectId) => {
    try {
      set({ loading: true });
      const response = await import('../services/api').then(mod => mod.projectApi.getImagesByProject(projectId));
      set({ images: response.data, loading: false });
    } catch (error: any) {
      set({ error: error.message || 'Failed to load images', loading: false });
    }
  },

  uploadImages: async (projectId, files) => {
    try {
      set({ loading: true });
      const formData = new FormData();
      files.forEach(file => {
        formData.append('files', file);
      });

      const response = await import('../services/api').then(mod => mod.projectApi.uploadImages(projectId, formData));
      set((state) => ({
        images: [...state.images, ...response.data],
        loading: false
      }));
    } catch (error: any) {
      set({ error: error.message || 'Failed to upload images', loading: false });
    }
  },

  setAnnotations: (annotations) => set({ annotations }),

  addAnnotation: async (annotationData) => {
    try {
      set({ loading: true });
      console.log(`[STORE] 保存标注到服务器 - Image: ${annotationData.image_id}, Type: ${annotationData.annotation_type}`);
      const response = await import('../services/api').then(mod => mod.projectApi.createAnnotation(annotationData));
      console.log(`[STORE] ✓ 标注已创建 - ID: ${response.data.id}`);
      
      // 保存后立即重新加载当前图片的所有注释，确保UI显示最新数据
      const reloadResponse = await import('../services/api').then(mod => mod.projectApi.getAnnotationsByImage(annotationData.image_id));
      console.log(`[STORE] ✓ 重新加载后共 ${reloadResponse.data.length} 个标注`);
      
      set({ annotations: reloadResponse.data, loading: false });
    } catch (error: any) {
      console.error(`[STORE] ✗ 保存标注失败:`, error);
      set({ error: error.message || 'Failed to add annotation', loading: false });
    }
  },

  loadAnnotations: async (imageId) => {
    try {
      set({ loading: true });
      console.log(`[STORE] 加载标注 - Image: ${imageId}`);
      const response = await import('../services/api').then(mod => mod.projectApi.getAnnotationsByImage(imageId));
      console.log(`[STORE] ✓ 加载了 ${response.data.length} 个标注`);
      set({ annotations: response.data, loading: false });
    } catch (error: any) {
      console.error(`[STORE] ✗ 加载标注失败:`, error);
      set({ error: error.message || 'Failed to load annotations', loading: false });
    }
  },

  setToolState: (toolState) => set({ toolState }),

  setTrainingJobs: (jobs) => set({ trainingJobs: jobs }),

  startTraining: async (trainingData) => {
    try {
      set({ loading: true });
      const response = await import('../services/api').then(mod => mod.projectApi.startTraining(trainingData));
      set((state) => ({
        trainingJobs: [...state.trainingJobs, response.data],
        loading: false
      }));
    } catch (error: any) {
      set({ error: error.message || 'Failed to start training', loading: false });
    }
  },

  cancelTraining: async (jobId) => {
    try {
      set({ loading: true });
      await import('../services/api').then(mod => mod.projectApi.cancelTraining(jobId));
      set((state) => ({
        trainingJobs: state.trainingJobs.map(job =>
          job.id === jobId ? { ...job, status: 'cancelled' } : job
        ),
        loading: false
      }));
    } catch (error: any) {
      set({ error: error.message || 'Failed to cancel training', loading: false });
    }
  },

  loadTrainingJobs: async () => {
    try {
      set({ loading: true });
      const response = await import('../services/api').then(mod => mod.projectApi.getTrainings());
      set({ trainingJobs: response.data, loading: false });
    } catch (error: any) {
      set({ error: error.message || 'Failed to load training jobs', loading: false });
    }
  },
}));

export default useProjectStore;