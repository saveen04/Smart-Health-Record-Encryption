'use client';
import { useState } from 'react';

export default function PasswordModal({ isOpen, onClose, onConfirm, title, description }) {
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:5000/api/auth/verify-password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ password })
            });

            const data = await res.json();
            if (res.ok && data.success) {
                setPassword('');
                onConfirm(); // Trigger the actual action
            } else {
                setError(data.message || 'Verification failed');
            }
        } catch (err) {
            setError('Connection error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.8)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px'
        }}>
            <div className="glass card animate-fade" style={{ maxWidth: '400px', width: '100%', padding: '2rem' }}>
                <h2 style={{ marginBottom: '1rem', color: 'var(--accent)' }}>{title || 'Security Verification'}</h2>
                <p style={{ fontSize: '0.9rem', opacity: 0.7, marginBottom: '1.5rem' }}>
                    {description || 'Please enter your password to authorize this sensitive action.'}
                </p>

                <form onSubmit={handleSubmit}>
                    <input
                        type="password"
                        className="input-field"
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoFocus
                        required
                    />
                    
                    {error && (
                        <p style={{ color: '#ff4444', fontSize: '0.8rem', marginTop: '10px' }}>{error}</p>
                    )}

                    <div style={{ display: 'flex', gap: '10px', marginTop: '2rem' }}>
                        <button 
                            type="button" 
                            onClick={onClose} 
                            style={{ flex: 1, background: 'rgba(255,255,255,0.05)', color: 'white', border: 'none', padding: '12px', borderRadius: '8px', cursor: 'pointer' }}
                        >
                            Cancel
                        </button>
                        <button 
                            type="submit" 
                            className="btn-primary" 
                            style={{ flex: 2, padding: '12px' }}
                            disabled={loading}
                        >
                            {loading ? 'Verifying...' : 'Confirm'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
