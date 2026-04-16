import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Header } from '../layout/Header';
import { useAuthStore } from '../../lib/store';
import { Home, Users, Briefcase } from 'lucide-react';
import './AdminLayout.css';

export const AdminLayout: React.FC = () => {
    const { user, logoutState } = useAuthStore();
    const navigate = useNavigate();

    const handleLogout = () => {
        logoutState();
        navigate('/login');
    };

    const navItems = [
        { to: '/admin', icon: <Home size={20} />, label: 'Overview' },
        { to: '/admin/investors', icon: <Users size={20} />, label: 'Investors' },
        { to: '/admin/projects', icon: <Briefcase size={20} />, label: 'Projects' },
    ];

    return (
        <div className="admin-layout">
            <Header userName={user?.name} role={user?.role} onLogout={handleLogout} />

            <div className="admin-container">
                <aside className="admin-sidebar glass">
                    <nav className="admin-nav">
                        {navItems.map((item) => (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                end={item.to === '/admin'}
                                className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
                            >
                                {item.icon}
                                <span>{item.label}</span>
                            </NavLink>
                        ))}
                    </nav>
                </aside>

                <main className="admin-content">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};
