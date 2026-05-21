'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';

export default function TrackPatientsPage() {
    const [patients, setPatients] = useState([]);
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [vitals, setVitals] = useState([]);
    const [loading, setLoading] = useState(true);
    const { user, logout } = useAuth();

    const [searchQuery, setSearchQuery] = useState('');
    const [allPatients, setAllPatients] = useState([]);

    useEffect(() => {
        if (user?.role !== 'Doctor') return;
        fetchPatients();
    }, [user]);

    const fetchPatients = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:5000/api/auth/patients', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.status === 401) {
                logout();
                return;
            }
            if (res.ok) setAllPatients(data);
        } catch (err) {
            console.error("Failed to fetch patients");
        } finally {
            setLoading(false);
        }
    };

    const filteredPatients = allPatients.filter(p => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        p.email.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const viewVitals = async (patientId) => {
        setLoading(true);
        setSelectedPatient(allPatients.find(p => p._id === patientId));
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`http://localhost:5000/api/vitals/patient/${patientId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.ok) {
                setVitals(data);
            }
        } catch (err) {
            alert("Could not load patient telemetry.");
        } finally {
            setLoading(false);
        }
    };

    if (user?.role !== 'Doctor') {
        return <div className="glass card" style={{ padding: '3rem', textAlign: 'center' }}>
            <h2 style={{ color: '#ff4444' }}>Access Denied</h2>
            <p style={{ opacity: 0.6 }}>This terminal is reserved for authorized clinical staff only.</p>
        </div>;
    }

    return (
        <div className="animate-fade">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
                <div>
                    <h1 style={{ fontSize: '2.5rem', background: 'linear-gradient(to right, #fff, #666)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                        Clinical Oversight
                    </h1>
                    <p style={{ opacity: 0.5, marginTop: '5px' }}>Monitoring global patient telemetry and diagnostic trends.</p>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: selectedPatient ? '380px 1fr' : '1fr', gap: '2rem', transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)' }}>
                {/* Patient List */}
                <div className="glass" style={{ borderRadius: '16px', overflow: 'hidden', height: 'fit-content' }}>
                    <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--glass-border)', background: 'rgba(255,255,255,0.02)' }}>
                        <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', letterSpacing: '1px' }}>PATIENT GLOBAL LIST</h3>
                        <div style={{ position: 'relative' }}>
                            <input 
                                className="input-field"
                                placeholder="Search Name or Email..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                style={{ margin: 0, paddingLeft: '40px', borderRadius: '12px', fontSize: '0.9rem' }}
                            />
                            <span style={{ position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)', opacity: 0.3, fontSize: '0.8rem' }}>🔍</span>
                        </div>
                    </div>
                    <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
                        {filteredPatients.length === 0 ? (
                            <div style={{ padding: '3rem', textAlign: 'center', opacity: 0.3 }}>No patients found</div>
                        ) : (
                            filteredPatients.map(p => (
                                <div 
                                    key={p._id} 
                                    onClick={() => viewVitals(p._id)}
                                    style={{ 
                                        padding: '1.2rem 1.5rem', 
                                        borderBottom: '1px solid var(--glass-border)', 
                                        cursor: 'pointer',
                                        background: selectedPatient?._id === p._id ? 'rgba(45, 212, 191, 0.1)' : 'transparent',
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        transition: 'all 0.2s'
                                    }}
                                    className="hover-bright"
                                >
                                    <div>
                                        <p style={{ fontWeight: 'bold', fontSize: '1rem', color: selectedPatient?._id === p._id ? 'var(--accent)' : 'white' }}>{p.name}</p>
                                        <p style={{ fontSize: '0.75rem', opacity: 0.4, fontFamily: 'monospace' }}>{p.email}</p>
                                    </div>
                                    <div style={{ 
                                        fontSize: '0.65rem', 
                                        fontWeight: 'bold', 
                                        letterSpacing: '1px', 
                                        color: selectedPatient?._id === p._id ? 'var(--accent)' : 'rgba(255,255,255,0.2)',
                                        border: `1px solid ${selectedPatient?._id === p._id ? 'var(--accent)' : 'rgba(255,255,255,0.1)'}`,
                                        padding: '4px 8px',
                                        borderRadius: '6px'
                                    }}>
                                        {selectedPatient?._id === p._id ? 'VIEWING' : 'SELECT'}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Patient Telemetry Detail */}
                {selectedPatient && (
                    <div className="animate-fade">
                        <div className="glass card" style={{ marginBottom: '2rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                                <h2 style={{ color: 'var(--accent)' }}>Vital Trends: {selectedPatient.name}</h2>
                                <button onClick={() => setSelectedPatient(null)} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', opacity: 0.5 }}>Close Detail ✕</button>
                            </div>

                            {vitals.length === 0 ? (
                                <p style={{ textAlign: 'center', padding: '3rem', opacity: 0.5 }}>No telemetry data found for this patient in the secure vault.</p>
                            ) : (
                                <div style={{ overflowX: 'auto' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                        <thead>
                                            <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--glass-border)', opacity: 0.6, fontSize: '0.8rem' }}>
                                                <th style={{ padding: '1rem' }}>Timestamp</th>
                                                <th style={{ padding: '1rem' }}>Heart Rate</th>
                                                <th style={{ padding: '1rem' }}>Blood Pressure</th>
                                                <th style={{ padding: '1rem' }}>Glucose</th>
                                                <th style={{ padding: '1rem' }}>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {vitals.map((v, i) => (
                                                <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                                    <td style={{ padding: '1rem', fontSize: '0.85rem' }}>{new Date(v.loggedAt).toLocaleString()}</td>
                                                    <td style={{ padding: '1rem' }}>{v.heartRate} BPM</td>
                                                    <td style={{ padding: '1rem' }}>{v.systolic}/{v.diastolic}</td>
                                                    <td style={{ padding: '1rem' }}>{v.sugar} mg/dL</td>
                                                    <td style={{ padding: '1rem' }}>
                                                        <span style={{ 
                                                            fontSize: '0.65rem', 
                                                            padding: '2px 8px', 
                                                            borderRadius: '10px', 
                                                            background: v.heartRate > 90 || v.sugar > 140 ? 'rgba(255, 68, 68, 0.2)' : 'rgba(52, 211, 153, 0.2)',
                                                            color: v.heartRate > 90 || v.sugar > 140 ? '#ff4444' : '#34d399'
                                                        }}>
                                                            {v.heartRate > 90 || v.sugar > 140 ? 'CRITICAL' : 'OPTIMAL'}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                        
                        <div className="glass card" style={{ background: 'linear-gradient(135deg, rgba(45, 212, 191, 0.05) 0%, rgba(0,0,0,0) 100%)' }}>
                            <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <span style={{ fontSize: '0.7rem', fontWeight: 'bold', color: 'var(--accent)', letterSpacing: '2px' }}>AI</span> ANALYSIS
                            </h3>
                            <p style={{ opacity: 0.7, fontSize: '0.9rem', lineHeight: '1.6' }}>
                                Based on the {vitals.length} logs retrieved from the encrypted vault, the patient's baseline metrics are 
                                {vitals[vitals.length-1]?.heartRate > 90 ? ' currently elevated. Immediate clinical intervention or follow-up is recommended.' : ' within normal clinical ranges. Continue regular monitoring.'}
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
