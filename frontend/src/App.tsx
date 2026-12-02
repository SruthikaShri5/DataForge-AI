import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthContext, useAuthProvider } from './hooks/useAuth'
import { ToastProvider } from './components/ui/Toast'

// Public pages
import { Landing }  from './pages/public/Landing'
import { Login }    from './pages/public/Login'
import { Register } from './pages/public/Register'

// App layout + pages
import { AppLayout }        from './components/layout/AppLayout'
import { Dashboard }        from './pages/app/Dashboard'
import { Datasets }         from './pages/app/Datasets'
import { DatasetDetail }    from './pages/app/DatasetDetail'
import { Upload }           from './pages/app/Upload'
import { OptimizationLab }  from './pages/app/OptimizationLab'
import { Experiments }      from './pages/app/Experiments'
import { ExperimentDetail } from './pages/app/ExperimentDetail'
import { Reports }          from './pages/app/Reports'
import { Settings }         from './pages/app/Settings'
import { DriftDetection }   from './pages/app/DriftDetection'
import { Predict }          from './pages/app/Predict'

export default function App() {
  const auth = useAuthProvider()

  return (
    <AuthContext.Provider value={auth}>
      <ToastProvider>
        <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/"         element={<Landing />} />
          <Route path="/login"    element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected app */}
          <Route path="/app" element={<AppLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard"        element={<Dashboard />} />
            <Route path="datasets"         element={<Datasets />} />
            <Route path="datasets/:id"     element={<DatasetDetail />} />
            <Route path="upload"           element={<Upload />} />
            <Route path="optimization-lab" element={<OptimizationLab />} />
            <Route path="experiments"      element={<Experiments />} />
            <Route path="experiments/:id"  element={<ExperimentDetail />} />
            <Route path="experiments/:id/predict" element={<Predict />} />
            <Route path="drift"            element={<DriftDetection />} />
            <Route path="reports"          element={<Reports />} />
            <Route path="settings"         element={<Settings />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  </AuthContext.Provider>
  )
}
