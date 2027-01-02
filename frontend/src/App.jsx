import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import PlannerPage from './pages/PlannerPage';
import Register from './pages/Register';

// Loaded only when opened, so the planner starts fast on a phone.
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const ProjectBoard = lazy(() => import('./pages/ProjectBoard'));
const NotesPage = lazy(() => import('./pages/NotesPage'));
const VaultPage = lazy(() => import('./pages/VaultPage'));

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route path="/planner" element={<PlannerPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/project/:projectId" element={<ProjectBoard />} />
        <Route path="/notes" element={<NotesPage />} />
        <Route path="/vault" element={<VaultPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/planner" replace />} />
    </Routes>
  );
}
