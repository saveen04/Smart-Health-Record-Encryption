'use client';

export default function Footer() {
    return (
        <footer className="glass" style={{ marginTop: 'auto', padding: '3rem 2.5rem', borderTop: '1px solid var(--glass-border)', background: 'rgba(11, 14, 20, 0.8)', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '3rem', textAlign: 'center' }}>
                {/* Platform Info */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <h3 style={{ color: 'var(--accent)', marginBottom: '1.2rem', fontSize: '1.1rem', letterSpacing: '1px' }}>HEALTH VAULT</h3>
                    <p style={{ fontSize: '0.85rem', opacity: 0.6, lineHeight: '1.6', maxWidth: '300px' }}>
                        The global standard for decentralized, zero-knowledge clinical data preservation.
                    </p>
                    <div style={{ marginTop: '1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div className="status-pulse"></div>
                        <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#34d399', letterSpacing: '2px' }}>SYSTEM OPERATIONAL</span>
                    </div>
                </div>

                {/* Resources */}
                <div>
                    <h4 style={{ marginBottom: '1.2rem', fontSize: '0.9rem', opacity: 0.8, fontWeight: 'bold' }}>ECOSYSTEM</h4>
                    <ul style={{ listStyle: 'none', fontSize: '0.85rem', opacity: 0.6, display: 'grid', gap: '8px' }}>
                        <li style={{ cursor: 'pointer' }} className="hover-accent">Clinical Ledger</li>
                        <li style={{ cursor: 'pointer' }} className="hover-accent">API Documentation</li>
                        <li style={{ cursor: 'pointer' }} className="hover-accent">Transparency Report</li>
                    </ul>
                </div>

                {/* Security */}
                <div>
                    <h4 style={{ marginBottom: '1.2rem', fontSize: '0.9rem', opacity: 0.8, fontWeight: 'bold' }}>SECURITY</h4>
                    <ul style={{ listStyle: 'none', fontSize: '0.85rem', opacity: 0.6, display: 'grid', gap: '8px' }}>
                        <li>AES-256-GCM</li>
                        <li>RSA-4096 Hybrid</li>
                        <li>SHA-512 Signed</li>
                    </ul>
                </div>

                {/* Status/Version */}
                <div>
                    <h4 style={{ marginBottom: '1.2rem', fontSize: '0.9rem', opacity: 0.8, fontWeight: 'bold' }}>NETWORK</h4>
                    <div style={{ fontSize: '0.85rem', opacity: 0.6 }}>
                        <p>Version: 2.1.0-STABLE</p>
                        <p>Latency: 24ms</p>
                        <p style={{ marginTop: '10px' }}>Node ID: <code style={{ fontSize: '0.7rem' }}>VH_182_921_AF</code></p>
                    </div>
                </div>
            </div>

            <div style={{ 
                marginTop: '3rem', 
                paddingTop: '1.5rem', 
                borderTop: '1px solid rgba(255,255,255,0.05)', 
                display: 'flex', 
                flexDirection: 'column',
                gap: '15px',
                alignItems: 'center', 
                fontSize: '0.75rem', 
                opacity: 0.4,
                textAlign: 'center'
            }}>
                <p>&copy; 2026 Health Vault Systems. All cryptographic rights reserved.</p>
                <div style={{ display: 'flex', gap: '20px' }}>
                    <span>PRIVACY</span>
                    <span>AUDIT</span>
                    <span>LEGAL</span>
                </div>
            </div>

            <style jsx>{`
                .status-pulse {
                    width: 8px;
                    height: 8px;
                    background: #34d399;
                    border-radius: 50%;
                    box-shadow: 0 0 10px #34d399;
                    animation: pulse 2s infinite;
                }
                @keyframes pulse {
                    0% { transform: scale(1); opacity: 1; }
                    50% { transform: scale(1.5); opacity: 0.5; }
                    100% { transform: scale(1); opacity: 1; }
                }
                .hover-accent:hover {
                    color: var(--accent);
                    transition: color 0.2s;
                }
            `}</style>
        </footer>
    );
}
