import React from 'react';
import { LogOut } from 'lucide-react';
import './Header.css';

interface HeaderProps {
    userName?: string;
    role?: 'admin' | 'investor';
    onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({ userName, role, onLogout }) => {

    return (
        <header className="header glass">
            <div className="container header-content">
                <div className="header-brand">
                    <span className="brand-logo">S</span>
                    <span className="brand-name">SavvySpaces <span className="text-gold">Portal</span></span>
                </div>

                {userName && (
                    <div className="header-actions">
                        <span className="user-info">
                            {userName} <span className="user-role badge">{role}</span>
                        </span>
                        <button onClick={onLogout} className="btn-logout" title="Logout">
                            <LogOut size={20} />
                        </button>
                    </div>
                )}
            </div>
        </header>
    );
};
