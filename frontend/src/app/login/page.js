'use client';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'Patient' });
    const [error, setError] = useState('');
    const { login } = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        const endpoint = isLogin ? '/api/auth/login' : '/api/auth/signup';
        
        try {
            const res = await fetch(`http://localhost:5000${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.message);

            if (isLogin) {
                login(data.user, data.token);
            } else {
                setIsLogin(true);
                alert('Signup successful! Please login.');
            }
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div style={{ display: 'flex', minHeight: '100vh', background: '#0b0e14' }}>
            {/* Split 1: Animation and Branding */}
            <div style={{ 
                flex: '1.2', 
                background: 'radial-gradient(circle at top left, #1e293b, #0b0e14)', 
                display: 'flex', 
                flexDirection: 'column', 
                justifyContent: 'center', 
                alignItems: 'center',
                padding: '4rem',
                position: 'relative',
                overflow: 'hidden',
                borderRight: '1px solid var(--glass-border)'
            }}>
                {/* Decorative Particles */}
                <div className="glass animate-float" style={{ position: 'absolute', top: '15%', left: '10%', width: '100px', height: '100px', borderRadius: '20px', opacity: 0.2 }}></div>
                <div className="glass animate-float-delayed" style={{ position: 'absolute', bottom: '20%', right: '15%', width: '150px', height: '150px', borderRadius: '30px', opacity: 0.1 }}></div>
                <div style={{ position: 'absolute', top: '40%', right: '10%', width: '60px', height: '60px', background: 'var(--accent)', borderRadius: '50%', filter: 'blur(40px)', opacity: 0.1 }}></div>

                <div style={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
                    <h2 style={{ color: 'var(--accent)', fontSize: '1rem', letterSpacing: '4px', marginBottom: '1.5rem' }}>VAULT HEALTH</h2>
                    <h1 style={{ fontSize: '3.5rem', fontWeight: 'bold', lineHeight: '1', color: 'white', marginBottom: '2rem' }}>
                        Your Medical Data, <br />
                        <span style={{ color: 'var(--accent)' }}>Secured Forever.</span>
                    </h1>
                    <p style={{ maxWidth: '450px', margin: '0 auto', opacity: 0.6, fontSize: '1.1rem', lineHeight: '1.6' }}>
                        Experience the gold standard in medical record encryption. Built on AES-256 and RSA-2048 security protocols.
                    </p>
                </div>

                <div style={{ marginTop: '4rem', display: 'flex', gap: '2rem' }}>
                    <div className="glass" style={{ padding: '1rem', fontSize: '0.8rem', opacity: 0.5 }}>SHA-256 Verified</div>
                    <div className="glass" style={{ padding: '1rem', fontSize: '0.8rem', opacity: 0.5 }}>End-to-End Encrypted</div>
                </div>
            </div>

            {/* Split 2: Login Form */}
            <div style={{ flex: '0.8', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '2rem' }}>
                <div className="glass card animate-fade" style={{ width: '100%', maxWidth: '420px', padding: '3rem' }}>
                    <h1 style={{ marginBottom: '0.5rem', color: 'var(--accent)' }}>
                        {isLogin ? 'Welcome Back' : 'Join the Vault'}
                    </h1>
                    <p style={{ opacity: 0.7, marginBottom: '2.5rem', fontSize: '0.9rem' }}>
                        {isLogin ? 'Please enter your credentials to access your records.' : 'Create your secure profile to start managing health data.'}
                    </p>

                    <form onSubmit={handleSubmit}>
                        {!isLogin && (
                            <input
                                className="input-field"
                                placeholder="Full Name"
                                required
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            />
                        )}
                        <input
                            className="input-field"
                            type="email"
                            placeholder="Email Address"
                            required
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        />
                        <input
                            className="input-field"
                            type="password"
                            placeholder="Password"
                            required
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        />
                        
                        {!isLogin && (
                            <div style={{ marginTop: '10px' }}>
                                <label style={{ fontSize: '0.8rem', opacity: 0.5, marginLeft: '5px' }}>Access Role</label>
                                <select 
                                    className="input-field"
                                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                >
                                    <option value="Patient">Patient</option>
                                    <option value="Doctor">Doctor</option>
                                </select>
                            </div>
                        )}

                        {error && <p style={{ color: '#ff4444', fontSize: '0.8rem', marginTop: '10px' }}>{error}</p>}

                        <button className="btn-primary" style={{ width: '100%', marginTop: '2.5rem', padding: '1rem' }}>
                            {isLogin ? 'Login Securely' : 'Generate Keys & Sign Up'}
                        </button>
                    </form>

                    <p style={{ marginTop: '2rem', textAlign: 'center', fontSize: '0.9rem', opacity: 0.6 }}>
                        {isLogin ? "New to Vault Health?" : "Already protected?"}{' '}
                        <span 
                            style={{ color: 'var(--accent)', cursor: 'pointer', fontWeight: 'bold' }}
                            onClick={() => setIsLogin(!isLogin)}
                        >
                            {isLogin ? 'Create Account' : 'Sign In'}
                        </span>
                    </p>

                    <div style={{ marginTop: '3rem', fontSize: '0.7rem', opacity: 0.3, textAlign: 'center' }}>
                        SECURED BY VAULT SHIELD SYSTEM
                    </div>
                </div>
            </div>
        </div>
    );
}
