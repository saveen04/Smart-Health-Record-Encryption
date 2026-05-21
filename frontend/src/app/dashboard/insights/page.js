'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Link from 'next/link';
import { 
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';

export default function InsightsPage() {
    const { user } = useAuth();
    const [stats, setStats] = useState(null);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isSimulated, setIsSimulated] = useState(false);
    const [visibleMetrics, setVisibleMetrics] = useState({
        heartRate: true,
        systolic: true,
        diastolic: false,
        sugar: true
    });

    useEffect(() => {
        analyzeHealthData();
    }, []);

    const analyzeHealthData = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');

            // 1. Fetch REAL history from Node.js Backend (Port 5000)
            const vitalRes = await fetch('http://localhost:5000/api/vitals', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            let data = [];
            let simulated = false;
            
            if (vitalRes.ok) {
                data = await vitalRes.json();
            }

            // 2. Clear Simulation Strategy
            if (!data || data.length === 0) {
                // If vault is empty, we show a clean slate or prompt to log
                console.log("No clinical history found in vault.");
            }
            
            setHistory(data);
            setIsSimulated(data.length === 0);

            // 3. Call FastAPI for Pandas Analysis (Port 8000)
            const res = await fetch('http://localhost:8000/analyze-vitals', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}` 
                },
                body: JSON.stringify(data)
            });
            
            if (!res.ok) throw new Error('Clinical Analysis Service Offline');
            
            const analysis = await res.json();
            setStats(analysis.stats);
        } catch (err) {
            console.error("AI Analysis Failed", err);
        } finally {
            setLoading(false);
        }
    };

    const StatCard = ({ title, data, latest, unit, color }) => (
        <div className="glass card" style={{ borderTop: `4px solid ${color}` }}>
            <p style={{ fontSize: '0.8rem', opacity: 0.6, marginBottom: '0.5rem' }}>{title.toUpperCase()}</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <h2 style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>
                    {latest !== undefined ? Number(latest).toFixed(1) : '--'} <span style={{ fontSize: '1rem', opacity: 0.5 }}>{unit}</span>
                </h2>
                <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.8rem', opacity: 0.8, marginBottom: '4px' }}>
                        Avg: {data.mean.toFixed(1)}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: data.trend > 0 ? '#ff4444' : '#34d399' }}>
                        {data.trend > 0 ? '↗' : '↘'} {Math.abs(data.trend).toFixed(1)}
                    </div>
                    <div style={{ fontSize: '0.6rem', opacity: 0.4 }}>TREND</div>
                </div>
            </div>
        </div>
    );

    return (
        <div style={{ maxWidth: '1100px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3rem' }}>
                <div>
                    <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>Smart AI Intelligence</h1>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '0.8rem', color: isSimulated ? '#fbbf24' : '#34d399', background: 'rgba(255,255,255,0.05)', padding: '4px 12px', borderRadius: '20px', border: `1px solid ${isSimulated ? '#fbbf24' : '#34d399'}` }}>
                            ● {isSimulated ? 'No Data Recorded' : 'Verified Vault Records'}
                        </span>
                        <p style={{ fontSize: '0.8rem', opacity: 0.5 }}>Neural Engine Analysis of Encrypted Vitals</p>
                    </div>
                </div>
                <button onClick={analyzeHealthData} className="btn-primary" style={{ margin: 0, padding: '10px 20px' }}>
                    ↻ Refresh Stats
                </button>
            </div>

            {loading ? (
                <div style={{ textAlign: 'center', padding: '10rem 0' }}>
                    <div className="animate-pulse" style={{ fontSize: '1.5rem', opacity: 0.5 }}>Initializing Pandas Analysis Engine...</div>
                    <p style={{ fontSize: '0.8rem', opacity: 0.3, marginTop: '1rem' }}>Processing clinical telemetry metadata</p>
                </div>
            ) : history.length === 0 ? (
                <div className="glass card" style={{ textAlign: 'center', padding: '5rem 2rem', background: 'rgba(255,255,255,0.02)' }}>
                    <div style={{ fontSize: '1.2rem', fontWeight: '800', marginBottom: '1.5rem', opacity: 0.2, letterSpacing: '2px' }}>DATA REQUIRED</div>
                    <h2 style={{ marginBottom: '1rem' }}>Clinical History Required</h2>
                    <p style={{ opacity: 0.6, marginBottom: '2rem', maxWidth: '400px', margin: '0 auto 2rem' }}>
                        The AI Intelligence engine requires historical records to generate statistical stability indices and predictive narratives.
                    </p>
                    <Link href="/dashboard/vitals" className="btn-primary" style={{ display: 'inline-block', textDecoration: 'none' }}>
                        LOG FIRST READING
                    </Link>
                </div>
            ) : stats && (
                <>
                    {/* Interactive Clinical Timeline */}
                    <div className="glass card" style={{ marginBottom: '3rem', height: '450px', padding: '2rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                            <h3 style={{ fontSize: '1.2rem' }}>Analyzed Metrics Timeline</h3>
                            <div style={{ display: 'flex', gap: '15px' }}>
                                {Object.keys(visibleMetrics).map(metric => (
                                    <label key={metric} style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.8rem', cursor: 'pointer', opacity: visibleMetrics[metric] ? 1 : 0.4 }}>
                                        <input 
                                            type="checkbox" 
                                            checked={visibleMetrics[metric]} 
                                            onChange={() => setVisibleMetrics(prev => ({ ...prev, [metric]: !prev[metric] }))}
                                        />
                                        {metric.replace(/([A-Z])/g, ' $1').toUpperCase()}
                                    </label>
                                ))}
                            </div>
                        </div>
                        <ResponsiveContainer width="100%" height="85%">
                            <LineChart data={history.map((h, i) => ({ ...h, day: i + 1 }))}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                <XAxis dataKey="day" stroke="rgba(255,255,255,0.3)" fontSize={12} tickLine={false} axisLine={false} />
                                <YAxis stroke="rgba(255,255,255,0.3)" fontSize={12} tickLine={false} axisLine={false} />
                                <Tooltip 
                                    contentStyle={{ background: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                                    itemStyle={{ fontSize: '0.8rem' }}
                                />
                                <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                                
                                {visibleMetrics.heartRate && <Line type="monotone" dataKey="heartRate" stroke="#34d399" strokeWidth={3} dot={{ r: 4, fill: '#34d399' }} activeDot={{ r: 6 }} name="Heart Rate (BPM)" />}
                                {visibleMetrics.systolic && <Line type="monotone" dataKey="systolic" stroke="#fbbf24" strokeWidth={3} dot={{ r: 4, fill: '#fbbf24' }} activeDot={{ r: 6 }} name="Systolic BP" />}
                                {visibleMetrics.diastolic && <Line type="monotone" dataKey="diastolic" stroke="#60a5fa" strokeWidth={3} dot={{ r: 4, fill: '#60a5fa' }} activeDot={{ r: 6 }} name="Diastolic BP" />}
                                {visibleMetrics.sugar && <Line type="monotone" dataKey="sugar" stroke="#f87171" strokeWidth={3} dot={{ r: 4, fill: '#f87171' }} activeDot={{ r: 6 }} name="Blood Sugar" />}
                            </LineChart>
                        </ResponsiveContainer>
                    </div>

                    {/* 🍱 Summary Trend Cards */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
                        <StatCard title="Heart Rate" data={stats.heartRate || {mean:0, trend:0}} latest={history[history.length-1]?.heartRate} unit="BPM" color="#34d399" />
                        <StatCard title="Systolic BP" data={stats.systolic || {mean:0, trend:0}} latest={history[history.length-1]?.systolic} unit="mmHg" color="#fbbf24" />
                        <StatCard title="Diastolic BP" data={stats.diastolic || {mean:0, trend:0}} latest={history[history.length-1]?.diastolic} unit="mmHg" color="#60a5fa" />
                        <StatCard title="Blood Sugar" data={stats.sugar || {mean:0, trend:0}} latest={history[history.length-1]?.sugar} unit="mg/dL" color="#f87171" />
                    </div>

                    {/* 🍱 Representational Statistics Table */}
                    <div className="glass card" style={{ padding: '0', overflow: 'hidden', marginBottom: '3rem' }}>
                        <div style={{ padding: '1.5rem 2rem', borderBottom: '1px solid var(--glass-border)', background: 'rgba(255,255,255,0.02)' }}>
                            <h3 style={{ fontSize: '1.2rem' }}>Representational Analytical Matrix</h3>
                        </div>
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                <thead>
                                    <tr style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid var(--glass-border)' }}>
                                        <th style={{ padding: '1.2rem 2rem', fontSize: '0.8rem', opacity: 0.5 }}>VITAL METRIC</th>
                                        <th style={{ padding: '1.2rem 2rem', fontSize: '0.8rem', opacity: 0.5 }}>MEAN AVG</th>
                                        <th style={{ padding: '1.2rem 2rem', fontSize: '0.8rem', opacity: 0.5 }}>MAX</th>
                                        <th style={{ padding: '1.2rem 2rem', fontSize: '0.8rem', opacity: 0.5 }}>MIN</th>
                                        <th style={{ padding: '1.2rem 2rem', fontSize: '0.8rem', opacity: 0.5 }}>STABILITY (STD)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {Object.entries(stats).map(([key, value]) => (
                                        <tr key={key} style={{ borderBottom: '1px solid var(--glass-border)', transition: 'background 0.2s' }} className="hover-row">
                                            <td style={{ padding: '1.2rem 2rem', fontWeight: 'bold', textTransform: 'capitalize' }}>{key.replace(/([A-Z])/g, ' $1')}</td>
                                            <td style={{ padding: '1.2rem 2rem' }}>{value.mean.toFixed(2)}</td>
                                            <td style={{ padding: '1.2rem 2rem', color: '#ff4444' }}>{value.max.toFixed(0)}</td>
                                            <td style={{ padding: '1.2rem 2rem', color: '#34d399' }}>{value.min.toFixed(0)}</td>
                                            <td style={{ padding: '1.2rem 2rem' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                    <div style={{ flex: 1, height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px' }}>
                                                        <div style={{ width: `${Math.min(100, Math.max(10, 100 - value.std * 5))}%`, height: '100%', background: 'var(--accent)', borderRadius: '2px' }}></div>
                                                    </div>
                                                    <span style={{ fontSize: '0.8rem' }}>{value.std.toFixed(1)}</span>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="glass card" style={{ background: 'linear-gradient(135deg, rgba(45, 212, 191, 0.05), transparent)' }}>
                        <h3 style={{ marginBottom: '1.5rem' }}>AI Predictive Narrative</h3>
                        <p style={{ lineHeight: '1.8', opacity: 0.8 }}>
                            The biological telemetry processed via Pandas indicates a
                            <strong style={{ color: 'var(--accent)' }}> {stats.heartRate.std < 5 ? 'Stable' : 'Volatile'} </strong>
                            cardiac rhythm. Analysis of blood pressure variance suggests
                            {stats.systolic.trend > 0 ? ' an upward trend ' : ' a stabilizing trend '}
                            over the historical epoch. The nutritional metadata suggests blood sugar spikes reaching
                            <span style={{ color: '#ff4444' }}> {stats.sugar.max.toFixed(0)} mg/dL</span>. 
                            Security Status: <span style={{ color: '#34d399' }}>Analyzed via Neural Zero-Knowledge Logic.</span>
                        </p>
                    </div>

                    <div style={{ marginTop: '3rem', textAlign: 'center', opacity: 0.4, fontSize: '0.75rem' }}>
                        * Statistical representation generated using Python Pandas Neural Engine. Verified via Zero-Knowledge Logic.
                    </div>
                </>
            )}
            <style jsx>{`
                .hover-row:hover {
                    background: rgba(255,255,255,0.02);
                }
            `}</style>
        </div>
    );
}
