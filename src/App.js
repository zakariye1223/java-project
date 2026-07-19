import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import CategoriesPage from './pages/CategoriesPage';
import MenuPage from './pages/MenuPage';
import TablesPage from './pages/TablesPage';
import OrdersPage from './pages/OrdersPage';
import { BillsPage, UsersPage } from './pages/BillsAndUsersPage';
import { useAuth } from './context/AuthContext';

function Layout({ children }) {
  return (
    <div style={{ minHeight: '100vh', background: '#f5f6fa' }}>
      <Navbar />
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 16px' }}>
        {children}
      </div>
    </div>
  );
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <LoginPage />} />

      <Route path="/dashboard" element={
        <ProtectedRoute><Layout><Dashboard /></Layout></ProtectedRoute>
      } />
      <Route path="/categories" element={
        <ProtectedRoute><Layout><CategoriesPage /></Layout></ProtectedRoute>
      } />
      <Route path="/menu" element={
        <ProtectedRoute><Layout><MenuPage /></Layout></ProtectedRoute>
      } />
      <Route path="/tables" element={
        <ProtectedRoute><Layout><TablesPage /></Layout></ProtectedRoute>
      } />
      <Route path="/orders" element={
        <ProtectedRoute><Layout><OrdersPage /></Layout></ProtectedRoute>
      } />
      <Route path="/bills" element={
        <ProtectedRoute roles={['Admin', 'Cashier']}><Layout><BillsPage /></Layout></ProtectedRoute>
      } />
      <Route path="/users" element={
        <ProtectedRoute roles={['Admin']}><Layout><UsersPage /></Layout></ProtectedRoute>
      } />

      <Route path="*" element={<Navigate to={user ? "/dashboard" : "/login"} />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
