import React, { useEffect, useState } from 'react';
import { Card } from '../../ui/Card';
import { api } from '../../../lib/mockApi';
import { Briefcase, Users, TrendingUp } from 'lucide-react';
import './AdminOverview.css';

export const AdminOverview: React.FC = () => {
    const [stats, setStats] = useState({ investors: 0, projects: 0, totalInvestment: 0 });
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const loadStats = async () => {
            try {
                const [investors, projects] = await Promise.all([
                    api.getInvestors(),
                    api.getAllProjects()
                ]);

                const total = projects.reduce((sum, p) => sum + p.totalInvestment, 0);

                setStats({
                    investors: investors.length,
                    projects: projects.length,
                    totalInvestment: total
                });
            } catch (err) {
                console.error("Failed to load overview stats", err);
            } finally {
                setIsLoading(false);
            }
        };

        loadStats();
    }, []);

    if (isLoading) return <div className="overview-loading">Loading dashboard...</div>;

    return (
        <div className="overview-container animate-fade-in">
            <h1 className="overview-title">Dashboard Overview</h1>

            <div className="overview-stats-grid">
                <Card className="stat-card">
                    <div className="stat-icon-wrapper icon-users">
                        <Users size={24} />
                    </div>
                    <div className="stat-content">
                        <p className="stat-label">Total Investors</p>
                        <p className="stat-value">{stats.investors}</p>
                    </div>
                </Card>

                <Card className="stat-card">
                    <div className="stat-icon-wrapper icon-projects">
                        <Briefcase size={24} />
                    </div>
                    <div className="stat-content">
                        <p className="stat-label">Active Projects</p>
                        <p className="stat-value">{stats.projects}</p>
                    </div>
                </Card>

                <Card className="stat-card">
                    <div className="stat-icon-wrapper icon-capital">
                        <TrendingUp size={24} />
                    </div>
                    <div className="stat-content">
                        <p className="stat-label">Total Capital Managed</p>
                        <p className="stat-value">${(stats.totalInvestment / 1000000).toFixed(1)}M</p>
                    </div>
                </Card>
            </div>

            <Card>
                <h2 className="overview-subtitle">Quick Actions</h2>
                <p className="overview-help-text">Use the sidebar to navigate to detailed management sections.</p>
            </Card>
        </div>
    );
};
