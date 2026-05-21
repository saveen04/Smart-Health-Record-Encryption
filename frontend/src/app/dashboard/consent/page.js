'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';

export default function ConsentPage() {
    const { user } = useAuth();
    const [consents, setConsents] = useState([]);
    const [doctors, setDoctors] = useState([]);
    const [selectedDoctor, setSelectedDoctor] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchConsents();
        fetchDoctors();
    }, []);

    const fetchConsents = async () => {
        const token = localStorage.getItem('token');
        const res = await fetch('http://localhost:5000/api/consent/my-consents', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        setConsents(data);
    };

    const fetchDoctors = async () => {
        const token = localStorage.getItem('token');
        // We'll need a way to get all doctors, adding a simple endpoint later if needed
        // For now, let's assume we can fetch them or just add a placeholder search
        const res = await fetch('http://localhost:5000/api/auth/doctors', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        setDoctors(data);
    };

    const grantConsent = async (e) => {
        e.preventDefault();
        if (!selectedDoctor) return;

        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:5000/api/consent/grant', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}` 
                },
                body: JSON.stringify({
                    doctorId: selectedDoctor,
                    accessLevel: 'ALL',
                    expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
                })
            });
            if (res.ok) {
                fetchConsents();
                setSelectedDoctor('');
            }
        } catch (err) {
            alert('Failed to grant consent');
        } finally {
            setLoading(false);
        }
    };

    const revokeConsent = async (consentId) => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`http://localhost:5000/api/consent/revoke/${consentId}`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) fetchConsents();
        } catch (err) {
            alert('Failed to revoke consent');
        }
    };

    return (
        <div style={{ maxWidth: '800px' }}>
            <h1 style={{ marginBottom: '2rem' }}>Consent Management</h1>
            
            <div className="glass card" style={{ marginBottom: '3rem' }}>
                <h3 style={{ marginBottom: '1.5rem' }}>Authorize a Medical Professional</h3>
                <p style={{ opacity: 0.6, fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                    Granting consent allows a doctor to securely decrypt and view your medical records. You can revoke this access at any time.
                </p>

                <form onSubmit={grantConsent} style={{ display: 'flex', gap: '10px' }}>
                    <select 
                        className="input-field" 
                        value={selectedDoctor}
                        onChange={(e) => setSelectedDoctor(e.target.value)}
                        style={{ margin: 0, flex: 1 }}
                    >
                        <option value="">Select a Doctor to Authorize</option>
                        {doctors.map(d => (
                            <option key={d._id} value={d._id}>{d.name} ({d.email})</option>
                        ))}
                    </select>
                    <button className="btn-primary" disabled={loading || !selectedDoctor}>
                        {loading ? 'Processing...' : 'Grant Access'}
                    </button>
                </form>
            </div>

            <h3 style={{ marginBottom: '1.5rem' }}>Active Authorizations</h3>
            <div style={{ display: 'grid', gap: '1rem' }}>
                {consents.length === 0 ? (
                    <div className="glass card" style={{ textAlign: 'center', opacity: 0.5 }}>No active consents found.</div>
                ) : (
                    consents.map(consent => (
                        <div key={consent._id} className="glass card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <h4 style={{ color: 'var(--accent)' }}>{consent.doctorId.name}</h4>
                                <p style={{ fontSize: '0.8rem', opacity: 0.6 }}>{consent.doctorId.email}</p>
                                <p style={{ fontSize: '0.7rem', marginTop: '5px' }}>
                                    Status: <span style={{ color: consent.status === 'ACTIVE' ? 'var(--accent)' : '#ff4444' }}>{consent.status}</span> 
                                    {consent.expiryDate && ` | Expires: ${new Date(consent.expiryDate).toLocaleDateString()}`}
                                </p>
                            </div>
                            {consent.status === 'ACTIVE' && (
                                <button 
                                    onClick={() => revokeConsent(consent._id)}
                                    style={{ background: 'rgba(255,68,68,0.1)', color: '#ff4444', border: '1px solid rgba(255,68,68,0.2)', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer' }}
                                >
                                    Revoke Access
                                </button>
                            )}
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
