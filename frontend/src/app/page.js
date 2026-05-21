'use client';
import { useEffect, useRef } from 'react';
import Link from 'next/link';

export default function Home() {
    const revealRefs = useRef([]);
    revealRefs.current = [];

    const addToRefs = (el) => {
        if (el && !revealRefs.current.includes(el)) {
            revealRefs.current.push(el);
        }
    };

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('visible');
                    }
                });
            },
            { threshold: 0.1 }
        );

        revealRefs.current.forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, []);

    return (
        <div style={{ background: '#0b0e14', color: 'white', minHeight: '100vh' }}>
            {/* --- HERO SECTION --- */}
            <section style={{ 
                height: '100vh', 
                display: 'flex', 
                flexDirection: 'column', 
                alignItems: 'center', 
                justifyContent: 'center',
                textAlign: 'center',
                position: 'relative',
                overflow: 'hidden',
                background: 'radial-gradient(circle at 50% 50%, rgba(45, 212, 191, 0.05) 0%, transparent 70%)'
            }}>
                <div className="reveal visible" style={{ zIndex: 2, padding: '0 2rem' }}>
                    <div style={{ color: 'var(--accent)', fontSize: '0.9rem', fontWeight: 'bold', letterSpacing: '4px', marginBottom: '1.5rem' }}>
                        SECURE CLINICAL ARCHITECTURE
                    </div>
                    <h1 className="text-gradient" style={{ fontSize: 'clamp(2.5rem, 8vw, 5rem)', lineHeight: '1', marginBottom: '1.5rem', fontWeight: '800' }}>
                        Health Vault
                    </h1>
                    <p style={{ fontSize: '1.25rem', opacity: 0.8, maxWidth: '750px', margin: '0 auto 3.5rem', lineHeight: '1.8', fontWeight: '300' }}>
                        Elite Sovereign Clinical Infrastructure architected for absolute privacy. 
                        By orchestrating RSA-2048 identity protocols and AES-256 industrial-grade encapsulation, 
                        we deliver immutable, patient-centric data sovereignty.
                    </p>
                    <div style={{ display: 'flex', gap: '1.5rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                        <Link href="/login" className="btn-primary" style={{ textDecoration: 'none', padding: '1rem 2.5rem', fontSize: '1.1rem' }}>
                            Initialize Session
                        </Link>
                        <a href="#about" style={{ padding: '0.9rem 2rem', borderRadius: '8px', border: '1px solid var(--glass-border)', color: 'white', textDecoration: 'none', background: 'rgba(255,255,255,0.02)' }}>
                            Read Documentation
                        </a>
                    </div>
                </div>

                {/* Decorative Elements */}
                <div className="floating" style={{ position: 'absolute', top: '20%', left: '15%', width: '150px', height: '150px', background: 'var(--accent)', filter: 'blur(120px)', opacity: 0.1 }}></div>
                <div className="floating" style={{ animationDelay: '-3s', position: 'absolute', bottom: '20%', right: '15%', width: '200px', height: '200px', background: '#3b82f6', filter: 'blur(130px)', opacity: 0.1 }}></div>
            </section>

            {/* --- CORE FEATURES --- */}
            <section id="features" style={{ padding: '8rem 2rem', maxWidth: '1200px', margin: '0 auto' }}>
                <div ref={addToRefs} className="reveal" style={{ textAlign: 'center', marginBottom: '5rem' }}>
                    <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>Sovereign Security</h2>
                    <p style={{ opacity: 0.6 }}>Our multi-layered defense ensures data never exists in unencrypted form on our servers.</p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
                    <div ref={addToRefs} className="reveal glass hover-lift" style={{ padding: '2.5rem' }}>
                        <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>🔐</div>
                        <h3 style={{ color: 'var(--accent)', marginBottom: '1rem' }}>Private Security</h3>
                        <p style={{ opacity: 0.7, fontSize: '0.95rem', lineHeight: '1.6' }}>
                            We use private keys that only you control. No one—not even the developers—can decrypt your records without your unique authorization.
                        </p>
                    </div>
                    <div ref={addToRefs} className="reveal glass hover-lift" style={{ padding: '2.5rem' }}>
                        <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>🧬</div>
                        <h3 style={{ color: 'var(--accent)', marginBottom: '1rem' }}>RSA Pipeline</h3>
                        <p style={{ opacity: 0.7, fontSize: '0.95rem', lineHeight: '1.6' }}>
                            Asymmetric key exchange ensures that clinicians can only access patient data after explicit, time-locked consent is granted via the platform.
                        </p>
                    </div>
                    <div ref={addToRefs} className="reveal glass hover-lift" style={{ padding: '2.5rem' }}>
                        <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>⚡</div>
                        <h3 style={{ color: 'var(--accent)', marginBottom: '1rem' }}>Real-time Vitals</h3>
                        <p style={{ opacity: 0.7, fontSize: '0.95rem', lineHeight: '1.6' }}>
                            High-frequency clinical telemetry is captured and analyzed using our FastAPI-based AI engine for immediate health insights.
                        </p>
                    </div>
                </div>
            </section>

            {/* --- THE DEVELOPER --- */}
            <section id="developer" style={{ padding: '8rem 2rem', background: 'rgba(255,255,255,0.01)' }}>
                <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
                    <div ref={addToRefs} className="reveal glass" style={{ display: 'flex', gap: '4rem', alignItems: 'center', padding: '4rem', flexWrap: 'wrap', border: '1px solid rgba(45, 212, 191, 0.2)' }}>
                        <div style={{ flex: '1', minWidth: '300px' }}>
                            <div style={{ color: 'var(--accent)', fontWeight: 'bold', letterSpacing: '2px', marginBottom: '1rem' }}>ENGINEERING EXCELLENCE</div>
                            <h2 style={{ fontSize: '3rem', marginBottom: '1.5rem' }}>Saveen kumar</h2>
                            <p style={{ fontSize: '1.1rem', opacity: 0.8, lineHeight: '1.8', marginBottom: '2rem' }}>
                                A visionary full-stack developer and security enthusiast, Saveen kumar architected Health Vault to bridge 
                                the gap between clinical accessibility and absolute digital privacy.
                            </p>
                            <div style={{ display: 'flex', gap: '2rem' }}>
                                <div>
                                    <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>100%</div>
                                    <div style={{ fontSize: '0.8rem', opacity: 0.5 }}>End-to-End</div>
                                </div>
                                <div style={{ height: '30px', width: '1px', background: 'var(--glass-border)' }}></div>
                                <div>
                                    <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>Next.js</div>
                                    <div style={{ fontSize: '0.8rem', opacity: 0.5 }}>Frontend Stack</div>
                                </div>
                                <div style={{ height: '30px', width: '1px', background: 'var(--glass-border)' }}></div>
                                <div>
                                    <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>FastAPI</div>
                                    <div style={{ fontSize: '0.8rem', opacity: 0.5 }}>AI Engine</div>
                                </div>
                            </div>
                        </div>
                        <div style={{ width: '250px', height: '250px', borderRadius: '30px', overflow: 'hidden', boxShadow: '0 20px 50px rgba(0,0,0,0.5)', border: '2px solid var(--accent)' }}>
                            <img src="/Me.jpeg" style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="Saveen kumar" />
                        </div>
                    </div>
                </div>
            </section>

            {/* --- PROJECT VISION --- */}
            <section id="project" style={{ padding: '10rem 2rem', textAlign: 'center' }}>
                <div ref={addToRefs} className="reveal" style={{ maxWidth: '800px', margin: '0 auto' }}>
                    <h2 style={{ fontSize: '3rem', marginBottom: '2rem' }}>Visionary Infrastructure</h2>
                    <p style={{ fontSize: '1.2rem', opacity: 0.6, lineHeight: '1.8', marginBottom: '4rem' }}>
                        This project was built to empower patients. By decentralizing record control and utilizing 
                        asymmetric encryption, we've created a vault where data is a right, not a resource.
                    </p>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '2rem' }}>
                        <div className="glass" style={{ padding: '1.5rem' }}>
                            <h4 style={{ color: 'var(--accent)' }}>NODE.JS</h4>
                            <p style={{ fontSize: '0.8rem', opacity: 0.5 }}>Core Backend</p>
                        </div>
                        <div className="glass" style={{ padding: '1.5rem' }}>
                            <h4 style={{ color: 'var(--accent)' }}>FASTAPI</h4>
                            <p style={{ fontSize: '0.8rem', opacity: 0.5 }}>Security Logic</p>
                        </div>
                        <div className="glass" style={{ padding: '1.5rem' }}>
                            <h4 style={{ color: 'var(--accent)' }}>MONGODB</h4>
                            <p style={{ fontSize: '0.8rem', opacity: 0.5 }}>Vault Storage</p>
                        </div>
                        <div className="glass" style={{ padding: '1.5rem' }}>
                            <h4 style={{ color: 'var(--accent)' }}>SOCKET.IO</h4>
                            <p style={{ fontSize: '0.8rem', opacity: 0.5 }}>Real-time Sync</p>
                        </div>
                    </div>
                    
                    <div style={{ marginTop: '6rem' }}>
                        <Link href="/login" className="btn-primary" style={{ padding: '1rem 3rem', borderRadius: '50px' }}>
                            Access The Network
                        </Link>
                    </div>
                </div>
            </section>

            {/* --- FOOTER --- */}
            <footer style={{ padding: '4rem 2rem', borderTop: '1px solid var(--glass-border)', textAlign: 'center', opacity: 0.5, fontSize: '0.9rem' }}>
                <p>&copy; 2026 Health Vault System. Architected by Saveen kumar.</p>
                <div style={{ display: 'flex', gap: '2rem', justifyContent: 'center', marginTop: '1rem' }}>
                    <span>Clinical Privacy</span>
                    <span>•</span>
                    <span>Absolute Privacy Architecture</span>
                    <span>•</span>
                    <span>v.2.0.4-LTS</span>
                </div>
            </footer>
        </div>
    );
}
