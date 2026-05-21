'use client';
import { useAuth } from '../context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Link from 'next/link';
import Footer from '../components/Footer';
import Image from 'next/image';

export default function DashboardLayout({ children }) {
    const { user, logout, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading && !user) {
            router.push('/login');
        }
    }, [user, loading, router]);

    if (loading || !user) {
        return <div style={{ background: '#0b0e14', height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>Loading...</div>;
    }

    return (
        <div className="dashboard-container">
            <aside className="sidebar glass">
                <div style={{ marginBottom: '3rem', display: 'flex', alignItems: 'center', gap: '15px', paddingLeft: '10px' }}>
                    <Image src="/logo.png" alt="Health Vault Logo" width={40} height={40} />
                    <h1 style={{ fontSize: '1.1rem', fontWeight: '900', letterSpacing: '1px', color: 'white', margin: 0 }}>HEALTH <span style={{ color: 'var(--accent)' }}>VAULT</span></h1>
                </div>

                <nav style={{ flex: 1, overflowY: 'auto' }}>
                    <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: 0 }}>
                        {[
                            { name: 'Dashboard', href: '/dashboard' },
                            { name: 'My Records', href: '/dashboard/records' },
                            { name: 'Secure Chat', href: '/dashboard/chat' },
                            { name: 'Live Monitoring', href: '/dashboard/monitoring' },
                            { name: 'Smart AI Insights', href: '/dashboard/insights' },
                        ].map((item) => (
                            <li key={item.name}>
                                <Link 
                                    href={item.href} 
                                    className="glass-shiver"
                                    style={{ 
                                        color: 'white', 
                                        textDecoration: 'none', 
                                        display: 'block', 
                                        padding: '12px 16px', 
                                        borderRadius: '8px', 
                                        fontSize: '0.9rem',
                                        transition: 'all 0.3s' 
                                    }}
                                >
                                    {item.name}
                                </Link>
                            </li>
                        ))}

                        <div style={{ margin: '1.5rem 0', height: '1px', background: 'var(--glass-border)' }}></div>

                        {user.role === 'Doctor' && (
                            <li>
                                <Link href="/dashboard/track" className="glass-shiver" style={{ color: 'var(--accent)', textDecoration: 'none', display: 'block', padding: '12px 16px', borderRadius: '8px', fontSize: '0.9rem', background: 'rgba(45, 212, 191, 0.05)' }}>
                                    Track Patients
                                </Link>
                            </li>
                        )}
                        {user.role === 'Patient' && (
                            <>
                                <li>
                                    <Link href="/dashboard/upload" className="glass-shiver" style={{ color: 'white', textDecoration: 'none', display: 'block', padding: '12px 16px', borderRadius: '8px', fontSize: '0.9rem' }}>
                                        Upload Record
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/dashboard/consent" className="glass-shiver" style={{ color: 'white', textDecoration: 'none', display: 'block', padding: '12px 16px', borderRadius: '8px', fontSize: '0.9rem' }}>
                                        Manage Consent
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/dashboard/vitals" className="glass-shiver" style={{ color: 'var(--accent)', textDecoration: 'none', display: 'block', padding: '12px 16px', borderRadius: '8px', fontSize: '0.9rem', background: 'rgba(45, 212, 191, 0.05)' }}>
                                        Log Daily Vitals
                                    </Link>
                                </li>
                            </>
                        )}
                    </ul>
                </nav>
            </aside>

            <div style={{ marginLeft: 'var(--sidebar-width)', flex: 1, display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
                <header className="top-nav">
                    <div className="nav-profile">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{ position: 'relative' }}>
                                {user.avatar ? (
                                    <img src={user.avatar} alt="Avatar" className="sidebar-avatar" style={{ width: '35px', height: '35px' }} />
                                ) : (
                                    <div className="sidebar-avatar" style={{ width: '35px', height: '35px', background: 'var(--glass)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: 'bold', color: 'rgba(255,255,255,0.3)' }}>ID</div>
                                )}
                                <div style={{ position: 'absolute', bottom: 0, right: 0, width: '8px', height: '8px', background: '#34d399', borderRadius: '50%', border: '2px solid #0b0e14' }}></div>
                            </div>
                            <div>
                                <p style={{ fontWeight: 'bold', fontSize: '0.85rem', color: 'white' }}>{user.name}</p>
                                <p style={{ fontSize: '0.65rem', opacity: 0.5 }}>{user.role.toUpperCase()}</p>
                            </div>
                        </div>

                        <div style={{ width: '1px', height: '20px', background: 'rgba(255,255,255,0.1)' }}></div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                            <Link href="/dashboard/settings" title="Security Settings" style={{ textDecoration: 'none', fontSize: '0.75rem', fontWeight: 'bold', opacity: 0.5, letterSpacing: '1px' }} className="hover-accent">
                                SETTINGS
                            </Link>
                            <button 
                                onClick={logout}
                                className="logout-btn-premium"
                            >
                                Sign Out
                            </button>
                        </div>
                    </div>
                </header>

                <main className="main-content" style={{ flex: 1, padding: '2.5rem', marginLeft: 0 }}>
                    {children}
                </main>
                <Footer />
            </div>
        </div>
    );
}
