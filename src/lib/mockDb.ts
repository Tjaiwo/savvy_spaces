export type Role = 'admin' | 'investor';

export interface User {
    id: string;
    email: string;
    name: string;
    role: Role;
    phone?: string;
    password?: string; // Only for mock auth
}

export interface Project {
    id: string;
    name: string;
    description: string;
    stage: 'planning' | 'foundation' | 'construction' | 'roofing' | 'completion';
    totalInvestment: number;
    coverImage?: string;
    investorIds: string[];
}

export interface ProjectUpdate {
    id: string;
    projectId: string;
    date: string;
    title: string;
    content: string;
    images: string[];
}

export interface ProjectDocument {
    id: string;
    projectId: string;
    name: string;
    url: string;
    uploadDate: string;
}

/** Per-investor, per-project amount record. One row per transaction (deposit/withdrawal). */
export interface InvestmentEntry {
    id: string;
    investorId: string;
    projectId: string;
    type: 'deposit' | 'withdrawal';
    amount: number;       // always positive; type determines direction
    date: string;         // ISO date string
    note?: string;
}

/** ROI rates defined per project by the admin. All values are percentages (e.g. 2.5 = 2.5%). */
export interface ProjectROI {
    projectId: string;
    monthly: number;
    quarterly: number;
    halfYearly: number;
    yearly: number;
}

// ─── Initial Mock Data ───────────────────────────────────────────────────────

export const mockUsers: User[] = [
    {
        id: 'admin_1',
        email: 'admin@savvyspaces.com',
        name: 'Admin User',
        role: 'admin',
        password: 'password123',
    },
    {
        id: 'inv_1',
        email: 'investor1@example.com',
        name: 'John Doe',
        role: 'investor',
        phone: '555-0101',
        password: 'password123',
    },
    {
        id: 'inv_2',
        email: 'investor2@example.com',
        name: 'Jane Smith',
        role: 'investor',
        phone: '555-0102',
        password: 'password123',
    }
];

export const mockProjects: Project[] = [
    {
        id: 'proj_1',
        name: 'Skyline Residences',
        description: 'Luxury high-rise apartments in downtown.',
        stage: 'construction',
        totalInvestment: 5000000,
        coverImage: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&q=80',
        investorIds: ['inv_1'],
    },
    {
        id: 'proj_2',
        name: 'Willow Creek Estates',
        description: 'Premium suburban family homes.',
        stage: 'foundation',
        totalInvestment: 2500000,
        coverImage: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&q=80',
        investorIds: ['inv_1', 'inv_2'],
    }
];

export const mockUpdates: ProjectUpdate[] = [
    {
        id: 'upd_1',
        projectId: 'proj_1',
        date: '2023-10-15',
        title: 'Foundation Poured',
        content: 'The foundation for the main tower has been fully poured and is currently curing.',
        images: ['https://images.unsplash.com/photo-1541888086225-f6404f456106?auto=format&fit=crop&q=80']
    },
    {
        id: 'upd_2',
        projectId: 'proj_1',
        date: '2023-11-20',
        title: 'Steel Framework Commenced',
        content: 'Construction team has started erecting the steel framework for the first 5 floors.',
        images: ['https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&q=80']
    }
];

export const mockDocuments: ProjectDocument[] = [
    {
        id: 'doc_1',
        projectId: 'proj_1',
        name: 'Q3 Financial Report.pdf',
        url: '#',
        uploadDate: '2023-10-01'
    },
    {
        id: 'doc_2',
        projectId: 'proj_1',
        name: 'Architectural Blueprints v2.pdf',
        url: '#',
        uploadDate: '2023-09-15'
    }
];

export const mockInvestmentEntries: InvestmentEntry[] = [
    { id: 'ie_1', investorId: 'inv_1', projectId: 'proj_1', type: 'deposit', amount: 50000, date: '2023-12-01', note: 'Initial capital' },
    { id: 'ie_2', investorId: 'inv_1', projectId: 'proj_1', type: 'deposit', amount: 20000, date: '2024-01-15', note: 'Top-up' },
    { id: 'ie_3', investorId: 'inv_1', projectId: 'proj_2', type: 'deposit', amount: 30000, date: '2024-02-10', note: 'Initial capital' },
    { id: 'ie_4', investorId: 'inv_2', projectId: 'proj_2', type: 'deposit', amount: 75000, date: '2024-01-05', note: 'Initial capital' },
];

export const mockProjectROIs: ProjectROI[] = [
    { projectId: 'proj_1', monthly: 2.5, quarterly: 7.6, halfYearly: 15.9, yearly: 34.5 },
    { projectId: 'proj_2', monthly: 2.0, quarterly: 6.1, halfYearly: 12.6, yearly: 26.8 },
];

// ─── DB Initialiser ──────────────────────────────────────────────────────────

const DB_VERSION = '2'; // bump when new collections are added

export const initializeDb = () => {
    // Full reset only on first ever load
    if (!localStorage.getItem('savvyspaces_users')) {
        localStorage.setItem('savvyspaces_users', JSON.stringify(mockUsers));
        localStorage.setItem('savvyspaces_projects', JSON.stringify(mockProjects));
        localStorage.setItem('savvyspaces_updates', JSON.stringify(mockUpdates));
        localStorage.setItem('savvyspaces_documents', JSON.stringify(mockDocuments));
        localStorage.setItem('savvyspaces_investments', JSON.stringify(mockInvestmentEntries));
        localStorage.setItem('savvyspaces_rois', JSON.stringify(mockProjectROIs));
        localStorage.setItem('savvyspaces_db_version', DB_VERSION);
        return;
    }

    // For existing sessions: seed any missing collections added in newer versions
    if (!localStorage.getItem('savvyspaces_investments')) {
        localStorage.setItem('savvyspaces_investments', JSON.stringify(mockInvestmentEntries));
    }
    if (!localStorage.getItem('savvyspaces_rois')) {
        localStorage.setItem('savvyspaces_rois', JSON.stringify(mockProjectROIs));
    }
    localStorage.setItem('savvyspaces_db_version', DB_VERSION);
};
