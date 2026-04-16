import React, { useEffect, useState } from 'react';
import { Card } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { Modal } from '../../ui/Modal';
import { api } from '../../../lib/mockApi';
import { User, Project, InvestmentEntry } from '../../../lib/mockDb';
import {
    Plus, Search, Pencil, Trash2, ChevronDown, ChevronUp,
    Briefcase, TrendingUp, TrendingDown, X, DollarSign
} from 'lucide-react';
import './ManageInvestors.css';

type InvestorRow = Omit<User, 'password'>;

const fmt = (n: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);

export const ManageInvestors: React.FC = () => {
    const [investors, setInvestors] = useState<InvestorRow[]>([]);
    const [allProjects, setAllProjects] = useState<Project[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [expandedId, setExpandedId] = useState<string | null>(null);

    // per-investor investment entries, keyed by investorId
    const [investmentMap, setInvestmentMap] = useState<Record<string, InvestmentEntry[]>>({});

    // Create modal
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [createForm, setCreateForm] = useState({ name: '', email: '', phone: '' });

    // Edit modal
    const [editTarget, setEditTarget] = useState<InvestorRow | null>(null);
    const [editForm, setEditForm] = useState({ name: '', email: '', phone: '' });
    const [isSaving, setIsSaving] = useState(false);

    // Delete confirm
    const [deleteTarget, setDeleteTarget] = useState<InvestorRow | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    // Add investment entry modal
    const [addEntryTarget, setAddEntryTarget] = useState<{ investor: InvestorRow; project: Project } | null>(null);
    const [entryForm, setEntryForm] = useState({ type: 'deposit' as 'deposit' | 'withdrawal', amount: '', date: new Date().toISOString().slice(0, 10), note: '' });
    const [isAddingEntry, setIsAddingEntry] = useState(false);

    const load = async () => {
        setIsLoading(true);
        try {
            const [inv, proj] = await Promise.all([api.getInvestors(), api.getProjectsForAdmin()]);
            setInvestors(inv);
            setAllProjects(proj);
        } catch (err) { console.error(err); } finally { setIsLoading(false); }
    };

    const loadEntriesForInvestor = async (investorId: string) => {
        const entries = await api.getInvestmentEntries(investorId);
        setInvestmentMap(prev => ({ ...prev, [investorId]: entries }));
    };

    useEffect(() => { load(); }, []);

    // When a row is expanded, load its entries
    useEffect(() => {
        if (expandedId && !investmentMap[expandedId]) {
            loadEntriesForInvestor(expandedId);
        }
    }, [expandedId]);

    // ── Create ──────────────────────────────────────────────────────────────────
    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.createInvestor(createForm);
            setIsCreateOpen(false);
            setCreateForm({ name: '', email: '', phone: '' });
            load();
        } catch (err) { console.error(err); }
    };

    // ── Edit ────────────────────────────────────────────────────────────────────
    const openEdit = (inv: InvestorRow) => {
        setEditTarget(inv);
        setEditForm({ name: inv.name, email: inv.email, phone: inv.phone || '' });
    };

    const handleEdit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editTarget) return;
        setIsSaving(true);
        try {
            await api.updateInvestor(editTarget.id, editForm);
            setEditTarget(null);
            load();
        } catch (err) { console.error(err); } finally { setIsSaving(false); }
    };

    // ── Delete ──────────────────────────────────────────────────────────────────
    const handleDelete = async () => {
        if (!deleteTarget) return;
        setIsDeleting(true);
        try {
            await api.deleteInvestor(deleteTarget.id);
            setDeleteTarget(null);
            if (expandedId === deleteTarget.id) setExpandedId(null);
            load();
        } catch (err) { console.error(err); } finally { setIsDeleting(false); }
    };

    // ── Portfolio assignment ─────────────────────────────────────────────────────
    const handleToggleProject = async (investorId: string, projectId: string, currentlyAssigned: boolean) => {
        await api.assignInvestorToProject(investorId, projectId, !currentlyAssigned);
        load();
    };

    // ── Investment Entries ───────────────────────────────────────────────────────
    const openAddEntry = (investor: InvestorRow, project: Project) => {
        setAddEntryTarget({ investor, project });
        setEntryForm({ type: 'deposit', amount: '', date: new Date().toISOString().slice(0, 10), note: '' });
    };

    const handleAddEntry = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!addEntryTarget || !entryForm.amount) return;
        setIsAddingEntry(true);
        try {
            await api.addInvestmentEntry({
                investorId: addEntryTarget.investor.id,
                projectId: addEntryTarget.project.id,
                type: entryForm.type,
                amount: parseFloat(entryForm.amount),
                date: entryForm.date,
                note: entryForm.note,
            });
            setAddEntryTarget(null);
            // Reload entries for this investor
            await loadEntriesForInvestor(addEntryTarget.investor.id);
        } catch (err) { console.error(err); } finally { setIsAddingEntry(false); }
    };

    const handleDeleteEntry = async (entry: InvestmentEntry) => {
        await api.deleteInvestmentEntry(entry.id);
        await loadEntriesForInvestor(entry.investorId);
    };

    // ── Helpers ──────────────────────────────────────────────────────────────────
    const getNetForInvestorProject = (investorId: string, projectId: string) => {
        const entries = investmentMap[investorId] ?? [];
        return entries
            .filter(e => e.projectId === projectId)
            .reduce((sum, e) => sum + (e.type === 'deposit' ? e.amount : -e.amount), 0);
    };

    const filteredInvestors = investors.filter(inv =>
        inv.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inv.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="manage-investors animate-fade-in">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Manage Investors</h1>
                    <p className="page-subtitle">View, edit and manage investor accounts, portfolios and investment figures.</p>
                </div>
                <Button onClick={() => setIsCreateOpen(true)} className="flex items-center gap-2">
                    <Plus size={18} /> Add Investor
                </Button>
            </div>

            <Card className="investor-list-card">
                <div className="search-bar">
                    <Search size={20} className="search-icon" />
                    <input
                        type="text"
                        placeholder="Search investors by name or email..."
                        className="search-input"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                {isLoading ? (
                    <div className="loading-state">Loading investors...</div>
                ) : (
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Phone</th>
                                    <th>Projects</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredInvestors.length > 0 ? (
                                    filteredInvestors.map((inv) => {
                                        const assignedProjects = allProjects.filter(p => p.investorIds.includes(inv.id));
                                        const isExpanded = expandedId === inv.id;
                                        return (
                                            <React.Fragment key={inv.id}>
                                                <tr className={isExpanded ? 'row-expanded' : ''}>
                                                    <td className="font-medium">{inv.name}</td>
                                                    <td>{inv.email}</td>
                                                    <td>{inv.phone || <span className="text-muted">—</span>}</td>
                                                    <td>
                                                        <span className="badge-count">
                                                            {assignedProjects.length} project{assignedProjects.length !== 1 ? 's' : ''}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <div className="action-cell">
                                                            <button
                                                                className="action-btn action-btn--portfolio"
                                                                title="Manage portfolio & investments"
                                                                onClick={() => setExpandedId(isExpanded ? null : inv.id)}
                                                            >
                                                                <Briefcase size={15} />
                                                                {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                                                            </button>
                                                            <button className="action-btn action-btn--edit" title="Edit investor" onClick={() => openEdit(inv)}>
                                                                <Pencil size={15} />
                                                            </button>
                                                            <button className="action-btn action-btn--delete" title="Delete investor" onClick={() => setDeleteTarget(inv)}>
                                                                <Trash2 size={15} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>

                                                {/* ── Expanded panel ── */}
                                                {isExpanded && (
                                                    <tr className="portfolio-row">
                                                        <td colSpan={5}>
                                                            <div className="portfolio-panel">

                                                                {/* Project assignment chips */}
                                                                <p className="portfolio-label">
                                                                    <Briefcase size={14} /> Portfolio for <strong>{inv.name}</strong>
                                                                </p>
                                                                <div className="portfolio-grid">
                                                                    {allProjects.map(proj => {
                                                                        const assigned = proj.investorIds.includes(inv.id);
                                                                        const net = getNetForInvestorProject(inv.id, proj.id);
                                                                        const entries = (investmentMap[inv.id] ?? []).filter(e => e.projectId === proj.id);
                                                                        return (
                                                                            <div key={proj.id} className={`portfolio-project-card ${assigned ? 'card--assigned' : ''}`}>
                                                                                <div className="ppc-header">
                                                                                    <div className="chip-info">
                                                                                        <span className="chip-name">{proj.name}</span>
                                                                                        <span className="chip-stage">{proj.stage}</span>
                                                                                    </div>
                                                                                    <button
                                                                                        className={`chip-toggle ${assigned ? 'chip-toggle--remove' : 'chip-toggle--add'}`}
                                                                                        onClick={() => handleToggleProject(inv.id, proj.id, assigned)}
                                                                                    >
                                                                                        {assigned ? 'Remove' : 'Assign'}
                                                                                    </button>
                                                                                </div>

                                                                                {/* Investment figures (only if assigned) */}
                                                                                {assigned && (
                                                                                    <div className="inv-figures">
                                                                                        <div className="inv-net">
                                                                                            <DollarSign size={13} />
                                                                                            <span>Net invested: <strong className={net >= 0 ? 'text-success' : 'text-danger'}>{fmt(net)}</strong></span>
                                                                                        </div>

                                                                                        {entries.length > 0 && (
                                                                                            <div className="entry-list">
                                                                                                {entries.map(entry => (
                                                                                                    <div key={entry.id} className={`entry-row entry-row--${entry.type}`}>
                                                                                                        <div className="entry-icon">
                                                                                                            {entry.type === 'deposit'
                                                                                                                ? <TrendingUp size={12} />
                                                                                                                : <TrendingDown size={12} />}
                                                                                                        </div>
                                                                                                        <div className="entry-info">
                                                                                                            <span className="entry-amount">{entry.type === 'deposit' ? '+' : '-'}{fmt(entry.amount)}</span>
                                                                                                            <span className="entry-meta">{entry.date}{entry.note ? ` · ${entry.note}` : ''}</span>
                                                                                                        </div>
                                                                                                        <button className="entry-delete" title="Remove entry" onClick={() => handleDeleteEntry(entry)}>
                                                                                                            <X size={11} />
                                                                                                        </button>
                                                                                                    </div>
                                                                                                ))}
                                                                                            </div>
                                                                                        )}

                                                                                        <button className="btn-add-entry" onClick={() => openAddEntry(inv, proj)}>
                                                                                            <Plus size={12} /> Add entry
                                                                                        </button>
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                        );
                                                                    })}
                                                                </div>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </React.Fragment>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan={5} className="text-center py-8 text-slate-500">No investors found.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>

            {/* ── Create Modal ── */}
            <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Create Investor Account">
                <form onSubmit={handleCreate} className="modal-form">
                    <Input label="Full Name" required value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} />
                    <Input label="Email Address" type="email" required value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} />
                    <Input label="Phone Number" value={createForm.phone} onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })} />
                    <div className="modal-note">
                        <strong>Note:</strong> The investor will be given a default password of <code>password123</code>. Public registration is disabled.
                    </div>
                    <div className="modal-actions">
                        <Button type="button" variant="ghost" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                        <Button type="submit" variant="primary">Create Account</Button>
                    </div>
                </form>
            </Modal>

            {/* ── Edit Modal ── */}
            <Modal isOpen={!!editTarget} onClose={() => setEditTarget(null)} title="Edit Investor Profile">
                <form onSubmit={handleEdit} className="modal-form">
                    <Input label="Full Name" required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
                    <Input label="Email Address" type="email" required value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
                    <Input label="Phone Number" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
                    <div className="modal-actions">
                        <Button type="button" variant="ghost" onClick={() => setEditTarget(null)}>Cancel</Button>
                        <Button type="submit" variant="primary" disabled={isSaving}>{isSaving ? 'Saving...' : 'Save Changes'}</Button>
                    </div>
                </form>
            </Modal>

            {/* ── Delete Confirm Modal ── */}
            <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Investor">
                <div className="delete-confirm">
                    <div className="delete-icon-wrap"><Trash2 size={28} /></div>
                    <p className="delete-message">
                        Are you sure you want to permanently delete <strong>{deleteTarget?.name}</strong>?
                        This will remove them from all projects and all investment records.
                    </p>
                    <div className="modal-actions">
                        <Button type="button" variant="ghost" onClick={() => setDeleteTarget(null)}>Cancel</Button>
                        <Button type="button" variant="primary" className="btn-danger" onClick={handleDelete} disabled={isDeleting}>
                            {isDeleting ? 'Deleting...' : 'Yes, Delete'}
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* ── Add Investment Entry Modal ── */}
            <Modal
                isOpen={!!addEntryTarget}
                onClose={() => setAddEntryTarget(null)}
                title={`Add Investment Entry — ${addEntryTarget?.project.name}`}
            >
                <form onSubmit={handleAddEntry} className="modal-form">
                    <div className="input-wrapper w-full">
                        <label className="input-label">Transaction Type</label>
                        <div className="entry-type-toggle">
                            {(['deposit', 'withdrawal'] as const).map(t => (
                                <button
                                    key={t}
                                    type="button"
                                    className={`entry-type-btn ${entryForm.type === t ? `entry-type-btn--active-${t}` : ''}`}
                                    onClick={() => setEntryForm(f => ({ ...f, type: t }))}
                                >
                                    {t === 'deposit' ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                                    {t.charAt(0).toUpperCase() + t.slice(1)}
                                </button>
                            ))}
                        </div>
                    </div>
                    <Input
                        label="Amount ($)"
                        type="number"
                        min="0.01"
                        step="0.01"
                        required
                        placeholder="e.g. 50000"
                        value={entryForm.amount}
                        onChange={(e) => setEntryForm(f => ({ ...f, amount: e.target.value }))}
                    />
                    <Input
                        label="Date"
                        type="date"
                        required
                        value={entryForm.date}
                        onChange={(e) => setEntryForm(f => ({ ...f, date: e.target.value }))}
                    />
                    <Input
                        label="Note (optional)"
                        placeholder="e.g. Initial capital, Top-up..."
                        value={entryForm.note}
                        onChange={(e) => setEntryForm(f => ({ ...f, note: e.target.value }))}
                    />
                    <div className="modal-actions">
                        <Button type="button" variant="ghost" onClick={() => setAddEntryTarget(null)}>Cancel</Button>
                        <Button type="submit" variant="primary" disabled={isAddingEntry}>
                            {isAddingEntry ? 'Saving...' : 'Add Entry'}
                        </Button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};
