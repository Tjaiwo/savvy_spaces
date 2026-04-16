import React, { useEffect, useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card } from '../ui/Card';
import { useAuthStore } from '../../lib/store';
import { api } from '../../lib/mockApi';
import { InvestmentEntry, ProjectROI, Project } from '../../lib/mockDb';
import './ROIChart.css';

type Period = 'monthly' | 'quarterly' | 'halfYearly' | 'yearly';

const PERIOD_LABELS: Record<Period, string> = {
    monthly: 'Monthly',
    quarterly: 'Quarterly',
    halfYearly: 'Half-Yearly',
    yearly: 'Yearly',
};

const fmt = (n: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);

export const ROIChart: React.FC = () => {
    const { user } = useAuthStore();
    const [entries, setEntries] = useState<InvestmentEntry[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [rois, setRois] = useState<Record<string, ProjectROI>>({});
    const [period, setPeriod] = useState<Period>('monthly');
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!user) return;
        const load = async () => {
            setIsLoading(true);
            try {
                const [investorEntries, investorProjects, allRois] = await Promise.all([
                    api.getInvestmentEntries(user.id),
                    api.getProjectsForInvestor(user.id),
                    api.getAllROIs(),
                ]);
                setEntries(investorEntries);
                setProjects(investorProjects);
                const roiMap: Record<string, ProjectROI> = {};
                allRois.forEach(r => { roiMap[r.projectId] = r; });
                setRois(roiMap);
            } catch (err) { console.error(err); } finally { setIsLoading(false); }
        };
        load();
    }, [user]);

    // Net invested across all projects
    const totalPrincipal = useMemo(() =>
        entries.reduce((sum, e) => sum + (e.type === 'deposit' ? e.amount : -e.amount), 0),
        [entries]
    );

    // Weighted average ROI rate for chosen period
    const weightedROI = useMemo(() => {
        let weightedSum = 0;
        let totalWeight = 0;
        projects.forEach(proj => {
            const roi = rois[proj.id];
            if (!roi) return;
            const projectNet = entries
                .filter(e => e.projectId === proj.id)
                .reduce((sum, e) => sum + (e.type === 'deposit' ? e.amount : -e.amount), 0);
            if (projectNet <= 0) return;
            weightedSum += roi[period] * projectNet;
            totalWeight += projectNet;
        });
        return totalWeight > 0 ? weightedSum / totalWeight : 0;
    }, [entries, projects, rois, period]);

    const roiValue = totalPrincipal * (weightedROI / 100);
    const totalValue = totalPrincipal + roiValue;

    // Build chart data: timeline of cumulative deposits with ROI applied at end
    const chartData = useMemo(() => {
        if (entries.length === 0) return [];

        // Sort entries by date and group by month label
        const sorted = [...entries].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

        const monthMap: Map<string, number> = new Map();
        sorted.forEach(e => {
            const month = e.date.slice(0, 7); // YYYY-MM
            const delta = e.type === 'deposit' ? e.amount : -e.amount;
            monthMap.set(month, (monthMap.get(month) ?? 0) + delta);
        });

        const rate = 1 + (weightedROI / 100);
        let runningPrincipal = 0;
        let runningValue = 0;

        return Array.from(monthMap.entries()).map(([month, delta]) => {
            runningPrincipal += delta;
            runningValue = (runningValue + delta) * rate;
            const label = new Date(month + '-01').toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
            return {
                name: label,
                portfolioValue: Math.round(runningValue),
                totalInvestment: Math.round(runningPrincipal),
                profit: Math.round(runningValue - runningPrincipal),
            };
        });
    }, [entries, weightedROI]);

    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            return (
                <div style={{ backgroundColor: 'white', padding: '12px', border: '1px solid #e2e8f0', borderRadius: '8px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}>
                    <p style={{ fontWeight: 'bold', color: '#0f172a', marginBottom: '8px' }}>{label}</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '14px' }}>
                        <p style={{ color: '#10b981' }}>
                            <span style={{ fontWeight: '500' }}>Portfolio Value: </span>{fmt(payload[0]?.value ?? 0)}
                        </p>
                        <p style={{ color: '#64748b' }}>
                            <span style={{ fontWeight: '500' }}>Principal: </span>{fmt(payload[1]?.value ?? 0)}
                        </p>
                        <p style={{ color: '#d4af37', marginTop: '4px', paddingTop: '4px', borderTop: '1px solid #f1f5f9' }}>
                            <span style={{ fontWeight: '500' }}>+{weightedROI.toFixed(2)}% {PERIOD_LABELS[period]} ROI: </span>
                            +{fmt((payload[0]?.value ?? 0) - (payload[1]?.value ?? 0))}
                        </p>
                    </div>
                </div>
            );
        }
        return null;
    };

    if (isLoading) return null;

    if (totalPrincipal === 0) {
        return (
            <Card className="roi-chart-wrapper">
                <div className="roi-chart-header">
                    <h2 className="roi-chart-title">Portfolio Performance</h2>
                    <p className="roi-chart-subtitle">No investment data available yet.</p>
                </div>
            </Card>
        );
    }

    return (
        <Card className="roi-chart-wrapper">
            <div className="roi-chart-header">
                <div>
                    <h2 className="roi-chart-title">Portfolio Performance</h2>
                    <p className="roi-chart-subtitle">
                        {weightedROI > 0
                            ? `${weightedROI.toFixed(2)}% ${PERIOD_LABELS[period].toLowerCase()} compound return across your investments`
                            : 'ROI rates have not been configured yet — contact your account manager.'}
                    </p>
                </div>

                {/* Period selector */}
                <div className="roi-period-tabs">
                    {(Object.keys(PERIOD_LABELS) as Period[]).map(p => (
                        <button
                            key={p}
                            className={`roi-period-tab ${period === p ? 'roi-period-tab--active' : ''}`}
                            onClick={() => setPeriod(p)}
                        >
                            {PERIOD_LABELS[p]}
                        </button>
                    ))}
                </div>

                <div className="roi-stats-container">
                    <div className="roi-stat-box">
                        <p className="roi-stat-label">Total Principal</p>
                        <p className="roi-stat-value">{fmt(totalPrincipal)}</p>
                    </div>
                    <div className="roi-stat-box border-left">
                        <p className="roi-stat-label success">Value w/ ROI</p>
                        <p className="roi-stat-value success">{fmt(totalValue)}</p>
                    </div>
                    <div className="roi-stat-box border-left">
                        <p className="roi-stat-label" style={{ color: '#d4af37' }}>Returns</p>
                        <p className="roi-stat-value" style={{ color: '#d4af37' }}>+{fmt(roiValue)}</p>
                    </div>
                </div>
            </div>

            {chartData.length > 0 && (
                <div className="roi-graph-container">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData} margin={{ top: 10, right: 10, left: 20, bottom: 10 }}>
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#64748b', fontSize: 12 }}
                                tickFormatter={(v) => v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`}
                                dx={-10}
                            />
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                            <Tooltip content={<CustomTooltip />} />
                            <Line type="monotone" dataKey="portfolioValue" name="Portfolio Value"
                                stroke="#10b981" strokeWidth={3}
                                dot={{ r: 4, strokeWidth: 2, fill: '#fff', stroke: '#10b981' }}
                                activeDot={{ r: 6, strokeWidth: 0, fill: '#10b981' }} />
                            <Line type="monotone" dataKey="totalInvestment" name="Principal"
                                stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 5"
                                dot={{ r: 4, strokeWidth: 2, fill: '#fff', stroke: '#94a3b8' }}
                                activeDot={{ r: 6, strokeWidth: 0, fill: '#94a3b8' }} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            )}
        </Card>
    );
};
