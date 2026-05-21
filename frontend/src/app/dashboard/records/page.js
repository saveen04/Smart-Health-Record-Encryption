'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import PasswordModal from '../../components/PasswordModal';

export default function RecordsPage() {
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [decryptingId, setDecryptingId] = useState(null);
    const [unlockedRecords, setUnlockedRecords] = useState(new Set());
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [pendingRecord, setPendingRecord] = useState(null);
    const { user, logout } = useAuth();
    
    useEffect(() => {
        fetchRecords();
    }, []);

    const fetchRecords = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:5000/api/records', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.status === 401) {
                console.warn('Session expired or unauthorized. Logging out.');
                logout();
                return;
            }
            if (!res.ok) {
                const errorData = await res.json().catch(() => ({}));
                console.error('Fetch error:', res.status, errorData);
                setRecords([]);
                return;
            }
            const data = await res.json();
            if (Array.isArray(data)) {
                setRecords(data);
            } else {
                console.error('Invalid records data format', data);
                setRecords([]);
            }
        } catch (err) {
            console.error('Failed to fetch records');
        } finally {
            setLoading(false);
        }
    };
    const handleDownload = (recordId, fileName) => {
        setPendingRecord({ id: recordId, name: fileName });
        setIsModalOpen(true);
    };

    const performDecryption = async () => {
        if (!pendingRecord) return;
        const { id, name } = pendingRecord;
        setIsModalOpen(false);
        setDecryptingId(id);
        
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`http://localhost:5000/api/records/download/${id}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (!res.ok) throw new Error('Decryption failed or unauthorized');

            const blob = await res.blob();
            
            // Artificial delay for premium animation effect
            await new Promise(resolve => setTimeout(resolve, 1500));
            
            setUnlockedRecords(prev => new Set([...prev, id]));
            
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = name;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            alert(err.message);
        } finally {
            setDecryptingId(null);
            setPendingRecord(null);
        }
    };

    const StatusIcon = ({ recordId }) => {
        const isDecrypting = decryptingId === recordId;
        const isUnlocked = unlockedRecords.has(recordId);

        if (isDecrypting) {
            return (
                <div className="animate-unlock" style={{ fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--accent)', letterSpacing: '1px' }}>
                    SIGNING...
                </div>
            );
        }

        return (
            <div style={{ 
                fontSize: '0.75rem', 
                fontWeight: 'bold',
                letterSpacing: '1px',
                transition: 'all 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                transform: isUnlocked ? 'scale(1.1)' : 'scale(1)',
                color: isUnlocked ? 'var(--accent)' : 'rgba(255,255,255,0.2)'
            }}>
                {isUnlocked ? 'SECURE' : 'LOCKED'}
            </div>
        );
    };

    return (
        <div className="animate-fade">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
                <div>
                    <h1 style={{ fontSize: '2.5rem', background: 'linear-gradient(to right, #fff, #666)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                        Secure Health Vault
                    </h1>
                    <p style={{ opacity: 0.5, marginTop: '5px' }}>Cryptographically signed clinical assets.</p>
                </div>
                <div style={{ padding: '8px 20px', background: 'var(--accent-muted)', border: '1px solid var(--glass-border)', color: 'var(--accent)', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 'bold', letterSpacing: '1px' }}>
                    {records.length} ENCRYPTED FILES
                </div>
            </div>

            {loading ? (
                <div style={{ textAlign: 'center', padding: '5rem' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: '800', marginBottom: '1rem', letterSpacing: '2px', color: 'var(--accent)' }}>SYNCING</div>
                    <p className="shimmer-text">Synchronizing with Secure Ledger...</p>
                </div>
            ) : records.length === 0 ? (
                <div className="glass card" style={{ textAlign: 'center', padding: '5rem' }}>
                    <div style={{ fontSize: '1.2rem', fontWeight: '800', marginBottom: '1.5rem', opacity: 0.2, letterSpacing: '2px' }}>VAULT EMPTY</div>
                    <p style={{ opacity: 0.5, fontSize: '1.1rem' }}>Your clinical vault is currently empty.</p>
                </div>
            ) : (
                <div style={{ overflowX: 'auto' }} className="glass">
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--glass-border)', background: 'rgba(255,255,255,0.02)' }}>
                                <th style={{ padding: '1.5rem', opacity: 0.6, fontSize: '0.75rem', letterSpacing: '1px' }}>ASSET IDENTIFIER</th>
                                <th style={{ padding: '1.5rem', opacity: 0.6, fontSize: '0.75rem', letterSpacing: '1px' }}>{user.role === 'Patient' ? 'SPECIALIST' : 'PATIENT'}</th>
                                <th style={{ padding: '1.5rem', opacity: 0.6, fontSize: '0.75rem', letterSpacing: '1px' }}>SECURITY LAYER</th>
                                <th style={{ padding: '1.5rem', opacity: 0.6, fontSize: '0.75rem', letterSpacing: '1px', textAlign: 'center' }}>VAULT STATUS</th>
                                <th style={{ padding: '1.5rem', opacity: 0.6, fontSize: '0.75rem', letterSpacing: '1px', textAlign: 'right' }}>COMMAND</th>
                            </tr>
                        </thead>
                        <tbody>
                            {records.map((record) => {
                                const isUnlocked = unlockedRecords.has(record._id);
                                const isDecrypting = decryptingId === record._id;
                                
                                return (
                                    <tr 
                                        key={record._id} 
                                        className={isUnlocked ? 'row-unlocked' : ''}
                                        style={{ 
                                            borderBottom: '1px solid var(--glass-border)', 
                                            transition: 'all 0.4s ease',
                                            opacity: decryptingId && !isDecrypting ? 0.4 : 1,
                                            filter: decryptingId && !isDecrypting ? 'blur(1px)' : 'none'
                                        }}
                                    >
                                        <td style={{ padding: '1.5rem' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                                                <div style={{ width: '40px', height: '40px', background: 'rgba(255,255,255,0.05)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 'bold', color: 'var(--accent)', border: '1px solid var(--glass-border)' }}>
                                                    {record.fileName.endsWith('.pdf') ? 'PDF' : 'IMG'}
                                                </div>
                                                <div>
                                                    <p style={{ fontWeight: '600', color: isUnlocked ? 'var(--accent)' : 'white' }}>{record.fileName}</p>
                                                    <p style={{ fontSize: '0.7rem', opacity: 0.4, fontFamily: 'monospace' }}>OID: {record._id.substring(0, 12)}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td style={{ padding: '1.5rem' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent)' }}></div>
                                                {user.role === 'Patient' 
                                                    ? (record.doctorId?.name || 'Authorized Network') 
                                                    : (record.patientId?.name)
                                                }
                                            </div>
                                        </td>
                                        <td style={{ padding: '1.5rem' }}>
                                            <div style={{ fontSize: '0.7rem' }}>
                                                <p style={{ color: 'var(--accent)', fontWeight: 'bold' }}>AES-256-GCM</p>
                                                <p style={{ opacity: 0.4 }}>SHA-256: {record.hash.substring(0, 8)}...</p>
                                            </div>
                                        </td>
                                        <td style={{ padding: '1.5rem', textAlign: 'center' }}>
                                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px' }}>
                                                <StatusIcon recordId={record._id} />
                                                <span style={{ 
                                                    fontSize: '0.6rem', 
                                                    fontWeight: 'bold', 
                                                    letterSpacing: '1px',
                                                    color: isDecrypting ? 'var(--accent)' : (isUnlocked ? 'var(--accent)' : '#666')
                                                }}>
                                                    {isDecrypting ? 'DECRYPTING...' : (isUnlocked ? 'UNLOCKED' : 'LOCKED')}
                                                </span>
                                            </div>
                                        </td>
                                        <td style={{ padding: '1.5rem', textAlign: 'right' }}>
                                            <button 
                                                onClick={() => handleDownload(record._id, record.fileName)}
                                                disabled={decryptingId !== null}
                                                className={isUnlocked ? 'btn-primary' : ''}
                                                style={{ 
                                                    background: isUnlocked ? 'var(--accent)' : 'transparent', 
                                                    color: isUnlocked ? 'black' : 'white', 
                                                    border: isUnlocked ? 'none' : '1px solid var(--glass-border)', 
                                                    padding: '10px 20px', 
                                                    borderRadius: '8px', 
                                                    fontSize: '0.75rem', 
                                                    cursor: decryptingId ? 'not-allowed' : 'pointer', 
                                                    fontWeight: 'bold',
                                                    transition: 'all 0.3s ease',
                                                    boxShadow: isUnlocked ? '0 0 15px var(--accent-muted)' : 'none'
                                                }}
                                            >
                                                {isDecrypting ? 'Accessing...' : (isUnlocked ? 'Download Copy' : 'Unlock Asset')}
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            <div className="glass card" style={{ marginTop: '3rem' }}>
                <h3 style={{ marginBottom: '1rem' }}>Audit Trail & Integrity</h3>
                <p style={{ fontSize: '0.9rem', opacity: 0.7 }}>
                    Every time a record is decrypted, an entry is made in the distributed ledger. All records are verified against their SHA-256 hash (<code>{records[0]?.hash.substring(0, 20)}...</code>) before being presented.
                </p>
            </div>

            <PasswordModal 
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onConfirm={performDecryption}
                title="Authorize Decryption"
                description="This record is cryptographically locked. Verification is required to access patient data."
            />
        </div>
    );
}
