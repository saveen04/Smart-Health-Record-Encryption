'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import Link from 'next/link';

export default function DashboardPage() {
    const { user } = useAuth();
    const socket = useSocket();
    const [stats, setStats] = useState(null);

    useEffect(() => {
        fetchLatestVitals();

        if (socket) {
            socket.on('health_update', (data) => setStats(data));
            if (user?.role === 'Patient') {
                socket.emit('start_monitoring', user.id);
            }
        }
        return () => {
            socket?.off('health_update');
            socket?.emit('stop_monitoring');
        };
    }, [socket, user]);

    const fetchLatestVitals = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:5000/api/vitals/latest', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (!res.ok) {
                console.warn("No baseline vitals found in vault.");
                return;
            }

            const data = await res.json();
            if (data && data.heartRate) {
                setStats(data); // Set as baseline if real data exists
            }
        } catch (err) {
            console.error("Latest fetch failed", err);
        }
    };

    const triggerEmergency = () => {
        if (confirm("🚨 Are you sure you want to trigger a CRITICAL EMERGENCY alert? Your assigned doctor will be notified immediately.")) {
            socket.emit('emergency_alert', {
                patientId: user.id,
                patientName: user.name,
                doctorId: "admin_id_placeholder" 
            });
            alert("Emergency alert sent! Support is on the way.");
        }
    };

    return (
        <div>
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3rem' }}>
                <div>
                    <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>Welcome, {user?.name}</h1>
                    <p style={{ opacity: 0.6 }}>Your personal health data vault is secure and active.</p>
                </div>
                {user?.role === 'Patient' && (
                    <button 
                        onClick={triggerEmergency}
                        style={{ background: '#ff4444', color: 'white', padding: '15px 30px', borderRadius: '12px', border: 'none', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 0 20px rgba(255, 68, 68, 0.3)' }}
                    >
                        🚨 EMERGENCY ALERT
                    </button>
                )}
            </header>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem' }}>
                {/* Heart Rate Widget */}
                <div className="glass card" style={{ position: 'relative', overflow: 'hidden' }}>
                    <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: stats?.heartRate > 90 ? '#ff4444' : '#34d399' }}></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
                        <h3 style={{ fontSize: '0.8rem', opacity: 0.6 }}>HEART RATE</h3>
                        <span style={{ fontSize: '1.2rem' }}>❤️</span>
                    </div>
                    <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: stats?.heartRate > 90 ? '#ff4444' : 'white' }}>
                        {stats ? stats.heartRate : '--'} <span style={{ fontSize: '1rem', opacity: 0.5 }}>BPM</span>
                    </div>
                    {stats?.loggedAt ? (
                        <div style={{ marginTop: '1rem', fontSize: '0.7rem', opacity: 0.4 }}>Last Logged: {new Date(stats.loggedAt).toLocaleTimeString()}</div>
                    ) : (
                        <div className="animate-pulse" style={{ marginTop: '1rem', fontSize: '0.7rem', color: '#34d399' }}>● Monitoring Active</div>
                    )}
                </div>

                {/* Blood Pressure Widget */}
                <div className="glass card" style={{ position: 'relative', overflow: 'hidden' }}>
                    <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: '#fbbf24' }}></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
                        <h3 style={{ fontSize: '0.8rem', opacity: 0.6 }}>BLOOD PRESSURE</h3>
                        <span style={{ fontSize: '1.2rem' }}>🩹</span>
                    </div>
                    <div style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>
                        {stats ? `${stats.systolic}/${stats.diastolic}` : '--/--'} <span style={{ fontSize: '1rem', opacity: 0.5 }}>mmHg</span>
                    </div>
                    <div style={{ marginTop: '1rem', fontSize: '0.7rem', opacity: 0.4 }}>{stats?.systolic > 130 ? 'High Baseline' : 'Normal Baseline'}</div>
                </div>

                {/* Blood Sugar Widget */}
                <div className="glass card" style={{ position: 'relative', overflow: 'hidden' }}>
                    <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: '#f87171' }}></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
                        <h3 style={{ fontSize: '0.8rem', opacity: 0.6 }}>BLOOD SUGAR</h3>
                        <span style={{ fontSize: '1.2rem' }}>🩸</span>
                    </div>
                    <div style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>
                        {stats ? stats.sugar : '--'} <span style={{ fontSize: '1rem', opacity: 0.5 }}>mg/dL</span>
                    </div>
                    <div style={{ marginTop: '1rem', fontSize: '0.7rem', opacity: 0.4 }}>{stats?.sugar > 140 ? 'Hyperglycemia Risk' : 'Optimal Range'}</div>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem', marginTop: '2rem' }}>
                <div className="glass card">
                    <h3 style={{ color: 'var(--accent)', marginBottom: '1rem' }}>Security Protocol</h3>
                    <p style={{ fontSize: '0.9rem', opacity: 0.8, marginBottom: '1.5rem' }}>
                        Your records are protected by industry-leading encryption standards.
                    </p>
                    <div style={{ display: 'flex', gap: '10px' }}>
                        <span className="status-badge status-encrypted">AES-256-GCM</span>
                        <span className="status-badge status-encrypted">RSA-2048</span>
                    </div>
                </div>

                <div className="glass card">
                    <h3 style={{ color: 'var(--accent)', marginBottom: '1rem' }}>Quick Actions</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <Link href="/chat" style={{ background: 'rgba(255,255,255,0.05)', padding: '12px', borderRadius: '8px', textDecoration: 'none', color: 'white' }}>
                            Secure Messaging →
                        </Link>
                        <Link href="/dashboard/records" style={{ background: 'rgba(255,255,255,0.05)', padding: '12px', borderRadius: '8px', textDecoration: 'none', color: 'white' }}>
                            Access Medical Vault →
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
