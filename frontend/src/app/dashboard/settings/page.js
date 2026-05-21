'use client';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import AvatarUpload from '../../components/AvatarUpload';
import { useRouter } from 'next/navigation';

export default function SettingsPage() {
    const { user, updateUser, logout } = useAuth();
    const router = useRouter();
    const [name, setName] = useState(user?.name || '');
    const [email, setEmail] = useState(user?.email || '');
    const [avatar, setAvatar] = useState(user?.avatar || '');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [status, setStatus] = useState({ type: '', msg: '' });
    const [loading, setLoading] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    const handleProfileUpdate = async (e) => {
        if (e) e.preventDefault();
        setLoading(true);
        setStatus({ type: '', msg: '' });

        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:5000/api/auth/profile', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ name, email, avatar })
            });
            const data = await res.json();

            if (res.ok) {
                updateUser(data.user);
                setStatus({ type: 'success', msg: 'Profile identity updated successfully!' });
            } else {
                setStatus({ type: 'error', msg: data.message });
            }
        } catch (err) {
            setStatus({ type: 'error', msg: 'Secure connection failed' });
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteAccount = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:5000/api/auth/profile', {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (res.ok) {
                logout();
                router.push('/login');
            } else {
                const data = await res.json();
                setStatus({ type: 'error', msg: data.message });
            }
        } catch (err) {
            setStatus({ type: 'error', msg: 'Purge operation failed' });
        } finally {
            setLoading(false);
            setShowDeleteConfirm(false);
        }
    };

    const handlePasswordChange = async (e) => {
        e.preventDefault();
        if (password !== confirmPassword) {
            return setStatus({ type: 'error', msg: 'Passwords do not match' });
        }
        if (password.length < 6) {
            return setStatus({ type: 'error', msg: 'Password must be at least 6 characters' });
        }

        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:5000/api/auth/profile', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ password })
            });
            const data = await res.json();

            if (res.ok) {
                setStatus({ type: 'success', msg: 'Credentials updated successfully!' });
                setPassword('');
                setConfirmPassword('');
            } else {
                setStatus({ type: 'error', msg: data.message });
            }
        } catch (err) {
            setStatus({ type: 'error', msg: 'Secure connection failed' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ maxWidth: '900px', margin: '0 auto', paddingBottom: '5rem' }}>
            <div style={{ marginBottom: '3rem' }}>
                <h1 style={{ fontSize: '3rem', fontWeight: '800', background: 'linear-gradient(to right, #fff, #666)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginBottom: '10px' }}>
                    Identity Settings
                </h1>
                <p style={{ opacity: 0.5 }}>Manage your secure profile and cryptographic credentials.</p>
            </div>

            {status.msg && (
                <div style={{ 
                    padding: '1.2rem', 
                    borderRadius: '12px', 
                    marginBottom: '2rem',
                    background: status.type === 'success' ? 'rgba(52, 211, 153, 0.05)' : 'rgba(248, 113, 113, 0.05)',
                    border: `1px solid ${status.type === 'success' ? '#34d399' : '#f87171'}`,
                    color: status.type === 'success' ? '#34d399' : '#f87171',
                    fontSize: '0.9rem',
                    fontWeight: 'bold',
                    textAlign: 'center'
                }}>
                    {status.type === 'success' ? '[IDENTITY VERIFIED]' : '[ACCESS DENIED]'} {status.msg}
                </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '2rem' }}>
                <div style={{ display: 'grid', gap: '2rem' }}>
                    {/* Basic Info */}
                    <div className="glass card" style={{ padding: '2.5rem' }}>
                        <h3 style={{ fontSize: '1.2rem', marginBottom: '2rem', color: 'var(--accent)', fontWeight: 'bold', letterSpacing: '1px' }}>PROFILE DETAILS</h3>
                        
                        <AvatarUpload 
                            currentAvatar={avatar} 
                            onUpload={(newAvatar) => {
                                setAvatar(newAvatar);
                                // We'll let the user click save rather than auto-updating to prevent too many DB writes
                            }} 
                        />

                        <form onSubmit={handleProfileUpdate} style={{ display: 'grid', gap: '1.5rem' }}>
                            <div style={{ display: 'grid', gap: '8px' }}>
                                <label style={{ fontSize: '0.8rem', opacity: 0.5, fontWeight: 'bold' }}>FULL NAME</label>
                                <input 
                                    className="input-field"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Enter your full name"
                                    style={{ margin: 0 }}
                                    required
                                />
                            </div>
                            <div style={{ display: 'grid', gap: '8px' }}>
                                <label style={{ fontSize: '0.8rem', opacity: 0.5, fontWeight: 'bold' }}>EMAIL ADDRESS</label>
                                <input 
                                    className="input-field"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="Enter your email"
                                    style={{ margin: 0 }}
                                    required
                                />
                            </div>
                            <button className="btn-primary" disabled={loading} style={{ width: '100%', marginTop: '1rem' }}>
                                {loading ? 'Syncing Profile...' : 'Save Profile Changes'}
                            </button>
                        </form>
                    </div>

                    {/* Security */}
                    <div className="glass card" style={{ padding: '2.5rem' }}>
                        <h3 style={{ fontSize: '1.2rem', marginBottom: '2rem', color: 'var(--accent)', fontWeight: 'bold', letterSpacing: '1px' }}>SECURITY UPDATES</h3>
                        <form onSubmit={handlePasswordChange} style={{ display: 'grid', gap: '1.5rem' }}>
                            <div style={{ display: 'grid', gap: '8px' }}>
                                <label style={{ fontSize: '0.8rem', opacity: 0.5, fontWeight: 'bold' }}>NEW PASSWORD</label>
                                <input 
                                    className="input-field"
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Minimum 6 characters"
                                    style={{ margin: 0 }}
                                />
                            </div>
                            <div style={{ display: 'grid', gap: '8px' }}>
                                <label style={{ fontSize: '0.8rem', opacity: 0.5, fontWeight: 'bold' }}>CONFIRM PASSWORD</label>
                                <input 
                                    className="input-field"
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="Verify new credentials"
                                    style={{ margin: 0 }}
                                />
                            </div>
                            <button className="btn-primary" disabled={loading} style={{ width: '100%', marginTop: '1rem' }}>
                                {loading ? 'Updating Credentials...' : 'Set New Password'}
                            </button>
                        </form>
                    </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                    {/* Account Metadata */}
                    <div className="glass card" style={{ padding: '2rem' }}>
                        <h3 style={{ fontSize: '1rem', marginBottom: '1.5rem', opacity: 0.6, fontWeight: 'bold' }}>ACCOUNT STATUS</h3>
                        <div style={{ display: 'grid', gap: '15px', fontSize: '0.85rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ opacity: 0.5 }}>Role</span>
                                <span style={{ color: 'var(--accent)', fontWeight: 'bold' }}>{user?.role.toUpperCase()}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ opacity: 0.5 }}>Verified</span>
                                <span style={{ color: '#34d399' }}>Yes</span>
                            </div>
                            <div style={{ paddingTop: '15px', borderTop: '1px solid var(--glass-border)' }}>
                                <p style={{ opacity: 0.5, marginBottom: '5px' }}>Public Identity Hash</p>
                                <code style={{ fontSize: '0.7rem', wordBreak: 'break-all', opacity: 0.8 }}>{user?.publicKey?.substring(0, 80)}...</code>
                            </div>
                        </div>
                    </div>

                    {/* Danger Zone */}
                    <div className="glass card" style={{ padding: '2rem', border: '1px solid rgba(255, 68, 68, 0.2)' }}>
                        <h3 style={{ fontSize: '1rem', marginBottom: '1rem', color: '#ff4444', fontWeight: 'bold' }}>DANGER ZONE</h3>
                        <p style={{ fontSize: '0.8rem', opacity: 0.6, marginBottom: '1.5rem' }}>
                            Permanent deletion will purge all clinical records and identity data from the ledger.
                        </p>
                        
                        {!showDeleteConfirm ? (
                            <button 
                                onClick={() => setShowDeleteConfirm(true)}
                                style={{ background: 'rgba(255, 68, 68, 0.1)', color: '#ff4444', border: '1px solid #ff4444', width: '100%', padding: '10px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold' }}
                            >
                                Purge Account
                            </button>
                        ) : (
                            <div style={{ display: 'grid', gap: '10px' }}>
                                <p style={{ fontSize: '0.8rem', fontWeight: 'bold', color: '#ff4444' }}>Are you absolutely sure?</p>
                                <div style={{ display: 'flex', gap: '10px' }}>
                                    <button 
                                        onClick={() => setShowDeleteConfirm(false)}
                                        style={{ flex: 1, background: 'var(--glass)', color: 'white', border: 'none', padding: '10px', borderRadius: '8px', cursor: 'pointer' }}
                                    >
                                        Cancel
                                    </button>
                                    <button 
                                        onClick={handleDeleteAccount}
                                        style={{ flex: 1, background: '#ff4444', color: 'black', border: 'none', padding: '10px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                                    >
                                        I am sure
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
