import { User, Project, ProjectUpdate, ProjectDocument, InvestmentEntry, ProjectROI } from './mockDb';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const getStorage = <T>(key: string): T[] => {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
};

const setStorage = <T>(key: string, data: T[]) => {
    localStorage.setItem(key, JSON.stringify(data));
};

export const api = {
    // ─── Auth ──────────────────────────────────────────────────────────────────
    async login(email: string, password: string): Promise<{ user: Omit<User, 'password'>, token: string }> {
        await delay(500);
        const users = getStorage<User>('savvyspaces_users');
        const user = users.find(u => u.email === email && u.password === password);
        if (!user) throw new Error("Invalid credentials");
        const { password: _, ...userWithoutPassword } = user;
        return { user: userWithoutPassword, token: 'mock-jwt-token' };
    },

    // ─── Users ─────────────────────────────────────────────────────────────────
    async getInvestors(): Promise<Omit<User, 'password'>[]> {
        await delay(300);
        const users = getStorage<User>('savvyspaces_users');
        return users.filter(u => u.role === 'investor').map(({ password, ...u }) => u);
    },

    async createInvestor(userData: Omit<User, 'id' | 'role'>): Promise<void> {
        await delay(400);
        const users = getStorage<User>('savvyspaces_users');
        const newUser: User = { ...userData, id: `inv_${Date.now()}`, role: 'investor' };
        setStorage('savvyspaces_users', [...users, newUser]);
    },

    async updateInvestor(id: string, updates: Partial<Pick<User, 'name' | 'email' | 'phone'>>): Promise<void> {
        await delay(400);
        const users = getStorage<User>('savvyspaces_users');
        setStorage('savvyspaces_users', users.map(u => u.id === id ? { ...u, ...updates } : u));
    },

    async deleteInvestor(id: string): Promise<void> {
        await delay(400);
        const users = getStorage<User>('savvyspaces_users');
        setStorage('savvyspaces_users', users.filter(u => u.id !== id));
        const projects = getStorage<Project>('savvyspaces_projects');
        setStorage('savvyspaces_projects', projects.map(p => ({
            ...p,
            investorIds: p.investorIds.filter(iid => iid !== id),
        })));
        // Also remove their investment entries
        const entries = getStorage<InvestmentEntry>('savvyspaces_investments');
        setStorage('savvyspaces_investments', entries.filter(e => e.investorId !== id));
    },

    // ─── Projects ──────────────────────────────────────────────────────────────
    async getProjectsForInvestor(investorId: string): Promise<Project[]> {
        await delay(400);
        const projects = getStorage<Project>('savvyspaces_projects');
        return projects.filter(p => p.investorIds.includes(investorId));
    },

    async getAllProjects(): Promise<Project[]> {
        await delay(300);
        return getStorage<Project>('savvyspaces_projects');
    },

    async getProjectsForAdmin(): Promise<Project[]> {
        await delay(300);
        return getStorage<Project>('savvyspaces_projects');
    },

    async getProjectDetails(projectId: string): Promise<{ project: Project; updates: ProjectUpdate[]; documents: ProjectDocument[] }> {
        await delay(500);
        const projects = getStorage<Project>('savvyspaces_projects');
        const project = projects.find(p => p.id === projectId);
        if (!project) throw new Error("Project not found");
        const allUpdates = getStorage<ProjectUpdate>('savvyspaces_updates');
        const updates = allUpdates.filter(u => u.projectId === projectId).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        const allDocs = getStorage<ProjectDocument>('savvyspaces_documents');
        const documents = allDocs.filter(d => d.projectId === projectId);
        return { project, updates, documents };
    },

    async updateProjectStage(projectId: string, stage: Project['stage']): Promise<void> {
        await delay(400);
        const projects = getStorage<Project>('savvyspaces_projects');
        setStorage('savvyspaces_projects', projects.map(p => p.id === projectId ? { ...p, stage } : p));
    },

    async assignInvestorToProject(investorId: string, projectId: string, assign: boolean): Promise<void> {
        await delay(300);
        const projects = getStorage<Project>('savvyspaces_projects');
        const updated = projects.map(p => {
            if (p.id !== projectId) return p;
            const ids = assign
                ? [...new Set([...p.investorIds, investorId])]
                : p.investorIds.filter(id => id !== investorId);
            return { ...p, investorIds: ids };
        });
        setStorage('savvyspaces_projects', updated);
    },

    async addProjectUpdate(update: Omit<ProjectUpdate, 'id'>): Promise<void> {
        await delay(500);
        const updates = getStorage<ProjectUpdate>('savvyspaces_updates');
        setStorage('savvyspaces_updates', [...updates, { ...update, id: `upd_${Date.now()}` }]);
    },

    async addProjectDocument(doc: Omit<ProjectDocument, 'id'>): Promise<void> {
        await delay(500);
        const docs = getStorage<ProjectDocument>('savvyspaces_documents');
        setStorage('savvyspaces_documents', [...docs, { ...doc, id: `doc_${Date.now()}` }]);
    },

    // ─── Investment Entries ────────────────────────────────────────────────────

    /** Get all entries for a specific investor (optionally filtered by project) */
    async getInvestmentEntries(investorId: string, projectId?: string): Promise<InvestmentEntry[]> {
        await delay(200);
        const entries = getStorage<InvestmentEntry>('savvyspaces_investments');
        return entries
            .filter(e => e.investorId === investorId && (!projectId || e.projectId === projectId))
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    },

    /** Get all entries across ALL investors for a project (admin view) */
    async getProjectInvestmentEntries(projectId: string): Promise<InvestmentEntry[]> {
        await delay(200);
        const entries = getStorage<InvestmentEntry>('savvyspaces_investments');
        return entries
            .filter(e => e.projectId === projectId)
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    },

    async addInvestmentEntry(entry: Omit<InvestmentEntry, 'id'>): Promise<void> {
        await delay(400);
        const entries = getStorage<InvestmentEntry>('savvyspaces_investments');
        setStorage('savvyspaces_investments', [
            ...entries,
            { ...entry, id: `ie_${Date.now()}` }
        ]);
    },

    async deleteInvestmentEntry(entryId: string): Promise<void> {
        await delay(300);
        const entries = getStorage<InvestmentEntry>('savvyspaces_investments');
        setStorage('savvyspaces_investments', entries.filter(e => e.id !== entryId));
    },

    // ─── Project ROI ───────────────────────────────────────────────────────────

    async getProjectROI(projectId: string): Promise<ProjectROI | null> {
        await delay(200);
        const rois = getStorage<ProjectROI>('savvyspaces_rois');
        return rois.find(r => r.projectId === projectId) ?? null;
    },

    async getAllROIs(): Promise<ProjectROI[]> {
        await delay(200);
        return getStorage<ProjectROI>('savvyspaces_rois');
    },

    async upsertProjectROI(roi: ProjectROI): Promise<void> {
        await delay(400);
        const rois = getStorage<ProjectROI>('savvyspaces_rois');
        const exists = rois.some(r => r.projectId === roi.projectId);
        if (exists) {
            setStorage('savvyspaces_rois', rois.map(r => r.projectId === roi.projectId ? roi : r));
        } else {
            setStorage('savvyspaces_rois', [...rois, roi]);
        }
    },
};
