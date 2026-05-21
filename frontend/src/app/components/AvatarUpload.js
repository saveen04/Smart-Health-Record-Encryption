'use client';
import { useState, useRef } from 'react';

export default function AvatarUpload({ currentAvatar, onUpload }) {
    const [preview, setPreview] = useState(currentAvatar);
    const [isHovering, setIsHovering] = useState(false);
    const fileInputRef = useRef(null);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64String = reader.result;
                setPreview(base64String);
                onUpload(base64String);
            };
            reader.readAsDataURL(file);
        }
    };

    return (
        <div 
            style={{ position: 'relative', width: '120px', height: '120px', margin: '0 auto 2rem' }}
            onMouseEnter={() => setIsHovering(true)}
            onMouseLeave={() => setIsHovering(false)}
        >
            <div style={{
                width: '100%',
                height: '100%',
                borderRadius: '50%',
                overflow: 'hidden',
                border: '3px solid var(--accent)',
                boxShadow: '0 0 20px var(--accent-muted)',
                background: 'var(--glass)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative'
            }}>
                {preview ? (
                    <img src={preview} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                    <span style={{ fontSize: '0.8rem', opacity: 0.3, fontWeight: 'bold' }}>NO IMAGE</span>
                )}

                {isHovering && (
                    <div 
                        onClick={() => fileInputRef.current.click()}
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            background: 'rgba(0,0,0,0.6)',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            fontSize: '0.8rem',
                            color: 'white',
                            gap: '5px'
                        }}
                    >
                        <span>CHANGE</span>
                        <span style={{ fontSize: '0.7rem', fontWeight: 'bold', opacity: 0.5 }}>UPLOAD</span>
                    </div>
                )}
            </div>
            
            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                style={{ display: 'none' }} 
                accept="image/*"
            />
            
            <div style={{
                position: 'absolute',
                bottom: '5px',
                right: '5px',
                width: '32px',
                height: '32px',
                background: 'var(--accent)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.65rem',
                fontWeight: 'bold',
                color: 'black',
                boxShadow: '0 2px 10px rgba(0,0,0,0.5)'
            }}>
                EDIT
            </div>
        </div>
    );
}
