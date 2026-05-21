'use client';
import { useState, useEffect } from 'react';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';

export default function MonitoringPage() {
    const socket = useSocket();
    const { user } = useAuth();
    const [stats, setStats] = useState(null);
    const [history, setHistory] = useState([]);
    const [isMonitoring, setIsMonitoring] = useState(false);

    useEffect(() => {
        if (socket) {
            socket.on('health_update', (data) => {
                setStats(data);
                setHistory(prev => [data, ...prev].slice(0, 10));
            });

            socket.on('emergency_notification', (data) => {
                alert(`EMERGENCY: ${data.patientName} is in critical condition!`);
            });
        }
        return () => {
            socket?.off('health_update');
            socket?.off('emergency_notification');
        };
    }, [socket]);

    const toggleMonitoring = () => {
        if (!isMonitoring) {
            socket.emit('start_monitoring', user.id);
            setIsMonitoring(true);
        } else {
            socket.emit('stop_monitoring');
            setIsMonitoring(false);
        }
    };

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3rem' }}>
                <div>
                    <h1 style={{ fontSize: '2.5rem' }}>Live Health Monitoring</h1>
                    <p style={{ opacity: 0.6 }}>Real-time telemetry from connected devices.</p>
                </div>
                <button 
                    onClick={toggleMonitoring}
                    className="btn-primary"
                    style={{ background: isMonitoring ? '#ff4444' : 'var(--accent)', color: isMonitoring ? 'white' : 'black' }}
                >
                    {isMonitoring ? 'Stop Monitoring' : 'Start Live Telemetry'}
                </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
                {/* Heart Rate Card */}
                <div className="glass card" style={{ textAlign: 'center', padding: '3rem' }}>
                    <div style={{ fontSize: '1rem', opacity: 0.5, marginBottom: '1rem' }}>HEART RATE</div>
                    <div style={{ fontSize: '4rem', fontWeight: 'bold', color: stats?.heartRate > 90 ? '#ff4444' : 'var(--accent)' }}>
                        {stats ? stats.heartRate : '--'} <span style={{ fontSize: '1rem', opacity: 0.5 }}>BPM</span>
                    </div>
                    {isMonitoring && <div className="animate-pulse" style={{ marginTop: '10px', color: 'var(--accent)', fontSize: '0.8rem' }}>● LIVE</div>}
                </div>

                {/* Blood Pressure Card */}
                <div className="glass card" style={{ textAlign: 'center', padding: '3rem' }}>
                    <div style={{ fontSize: '1rem', opacity: 0.5, marginBottom: '1rem' }}>BLOOD PRESSURE</div>
                    <div style={{ fontSize: '4rem', fontWeight: 'bold', color: 'white' }}>
                        {stats ? `${stats.systolic}/${stats.diastolic}` : '--/--'} 
                        <span style={{ fontSize: '1rem', opacity: 0.5, marginLeft: '10px' }}>mmHg</span>
                    </div>
                </div>

                {/* Status Card */}
                <div className="glass card">
                    <h3 style={{ marginBottom: '1rem' }}>System Health</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Sensor Connection</span>
                            <span style={{ color: isMonitoring ? 'var(--accent)' : '#ff4444' }}>{isMonitoring ? 'ACTIVE' : 'OFFLINE'}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Data Integrity</span>
                            <span style={{ color: 'var(--accent)' }}>VERIFIED</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Latency</span>
                            <span>{isMonitoring ? '24ms' : '--'}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* History Table */}
            <div className="glass card" style={{ marginTop: '3rem' }}>
                <h3 style={{ marginBottom: '1.5rem' }}>Recent Telemetry Log</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ textAlign: 'left', opacity: 0.5, fontSize: '0.8rem', borderBottom: '1px solid var(--glass-border)' }}>
                            <th style={{ padding: '10px' }}>Timestamp</th>
                            <th style={{ padding: '10px' }}>Heart Rate</th>
                            <th style={{ padding: '10px' }}>Systolic</th>
                            <th style={{ padding: '10px' }}>Diastolic</th>
                        </tr>
                    </thead>
                    <tbody>
                        {history.map((h, i) => (
                            <tr key={i} style={{ borderBottom: '1px solid var(--glass-border)', fontSize: '0.9rem' }}>
                                <td style={{ padding: '10px' }}>{new Date(h.timestamp).toLocaleTimeString()}</td>
                                <td style={{ padding: '10px', color: 'var(--accent)' }}>{h.heartRate} BPM</td>
                                <td style={{ padding: '10px' }}>{h.systolic}</td>
                                <td style={{ padding: '10px' }}>{h.diastolic}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
