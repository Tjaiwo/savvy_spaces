import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Header } from '../layout/Header';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { useAuthStore } from '../../lib/store';
import { api } from '../../lib/mockApi';
import { Project, ProjectUpdate, ProjectDocument } from '../../lib/mockDb';
import { ArrowLeft, Clock, FileText, Download, Target } from 'lucide-react';
import './ProjectDetails.css';

export const ProjectDetails: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user, logoutState } = useAuthStore();

    const [projectData, setProjectData] = useState<{ project: Project; updates: ProjectUpdate[]; documents: ProjectDocument[] } | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const loadDetails = async () => {
            if (!id) return;
            try {
                const data = await api.getProjectDetails(id);

                // Ensure this user actually has access to this project
                if (user && user.role === 'investor' && !data.project.investorIds.includes(user.id)) {
                    throw new Error("Unauthorized access to this project.");
                }

                setProjectData(data);
            } catch (err: any) {
                setError(err.message || "Failed to load project details.");
            } finally {
                setIsLoading(false);
            }
        };

        loadDetails();
    }, [id, user]);

    if (isLoading) return <div className="details-loading">Loading project details...</div>;
    if (error || !projectData) return <div className="details-error"><Card>{error || "Project not found"}</Card></div>;

    const { project, updates, documents } = projectData;

    const handleDownload = (docName: string) => {
        // Mock download action
        alert(`Downloading ${docName} (Mock Action)`);
    };

    return (
        <div className="investor-layout">
            <Header userName={user?.name} role={user?.role} onLogout={() => { logoutState(); navigate('/login'); }} />

            <main className="details-content container animate-fade-in">
                <Button variant="ghost" className="btn-back mb-6" onClick={() => navigate('/dashboard')}>
                    <ArrowLeft size={16} /> Back to Dashboard
                </Button>

                <div className="details-header mb-8">
                    <div
                        className="details-hero-image"
                        style={{ backgroundImage: `url(${project.coverImage || 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&q=80'})` }}
                    >
                        <div className="hero-overlay">
                            <span className="hero-badge">{project.stage}</span>
                            <h1 className="hero-title">{project.name}</h1>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                    {/* Main Content Column (Timeline & Updates) */}
                    <div className="lg:col-span-2 space-y-8">
                        <Card>
                            <h2 className="section-heading flex items-center gap-2">
                                <Target size={20} className="text-gold-500" /> Project Summary
                            </h2>
                            <p className="text-slate-700 leading-relaxed">{project.description}</p>
                        </Card>

                        <Card>
                            <h2 className="section-heading flex items-center gap-2">
                                <Clock size={20} className="text-gold-500" /> Progress Timeline & Updates
                            </h2>

                            {updates.length > 0 ? (
                                <div className="timeline">
                                    {updates.map((update, index) => (
                                        <div key={update.id} className="timeline-item animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
                                            <div className="timeline-marker" />
                                            <div className="timeline-content">
                                                <div className="timeline-date">{new Date(update.date).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</div>
                                                <h3 className="timeline-title">{update.title}</h3>
                                                <p className="timeline-desc">{update.content}</p>

                                                {update.images && update.images.length > 0 && (
                                                    <div className="timeline-images">
                                                        {update.images.map((img, i) => (
                                                            <img key={i} src={img} alt={`Update ${i}`} className="update-img" />
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-slate-500 italic">No progress updates have been posted yet.</p>
                            )}
                        </Card>
                    </div>

                    {/* Sidebar Column (Documents & Investment Metadata) */}
                    <div className="space-y-8">
                        <Card glass className="bg-slate-50">
                            <h3 className="font-serif font-bold text-lg mb-4 text-slate-900 border-b border-slate-200 pb-2">Your Investment</h3>
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-slate-600 font-medium">Goal</span>
                                <span className="font-bold text-slate-900">${(project.totalInvestment / 1000).toLocaleString()}k</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-slate-600 font-medium">Status</span>
                                <span className="text-success font-bold uppercase text-sm">{project.stage}</span>
                            </div>
                        </Card>

                        <Card>
                            <h2 className="section-heading flex items-center gap-2">
                                <FileText size={20} className="text-gold-500" /> Documents
                            </h2>

                            {documents.length > 0 ? (
                                <div className="flex flex-col gap-3">
                                    {documents.map((doc) => (
                                        <div key={doc.id} className="document-item">
                                            <div className="doc-info">
                                                <FileText size={18} className="text-slate-400" />
                                                <div>
                                                    <p className="doc-name">{doc.name}</p>
                                                    <p className="doc-date">Uploaded {new Date(doc.uploadDate).toLocaleDateString()}</p>
                                                </div>
                                            </div>
                                            <button
                                                className="btn-download"
                                                onClick={() => handleDownload(doc.name)}
                                                title="Download Document"
                                            >
                                                <Download size={16} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-slate-500 italic text-sm">No documents are available for download at this time.</p>
                            )}
                        </Card>
                    </div>

                </div>
            </main>
        </div>
    );
};
