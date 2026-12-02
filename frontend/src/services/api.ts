import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 120000,
})

// Attach JWT from localStorage on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Redirect to login on 401
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api

// ─── Auth ────────────────────────────────────────────────────────────────────
export const authApi = {
  register: (data: { name: string; email: string; password: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  updateProfile: (data: { name: string }) =>
    api.patch('/auth/profile', data),
  changePassword: (data: { current_password: string; new_password: string }) =>
    api.post('/auth/change-password', data),
}

// ─── Datasets ────────────────────────────────────────────────────────────────
export const datasetsApi = {
  upload: (file: File, onProgress?: (pct: number) => void) => {
    const form = new FormData()
    form.append('file', file)
    return api.post('/datasets/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (onProgress && e.total) {
          onProgress(Math.round((e.loaded / e.total) * 100))
        }
      },
    })
  },
  list: (skip = 0, limit = 20) =>
    api.get('/datasets', { params: { skip, limit } }),
  get: (id: string) => api.get(`/datasets/${id}`),
  getColumns: (id: string) => api.get(`/datasets/${id}/columns`),
  setTask: (id: string, task_type: string, target_column: string) =>
    api.post(`/datasets/${id}/task`, { task_type, target_column }),
  getProfile: (id: string) => api.get(`/datasets/${id}/profile`),
  getRisks: (id: string) => api.get(`/datasets/${id}/risks`),
  getRecommendations: (id: string) =>
    api.get(`/datasets/${id}/recommendations`),
  download: (id: string) =>
    api.get(`/datasets/${id}/download`, { responseType: 'blob' }),
  downloadCleaned: (id: string) =>
    api.get(`/datasets/${id}/download-cleaned`, { responseType: 'blob' }),
  delete: (id: string) => api.delete(`/datasets/${id}`),
}

// ─── Experiments ─────────────────────────────────────────────────────────────
export const experimentsApi = {
  create: (data: {
    dataset_id: string
    mode: string
    name?: string
    manual_config?: Record<string, unknown>
  }) => api.post('/experiments', data),
  list: (params?: { dataset_id?: string; skip?: number; limit?: number }) =>
    api.get('/experiments', { params }),
  get: (id: string) => api.get(`/experiments/${id}`),
  getStatus: (id: string) => api.get(`/experiments/${id}/status`),
  getPipelines: (id: string) => api.get(`/experiments/${id}/pipelines`),
  whatIf: (
    id: string,
    config_a: Record<string, unknown>,
    config_b: Record<string, unknown>
  ) => api.post(`/experiments/${id}/what-if`, { config_a, config_b }),
  rename: (id: string, name: string) =>
    api.patch(`/experiments/${id}`, { name }),
  delete: (id: string) => api.delete(`/experiments/${id}`),
  getReport: (id: string) =>
    api.get(`/experiments/${id}/report`, { responseType: 'blob' }),
  predict: (id: string, features: Record<string, unknown>) =>
    api.post(`/experiments/${id}/predict`, { features }),
  downloadModel: (id: string) =>
    api.get(`/experiments/${id}/download-model`, { responseType: 'blob' }),
}

// ─── Dashboard ───────────────────────────────────────────────────────────────
export const dashboardApi = {
  get: () => api.get('/dashboard'),
}

// ─── Drift ───────────────────────────────────────────────────────────────────
export const driftApi = {
  compare: (datasetId: string, newFile: File) => {
    const form = new FormData()
    form.append('new_file', newFile)
    return api.post(`/drift/${datasetId}/compare`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
}
