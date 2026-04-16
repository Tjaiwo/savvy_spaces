import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Login } from './pages/Login';
import { PrivateRoute } from './components/layout/PrivateRoute';
import { initializeDb } from './lib/mockDb';

// Admin Views
import { AdminLayout } from './components/admin/AdminLayout';
import { AdminOverview } from './components/admin/views/AdminOverview';
import { ManageInvestors } from './components/admin/views/ManageInvestors';
import { ManageProjects } from './components/admin/views/ManageProjects';

// Investor Views
import { InvestorDashboard } from './components/investor/InvestorDashboard';
import { ProjectDetails } from './components/investor/ProjectDetails';

function App() {
    useEffect(() => {
        initializeDb();
    }, []);

    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Navigate to="/login" replace />} />
                <Route path="/login" element={<Login />} />

                {/* Admin Routes */}
                <Route
                    path="/admin"
                    element={
                        <PrivateRoute roles={['admin']}>
                            <AdminLayout />
                        </PrivateRoute>
                    }
                >
                    <Route index element={<AdminOverview />} />
                    <Route path="investors" element={<ManageInvestors />} />
                    <Route path="projects" element={<ManageProjects />} />
                </Route>

                {/* Investor Routes */}
                <Route
                    path="/dashboard"
                    element={
                        <PrivateRoute roles={['investor']}>
                            <InvestorDashboard />
                        </PrivateRoute>
                    }
                />
                <Route
                    path="/dashboard/project/:id"
                    element={
                        <PrivateRoute roles={['investor']}>
                            <ProjectDetails />
                        </PrivateRoute>
                    }
                />

                {/* Catch all */}
                <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
