'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from 'next/navigation';
import PasswordModal from '../../components/PasswordModal';

export default function UploadPage() {
    const [file, setFile] = useState(null);
    const [doctors, setDoctors] = useState([]);
    const [selectedDoctor, setSelectedDoctor] = useState('');
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const { user } = useAuth();
    const router = useRouter();

    useEffect(() => {
        const fetchDoctors = async () => {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:5000/api/auth/doctors', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.ok) setDoctors(data);
        };
        fetchDoctors();
    }, []);

    const handleUpload = (e) => {
        e.preventDefault();
        if (!file) return;
        setIsModalOpen(true);
    };

    const processUpload = async () => {
        setIsModalOpen(false);
        setLoading(true);
        setStatus('Encrypting and uploading...');
        
        const formData = new FormData();
        formData.append('file', file);
        if (selectedDoctor) formData.append('doctorId', selectedDoctor);
        
        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:5000/api/records/upload', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });

            if (!res.ok) throw new Error('Upload failed');
            
            setStatus('Record successfully encrypted and stored in vault.');
            setTimeout(() => router.push('/dashboard/records'), 2000);
        } catch (err) {
            setStatus('Error: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ maxWidth: '600px' }}>
            <h1 style={{ marginBottom: '2rem' }}>Secure Upload</h1>
            
            <div className="glass card">
                <p style={{ marginBottom: '1.5rem', opacity: 0.7 }}>
                    Select a medical record (PDF or Image) to upload. Your browser will securely transfer it to our vault where it will be immediately encrypted with your RSA public key.
                </p>

                <form onSubmit={handleUpload}>
                    <div style={{ border: '2px dashed var(--glass-border)', padding: '2rem', textAlign: 'center', borderRadius: '12px', marginBottom: '1.5rem', background: 'rgba(255,255,255,0.02)' }}>
                        <input 
                            type="file" 
                            onChange={(e) => setFile(e.target.files[0])}
                            style={{ display: 'none' }}
                            id="file-upload"
                        />
                        <label htmlFor="file-upload" style={{ cursor: 'pointer' }}>
                            <div style={{ width: '60px', height: '60px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', fontSize: '0.8rem', fontWeight: 'bold', color: 'var(--accent)', border: '1px solid var(--glass-border)' }}>FILE</div>
                            <p>{file ? file.name : 'Click to select medical file'}</p>
                            <p style={{ fontSize: '0.8rem', opacity: 0.5, marginTop: '5px' }}>Support for PDF, JPG, PNG</p>
                        </label>
                    </div>

                    <div style={{ display: 'grid', gap: '8px', marginBottom: '1.5rem' }}>
                        <label style={{ fontSize: '0.8rem', opacity: 0.7 }}>Assign to Clinical Specialist (Optional)</label>
                        <select 
                            className="input-field" 
                            style={{ margin: 0 }}
                            value={selectedDoctor}
                            onChange={(e) => setSelectedDoctor(e.target.value)}
                        >
                            <option value="">-- No Assignment --</option>
                            {doctors.map(doc => (
                                <option key={doc._id} value={doc._id}>{doc.name} ({doc.email})</option>
                            ))}
                        </select>
                    </div>

                    <button 
                        className="btn-primary" 
                        style={{ width: '100%' }}
                        disabled={loading || !file}
                    >
                        {loading ? 'Processing...' : 'Encrypt & Upload'}
                    </button>
                </form>

                {status && (
                    <div className="glass" style={{ marginTop: '1.5rem', padding: '1rem', textAlign: 'center', color: status.includes('Error') ? '#ff4444' : 'var(--accent)' }}>
                        {status}
                    </div>
                )}
            </div>
            
            <div className="glass" style={{ marginTop: '2rem', padding: '1.5rem' }}>
                <h4 style={{ marginBottom: '10px', color: 'var(--accent)', letterSpacing: '1px' }}>SECURE SECURITY NOTE</h4>
                <p style={{ fontSize: '0.85rem', opacity: 0.7 }}>
                    Upon upload, a unique 256-bit AES key is generated for this file. That key is then wrapped with your public key <code>{user?.publicKey?.substring(0, 15)}...</code> ensuring only you (or an authorized doctor) can ever decrypt it.
                </p>
            </div>

            <PasswordModal 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)}
                onConfirm={processUpload}
                title="Authorize Encryption"
                description="Securely seal this medical record into the vault using your password as authorization."
            />
        </div>
    );
}
