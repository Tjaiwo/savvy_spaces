import React, { useEffect, useState } from 'react';
import { Card } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { Modal } from '../../ui/Modal';
import { api } from '../../../lib/mockApi';
import { Project, ProjectROI } from '../../../lib/mockDb';
import { Plus, ChevronRight, Percent, CheckCircle } from 'lucide-react';
import './ManageProjects.css';

const STAGES = ['planning', 'foundation', 'construction', 'roofing', 'completion'] as const;

export const ManageProjects: React.FC = () => {
    const [projects, setProjects] = useState<Project[]>([]);
    const [rois, setRois] = useState<Record<string, ProjectROI>>({});
    const [isLoading, setIsLoading] = useState(true);
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [stageUpdate, setStageUpdate] = useState<{ id: string; stage: Project['stage'] } | null>(null);

    // ROI panel state
    const [roiTarget, setRoiTarget] = useState<Project | null>(null);
    const [roiForm, setRoiForm] = useState({ monthly: '', quarterly: '', halfYearly: '', yearly: '' });
    const [isSavingROI, setIsSavingROI] = useState(false);
    const [roiSaved, setRoiSaved] = useState(false);

    // Create project form (minimal mock)
    const [createForm, setCreateForm] = useState({ name: '', description: '', totalInvestment: '' });

    const loadData = async () => {
        setIsLoading(true);
        try {
            const [projData, allRois] = await Promise.all([
                api.getAllProjects(),
                api.getAllROIs(),
            ]);
            setProjects(projData);
            const roiMap: Record<string, ProjectROI> = {};
            allRois.forEach(r => { roiMap[r.projectId] = r; });
            setRois(roiMap);
        } catch (err) { console.error(err); } finally { setIsLoading(false); }
    };

    useEffect(() => { loadData(); }, []);

    // ── Stage update ────────────────────────────────────────────────────────────
    const handleUpdateStage = async (projectId: string, newStage: Project['stage']) => {
        try {
            await api.updateProjectStage(projectId, newStage);
            loadData();
            setStageUpdate(null);
        } catch (err) { console.error(err); }
    };

    // ── ROI ─────────────────────────────────────────────────────────────────────
    const openROI = (proj: Project) => {
        const existing = rois[proj.id];
        setRoiTarget(proj);
        setRoiForm({
            monthly: existing ? String(existing.monthly) : '',
            quarterly: existing ? String(existing.quarterly) : '',
            halfYearly: existing ? String(existing.halfYearly) : '',
            yearly: existing ? String(existing.yearly) : '',
        });
        setRoiSaved(false);
    };

    const handleSaveROI = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!roiTarget) return;
        setIsSavingROI(true);
        try {
            await api.upsertProjectROI({
                projectId: roiTarget.id,
                monthly: parseFloat(roiForm.monthly) || 0,
                quarterly: parseFloat(roiForm.quarterly) || 0,
                halfYearly: parseFloat(roiForm.halfYearly) || 0,
                yearly: parseFloat(roiForm.yearly) || 0,
            });
            setRoiSaved(true);
            await loadData();
            setTimeout(() => {
                setRoiTarget(null);
                setRoiSaved(false);
            }, 1200);
        } catch (err) { console.error(err); } finally { setIsSavingROI(false); }
    };

    // ── Create (mock) ────────────────────────────────────────────────────────────
    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        // In a real app this would call api.createProject(...)
        setIsCreateOpen(false);
        setCreateForm({ name: '', description: '', totalInvestment: '' });
    };

    return (
        <div className="manage-projects animate-fade-in">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Manage Projects</h1>
                    <p className="page-subtitle">Track project stages and configure ROI rates for each investment.</p>
                </div>
                <Button onClick={() => setIsCreateOpen(true)} className="flex items-center gap-2">
                    <Plus size={18} /> New Project
                </Button>
            </div>

            <div className="projects-stack">
                {isLoading ? (
                    <div className="loading-state">Loading projects...</div>
                ) : projects.length > 0 ? (
                    projects.map((proj) => {
                        const roi = rois[proj.id];
                        return (
                            <Card key={proj.id} className="project-row-card">
                                {/* Cover image */}
                                <div
                                    className="project-cover"
                                    style={{ backgroundImage: `url(${proj.coverImage || 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&q=80'})` }}
                                />

                                {/* Main info */}
                                <div className="project-info">
                                    <div className="project-info-header">
                                        <h3 className="project-row-name">{proj.name}</h3>
                                        <span className="stage-badge">{proj.stage}</span>
                                    </div>
                                    <p className="project-row-desc">{proj.description}</p>
                                    <div className="project-row-meta">
                                        <span><strong>Total Investment:</strong> ${(proj.totalInvestment / 1_000_000).toFixed(1)}M</span>
                                        <span><strong>Investors:</strong> {proj.investorIds.length}</span>
                                    </div>

                                    {/* ROI summary chips */}
                                    {roi ? (
                                        <div className="roi-summary">
                                            {[
                                                { label: 'Mo', value: roi.monthly },
                                                { label: 'Qt', value: roi.quarterly },
                                                { label: '6M', value: roi.halfYearly },
                                                { label: 'Yr', value: roi.yearly },
                                            ].map(({ label, value }) => (
                                                <span key={label} className="roi-chip">
                                                    {label} <strong>{value}%</strong>
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="roi-unset">No ROI rates configured</p>
                                    )}
                                </div>

                                {/* Actions column */}
                                <div className="project-actions-col">
                                    {stageUpdate?.id === proj.id ? (
                                        <div className="stage-edit-block animate-fade-in">
                                            <select
                                                className="input-field stage-select"
                                                value={stageUpdate.stage}
                                                onChange={(e) => setStageUpdate({ id: proj.id, stage: e.target.value as Project['stage'] })}
                                            >
                                                {STAGES.map(s => (
                                                    <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                                                ))}
                                            </select>
                                            <div className="stage-edit-btns">
                                                <Button size="sm" variant="ghost" fullWidth onClick={() => setStageUpdate(null)}>Cancel</Button>
                                                <Button size="sm" variant="primary" fullWidth onClick={() => handleUpdateStage(proj.id, stageUpdate.stage)}>Save</Button>
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            <Button variant="outline" fullWidth size="sm"
                                                onClick={() => setStageUpdate({ id: proj.id, stage: proj.stage })}>
                                                Update Stage
                                            </Button>
                                            <Button variant="primary" fullWidth size="sm"
                                                className="flex items-center justify-center gap-1"
                                                onClick={() => openROI(proj)}>
                                                <Percent size={14} /> Set ROI Rates
                                            </Button>
                                            <Button variant="ghost" fullWidth size="sm"
                                                className="flex items-center justify-center gap-1">
                                                Manage Updates <ChevronRight size={14} />
                                            </Button>
                                        </>
                                    )}
                                </div>
                            </Card>
                        );
                    })
                ) : (
                    <Card className="text-center py-12 project-empty">No projects found. Create one to get started.</Card>
                )}
            </div>

            {/* ── ROI Modal ── */}
            <Modal
                isOpen={!!roiTarget}
                onClose={() => { setRoiTarget(null); setRoiSaved(false); }}
                title={`ROI Rates — ${roiTarget?.name}`}
            >
                {roiSaved ? (
                    <div className="roi-saved-state">
                        <CheckCircle size={40} className="roi-saved-icon" />
                        <p>ROI rates saved successfully!</p>
                    </div>
                ) : (
                    <form onSubmit={handleSaveROI} className="modal-form">
                        <p className="roi-modal-hint">
                            Set the return-on-investment rates for each period. These will be displayed to investors on their dashboard.
                            Values are entered as <strong>percentages</strong> (e.g. <code>2.5</code> = 2.5%).
                        </p>

                        <div className="roi-inputs-grid">
                            <div className="roi-input-group">
                                <div className="roi-period-label roi-period--monthly">Monthly</div>
                                <Input
                                    label="Rate (%)"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    placeholder="e.g. 2.5"
                                    value={roiForm.monthly}
                                    onChange={(e) => setRoiForm(f => ({ ...f, monthly: e.target.value }))}
                                />
                            </div>
                            <div className="roi-input-group">
                                <div className="roi-period-label roi-period--quarterly">Quarterly</div>
                                <Input
                                    label="Rate (%)"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    placeholder="e.g. 7.6"
                                    value={roiForm.quarterly}
                                    onChange={(e) => setRoiForm(f => ({ ...f, quarterly: e.target.value }))}
                                />
                            </div>
                            <div className="roi-input-group">
                                <div className="roi-period-label roi-period--halfyear">Half-Yearly</div>
                                <Input
                                    label="Rate (%)"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    placeholder="e.g. 15.9"
                                    value={roiForm.halfYearly}
                                    onChange={(e) => setRoiForm(f => ({ ...f, halfYearly: e.target.value }))}
                                />
                            </div>
                            <div className="roi-input-group">
                                <div className="roi-period-label roi-period--yearly">Yearly</div>
                                <Input
                                    label="Rate (%)"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    placeholder="e.g. 34.5"
                                    value={roiForm.yearly}
                                    onChange={(e) => setRoiForm(f => ({ ...f, yearly: e.target.value }))}
                                />
                            </div>
                        </div>

                        <div className="modal-actions">
                            <Button type="button" variant="ghost" onClick={() => setRoiTarget(null)}>Cancel</Button>
                            <Button type="submit" variant="primary" disabled={isSavingROI}>
                                {isSavingROI ? 'Saving...' : 'Save ROI Rates'}
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>

            {/* ── Create Modal ── */}
            <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Create New Project">
                <form onSubmit={handleCreate} className="modal-form">
                    <Input label="Project Name" required placeholder="e.g. Skyline Residences"
                        value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} />
                    <div className="input-wrapper w-full">
                        <label className="input-label">Description</label>
                        <textarea
                            className="input-field"
                            style={{ minHeight: '90px', resize: 'vertical' }}
                            placeholder="Brief project description..."
                            value={createForm.description}
                            onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                        />
                    </div>
                    <Input label="Total Investment Goal ($)" type="number" required
                        value={createForm.totalInvestment}
                        onChange={(e) => setCreateForm({ ...createForm, totalInvestment: e.target.value })} />
                    <div className="modal-actions">
                        <Button type="button" variant="ghost" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                        <Button type="submit" variant="primary">Create Project</Button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};
