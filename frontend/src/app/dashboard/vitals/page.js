'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';

export default function VitalsLog() {
    const { user } = useAuth();
    const [heartRate, setHeartRate] = useState('');
    const [systolic, setSystolic] = useState('');
    const [diastolic, setDiastolic] = useState('');
    const [sugar, setSugar] = useState('');
    const [status, setStatus] = useState({ type: '', msg: '' });
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setStatus({ type: '', msg: '' });

        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:5000/api/vitals', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    heartRate: Number(heartRate),
                    systolic: Number(systolic),
                    diastolic: Number(diastolic),
                    sugar: Number(sugar)
                })
            });

            if (res.ok) {
                setStatus({ type: 'success', msg: 'Health metrics logged successfully!' });
                setHeartRate('');
                setSystolic('');
                setDiastolic('');
                setSugar('');
                setTimeout(() => router.push('/dashboard/insights'), 1500);
            } else {
                setStatus({ type: 'error', msg: 'Failed to log vitals.' });
            }
        } catch (err) {
            setStatus({ type: 'error', msg: 'Connection error' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ maxWidth: '600px', margin: '0 auto' }}>
            <h1 style={{ marginBottom: '0.5rem' }}>Health Log for {user?.name}</h1>
            <p style={{ opacity: 0.5, marginBottom: '2rem' }}>Persistent health metrics for AI trend analysis.</p>

            {status.msg && (
                <div style={{ 
                    padding: '1rem', 
                    borderRadius: '12px', 
                    marginBottom: '2rem',
                    background: status.type === 'success' ? 'rgba(52, 211, 153, 0.1)' : 'rgba(248, 113, 113, 0.1)',
                    border: `1px solid ${status.type === 'success' ? '#34d399' : '#f87171'}`,
                    color: status.type === 'success' ? '#34d399' : '#f87171'
                }}>
                    {status.msg}
                </div>
            )}

            <form className="glass card" style={{ padding: '2.5rem', display: 'grid', gap: '1.5rem' }} onSubmit={handleSubmit}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                    <div style={{ display: 'grid', gap: '8px' }}>
                        <label style={{ fontSize: '0.8rem', opacity: 0.7 }}>Heart Rate (BPM)</label>
                        <input 
                            className="input-field" 
                            type="number" 
                            required 
                            placeholder="e.g. 72" 
                            value={heartRate}
                            onChange={(e) => setHeartRate(e.target.value)}
                            style={{ margin: 0 }}
                        />
                    </div>
                    <div style={{ display: 'grid', gap: '8px' }}>
                        <label style={{ fontSize: '0.8rem', opacity: 0.7 }}>Blood Sugar (mg/dL)</label>
                        <input 
                            className="input-field" 
                            type="number" 
                            required 
                            placeholder="e.g. 110" 
                            value={sugar}
                            onChange={(e) => setSugar(e.target.value)}
                            style={{ margin: 0 }}
                        />
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                    <div style={{ display: 'grid', gap: '8px' }}>
                        <label style={{ fontSize: '0.8rem', opacity: 0.7 }}>Systolic BP (High)</label>
                        <input 
                            className="input-field" 
                            type="number" 
                            required 
                            placeholder="e.g. 120" 
                            value={systolic}
                            onChange={(e) => setSystolic(e.target.value)}
                            style={{ margin: 0 }}
                        />
                    </div>
                    <div style={{ display: 'grid', gap: '8px' }}>
                        <label style={{ fontSize: '0.8rem', opacity: 0.7 }}>Diastolic BP (Low)</label>
                        <input 
                            className="input-field" 
                            type="number" 
                            required 
                            placeholder="e.g. 80" 
                            value={diastolic}
                            onChange={(e) => setDiastolic(e.target.value)}
                            style={{ margin: 0 }}
                        />
                    </div>
                </div>

                <button className="btn-primary" style={{ marginTop: '1rem', padding: '15px' }} disabled={loading}>
                    {loading ? 'Submitting to Vault...' : 'Save Reading'}
                </button>
            </form>

            <div style={{ marginTop: '2rem', display: 'flex', gap: '10px', alignItems: 'center', opacity: 0.4 }}>
                <span style={{ fontSize: '0.7rem', fontWeight: 'bold', color: 'var(--accent)', letterSpacing: '1px' }}>VERIFIED</span>
                <p style={{ fontSize: '0.8rem' }}>Data is indexed via Patient ID and verified for accuracy before analysis.</p>
            </div>
        </div>
    );
}
