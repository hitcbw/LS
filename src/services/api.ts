// services/api.ts
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
});

export const projectApi = {
  // Projects
  getProjects: () => api.get('/api/v1/projects/'),
  createProject: (data: { name: string; description?: string; task_type: string }) =>
    api.post('/api/v1/projects/', data),
  deleteProject: (id: number) => api.delete(`/api/v1/projects/${id}`),

  // Images
  getImagesByProject: (projectId: number) => api.get(`/api/v1/projects/${projectId}/images/`),
  uploadImages: (projectId: number, formData: FormData) =>
    api.post(`/api/v1/projects/${projectId}/images/`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }),

  // Annotations
  createAnnotation: (data: any) => api.post('/api/v1/annotations/', data),
  getAnnotationsByImage: (imageId: number) => api.get(`/api/v1/images/${imageId}/annotations/`),

  // Label Configs
  getLabelConfigs: (projectId: number) => api.get(`/api/v1/projects/${projectId}/label-configs/`),
  getLabelConfigByType: (projectId: number, annotationType: string) =>
    api.get(`/api/v1/projects/${projectId}/label-configs/${annotationType}`),
  createLabelConfig: (projectId: number, data: any) =>
    api.post(`/api/v1/projects/${projectId}/label-configs/`, data),
  updateLabelConfig: (projectId: number, annotationType: string, data: any) =>
    api.put(`/api/v1/projects/${projectId}/label-configs/${annotationType}`, data),

  // Training
  startTraining: (data: any) => api.post('/api/v1/trainings/', data),
  getTrainings: () => api.get('/api/v1/trainings/'),
  getTraining: (id: number) => api.get(`/api/v1/trainings/${id}`),
  cancelTraining: (id: number) => api.delete(`/api/v1/trainings/${id}`),
};

export default api;