import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '../layout/Header';
import { Card } from '../ui/Card';
import { useAuthStore } from '../../lib/store';
import { api } from '../../lib/mockApi';
import { Project } from '../../lib/mockDb';
import { ChevronRight, FileText, Image as ImageIcon } from 'lucide-react';
import { ROIChart } from './ROIChart';
import './InvestorDashboard.css';

export const InvestorDashboard: React.FC = () => {
    const { user, logoutState } = useAuthStore();
    const navigate = useNavigate();
    const [projects, setProjects] = useState<Project[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const loadProjects = async () => {
            if (user) {
                try {
                    const data = await api.getProjectsForInvestor(user.id);
                    setProjects(data);
                } catch (err) {
                    console.error(err);
                } finally {
                    setIsLoading(false);
                }
            }
        };
        loadProjects();
    }, [user]);

    const handleLogout = () => {
        logoutState();
        navigate('/login');
    };

    return (
        <div className="investor-layout">
            <Header userName={user?.name} role={user?.role} onLogout={handleLogout} />

            <main className="investor-content container animate-fade-in">
                <div className="investor-header">
                    <div>
                        <h1 className="investor-welcome">Welcome back, {user?.name}</h1>
                        <p className="investor-subtitle">Here is an overview of your real estate investment portfolio.</p>
                    </div>
                </div>

                <section className="mb-10">
                    <ROIChart />
                </section>

                <section className="portfolio-section">
                    <h2 className="section-title">Your Active Investments</h2>

                    {isLoading ? (
                        <div className="loading-state">Loading your portfolio...</div>
                    ) : projects.length > 0 ? (
                        <div className="investor-projects-grid">
                            {projects.map((proj) => (
                                <Card
                                    key={proj.id}
                                    className="investor-project-card"
                                    glass
                                >
                                    <div
                                        className="project-card-image"
                                        style={{ backgroundImage: `url(${proj.coverImage || 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&q=80'})` }}
                                    >
                                        <div className="project-stage-badge">{proj.stage}</div>
                                    </div>

                                    <div className="project-card-content">
                                        <h3 className="project-name">{proj.name}</h3>
                                        <p className="project-desc">{proj.description}</p>

                                        <div className="project-meta">
                                            <div className="meta-item text-gold">
                                                <ImageIcon size={16} /> <span>Recent Photos Updated</span>
                                            </div>
                                            <div className="meta-item text-slate-500">
                                                <FileText size={16} /> <span>New Documents Available</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="project-card-footer">
                                        {/* For a real app, this would use a Link or navigate to a details page */}
                                        <button className="btn-view-details" onClick={() => navigate(`/dashboard/project/${proj.id}`)}>
                                            View Details <ChevronRight size={18} />
                                        </button>
                                    </div>
                                </Card>
                            ))}
                        </div>
                    ) : (
                        <Card className="empty-portfolio">
                            <div className="empty-icon">🏢</div>
                            <h3 className="empty-title">No Active Investments</h3>
                            <p className="empty-text">You are not currently assigned to any active projects.</p>
                        </Card>
                    )}
                </section>
            </main>
        </div>
    );
};
