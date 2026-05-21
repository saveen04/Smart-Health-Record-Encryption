'use client';
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

export default function ChatPage() {
    const { user, logout, updateUser } = useAuth();
    const socket = useSocket();
    const [conversations, setConversations] = useState([]);
    const [activeConv, setActiveConv] = useState(null);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [joinRoomId, setJoinRoomId] = useState('');
    const [onlineUsers, setOnlineUsers] = useState(new Set());
    const chatEndRef = useRef(null);
    const fileInputRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const [isRecording, setIsRecording] = useState(false);
    const [recordingTime, setRecordingTime] = useState(0);

    // ✅ Sync security keys if missing from session
    useEffect(() => {
        const syncKeys = async () => {
            if (user && !user.privateKeyEncrypted) {
                try {
                    const token = localStorage.getItem('token');
                    const res = await fetch('http://localhost:5000/api/auth/me', {
                        headers: { 'Authorization': `Bearer ${token}` }
                    });
                    if (res.ok) {
                        const fullData = await res.json();
                        updateUser({ privateKeyEncrypted: fullData.privateKeyEncrypted });
                    }
                } catch (err) {
                    console.error("Failed to sync keys:", err);
                }
            }
        };
        syncKeys();
    }, [user, updateUser]);

    useEffect(() => {
        fetchConversations();
    }, []);

    useEffect(() => {
        if (activeConv) {
            fetchMessages(activeConv._id);
        }
    }, [activeConv]);

    useEffect(() => {
        if (socket) {
            socket.on('receive_message', async (message) => {
                // Refresh list of conversations so the new message updates the preview
                fetchConversations();

                if (activeConv && message.conversationId === activeConv._id) {
                    let decrypted = "";
                    if (message.messageType === 'text' || message.messageType === 'like') {
                        decrypted = await decryptMessage(message);
                    }
                    setMessages(prev => [...prev, { ...message, content: decrypted }]);
                }
            });

            // Presence Listeners
            socket.on('user_status', ({ userId, status }) => {
                setOnlineUsers(prev => {
                    const next = new Set(prev);
                    if (status === 'online') next.add(userId);
                    else next.delete(userId);
                    return next;
                });
            });

            socket.on('online_list', (userIds) => {
                setOnlineUsers(new Set(userIds));
            });
            
            // Presence sync is now handled by SocketContext on connect
        }
        return () => {
            socket?.off('receive_message');
            socket?.off('user_status');
            socket?.off('online_list');
        };
    }, [socket, activeConv, user.id]);

    // Join/Leave room logic for real-time messages
    useEffect(() => {
        if (socket && activeConv) {
            socket.emit('join_room', { userId: user.id, conversationId: activeConv._id });
        }
        return () => {
            if (socket && activeConv) {
                socket.emit('leave_room', activeConv._id);
            }
        };
    }, [socket, activeConv, user.id]);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const fetchConversations = async () => {
        const token = localStorage.getItem('token');
        const res = await fetch('http://localhost:5000/api/chat', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const text = await res.text();
        try {
            if (res.status === 401) {
                console.warn("Session expired. Logging out.");
                logout();
                return;
            }
            const data = JSON.parse(text);
            if (res.ok) setConversations(data);
        } catch (err) {
            console.error("fetchConversations expected JSON but got HTML", text);
        }
    };

    const fetchMessages = async (convId) => {
        const token = localStorage.getItem('token');
        const res = await fetch(`http://localhost:5000/api/chat/${convId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const text = await res.text();
        try {
            if (res.status === 401) {
                logout();
                return;
            }
            const data = JSON.parse(text);
            if (res.ok) {
                const processedMessages = await Promise.all(data.map(async (m) => {
                    if (m.messageType === 'text' || m.messageType === 'like') {
                        return { ...m, content: await decryptMessage(m) };
                    }
                    return { ...m, content: "" }; // Content is ignored for media anyway
                }));
                setMessages(processedMessages);
            }
        } catch (err) {
            console.error("fetchMessages expected JSON but got HTML", text);
        }
    };

    const decryptMessage = async (msg) => {
        try {
            // Fix: senderId might be an object or a string. Compare IDs safely.
            const senderIdString = typeof msg.senderId === 'object' ? msg.senderId._id : msg.senderId;
            const isMe = senderIdString.toString() === user.id.toString();
            
            // If sender, use sender payload. If receiver, use normal payload.
            const content = isMe && msg.senderContentEncrypted ? msg.senderContentEncrypted : msg.contentEncrypted;
            const aesKey = isMe && msg.senderEncryptedAesKey ? msg.senderEncryptedAesKey : msg.encryptedAesKey;
            const nonce = isMe && msg.senderNonce ? msg.senderNonce : msg.nonce;

            const formData = new FormData();
            formData.append('encrypted_data_b64', content);
            formData.append('encrypted_aes_key_b64', aesKey);
            formData.append('nonce_b64', nonce);
            
            // Fix: Use the private key directly from the user object
            if (!user.privateKeyEncrypted) {
                // This shouldn't happen after the sync effect, but as a safeguard:
                return "[Waiting for keys...]";
            }
            formData.append('private_key', user.privateKeyEncrypted);

            const res = await fetch('http://localhost:8000/decrypt-text', {
                method: 'POST',
                body: formData
            });
            const data = await res.json();
            return data.text || "[Decryption Error]";
        } catch (err) {
            console.error("Decryption failed:", err);
            return "[Decryption Error]";
        }
    };

    const sendMessage = async (e, type = 'text', mediaData = null) => {
        if (e) e.preventDefault();
        if ((!newMessage.trim() && type === 'text') || !activeConv) return;

        setLoading(true);
        try {
            const receiver = activeConv.participants.find(p => p._id !== user.id);
            if (!receiver) {
                alert("Waiting for someone to join the room!");
                setLoading(false);
                return;
            }

            let payload = {
                conversationId: activeConv._id,
                senderId: user.id,
                receiverId: receiver._id,
                messageType: type
            };

            if (type === 'like') {
                // Likes are simple, no encryption needed for just a "like" signal or we can encrypt a heart
                const heart = "❤️";
                const crypto = await encryptContent(heart, receiver.publicKey);
                const senderCrypto = await encryptContent(heart, user.publicKey);
                payload = { ...payload, ...crypto, ...senderCrypto };
            } else if (type === 'text') {
                const crypto = await encryptContent(newMessage, receiver.publicKey);
                const senderCrypto = await encryptContent(newMessage, user.publicKey);
                payload = { ...payload, ...crypto, ...senderCrypto };
            } else {
                // Media/Audio (Raw URLs, no encryption metadata needed)
                payload = { 
                    ...payload, 
                    contentEncrypted: "MEDIA_ASSET", // Placeholder
                    mediaUrl: mediaData.mediaUrl
                };
            }

            socket.emit('send_message', payload);
            if (type === 'text') setNewMessage('');
        } catch (err) {
            alert('Failed to send message');
        } finally {
            setLoading(false);
        }
    };

    const encryptContent = async (text, publicKey) => {
        const formData = new FormData();
        formData.append('text', text);
        formData.append('public_key', publicKey);
        const res = await fetch('http://localhost:8000/encrypt-text', { method: 'POST', body: formData });
        const data = await res.json();
        return {
            contentEncrypted: data.encrypted_data_b64,
            encryptedAesKey: data.encrypted_aes_key_b64,
            nonce: data.nonce_b64
        };
    };

    const sendLike = () => sendMessage(null, 'like');

    const handleMediaSelect = async (e) => {
        const file = e.target.files[0];
        if (!file || !activeConv) return;

        setLoading(true);
        try {
            const receiver = activeConv.participants.find(p => p._id !== user.id);
            if (!receiver) return;

            const formData = new FormData();
            formData.append('file', file);

            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:5000/api/chat/media/upload', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            });

            if (!res.ok) throw new Error('Upload failed');
            const mediaData = await res.json();

            // Send via socket
            sendMessage(null, file.type.startsWith('image/') ? 'image' : 'file', mediaData);
        } catch (err) {
            alert('Media upload failed');
        } finally {
            setLoading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const recorder = new MediaRecorder(stream);
            mediaRecorderRef.current = recorder;
            const chunks = [];

            recorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunks.push(e.data);
            };

            recorder.onstop = async () => {
                const audioBlob = new Blob(chunks, { type: 'audio/webm' });
                await uploadVoiceMessage(audioBlob);
                stream.getTracks().forEach(track => track.stop());
            };

            recorder.start();
            setIsRecording(true);
            setRecordingTime(0);
        } catch (err) {
            alert('Microphone access denied');
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
        }
    };

    useEffect(() => {
        let timer;
        if (isRecording) {
            timer = setInterval(() => setRecordingTime(t => t + 1), 1000);
        }
        return () => clearInterval(timer);
    }, [isRecording]);

    const uploadVoiceMessage = async (blob) => {
        const formData = new FormData();
        const file = new File([blob], "voice_message.webm", { type: 'audio/webm' });
        formData.append('file', file);

        const token = localStorage.getItem('token');
        const res = await fetch('http://localhost:5000/api/chat/media/upload', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
            body: formData
        });

        if (res.ok) {
            const mediaData = await res.json();
            sendMessage(null, 'audio', mediaData);
        }
    };

    const Avatar = ({ name }) => (
        <div style={{ 
            width: '40px', 
            height: '40px', 
            borderRadius: '50%', 
            background: 'var(--accent-muted)', 
            color: 'var(--accent)', 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center', 
            fontWeight: 'bold',
            fontSize: '0.9rem',
            border: '1px solid var(--accent-muted)'
        }}>
            {name.charAt(0)}
        </div>
    );

    const [searchQuery, setSearchQuery] = useState('');
    const [allUsers, setAllUsers] = useState([]);

    useEffect(() => {
        fetchConversations();
        fetchAllUsers();
    }, []);

    const fetchAllUsers = async () => {
        try {
            const token = localStorage.getItem('token');
            const endpoint = user.role === 'Doctor' ? 'http://localhost:5000/api/auth/patients' : 'http://localhost:5000/api/auth/doctors';
            const res = await fetch(endpoint, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (Array.isArray(data)) {
                setAllUsers(data);
            } else {
                setAllUsers([]);
            }
        } catch (err) {
            console.error("fetchAllUsers failed:", err);
            setAllUsers([]);
        }
    };

    const startConversation = async (otherUserId) => {
        const token = localStorage.getItem('token');
        const res = await fetch('http://localhost:5000/api/chat', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify({ receiverId: otherUserId })
        });
        const text = await res.text();
        try {
            const newConv = JSON.parse(text);
            if (res.ok) {
                fetchConversations();
                setActiveConv(newConv);
                setSearchQuery('');
            }
        } catch(err) {
            console.error("startConversation expected JSON but got HTML", text);
        }
    };

    const createRoom = async () => {
        const token = localStorage.getItem('token');
        const res = await fetch('http://localhost:5000/api/chat/room/create', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        let text = await res.text();
        try {
            const newConv = JSON.parse(text);
            if (res.ok) {
                fetchConversations();
                setActiveConv(newConv);
                alert(`Secure session initiated! Room Number: ${newConv.roomId}`);
            } else {
                alert('Failed to create room: ' + (newConv.message || text));
            }
        } catch (err) {
            console.error("SyntaxError: Response is not JSON. Received:", text);
            alert("Backend returned HTML instead of JSON! Check console.");
        }
    };

    const joinRoom = async () => {
        if (!joinRoomId.trim()) return;
        const token = localStorage.getItem('token');
        const res = await fetch('http://localhost:5000/api/chat/room/join', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify({ roomId: joinRoomId.trim() })
        });
        
        const text = await res.text();
        try {
            const joinedConv = JSON.parse(text);
            if (res.ok) {
                fetchConversations();
                setActiveConv(joinedConv);
                setJoinRoomId('');
            } else {
                alert('Room joining failed: ' + joinedConv.message);
            }
        } catch (err) {
            alert('Room not found or server HTML error.');
            console.error(text);
        }
    };

    const getChatPartner = (conv) => {
        const otherUser = Array.isArray(conv.participants) ? conv.participants.find(p => p._id !== user.id) : null;
        
        if (conv.roomType === 'group' || conv.roomId) {
            return {
                id: otherUser?._id || null,
                name: `Room: ${conv.roomId}`,
                role: otherUser ? `${otherUser.name} joined` : 'Waiting for participant...',
                isRoom: true,
                publicKey: otherUser?.publicKey || null
            };
        }
        
        return otherUser ? {
            id: otherUser._id,
            name: otherUser.name,
            role: otherUser.role,
            isRoom: false,
            publicKey: otherUser.publicKey
        } : { name: 'Unknown', role: 'Participant', isRoom: false };
    };

    const filteredConversations = conversations.filter(conv => {
        const partner = getChatPartner(conv);
        const nameToSearch = partner.name || '';
        return nameToSearch.toLowerCase().includes(searchQuery.toLowerCase());
    });

    const filteredDiscovery = (Array.isArray(allUsers) ? allUsers : []).filter(u => 
        u._id !== user.id && 
        u.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !conversations.some(c => c.participants.some(p => p._id === u._id))
    );

    return (
        <div style={{ display: 'flex', height: 'calc(100vh - 180px)', gap: '1.5rem' }}>
            {/* Conversations List */}
            <div className="glass" style={{ width: '380px', display: 'flex', flexDirection: 'column', borderRadius: '16px', overflow: 'hidden' }}>
                <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--glass-border)', background: 'rgba(255,255,255,0.02)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <h3 style={{ fontSize: '1.4rem', fontWeight: 'bold' }}>Sessions</h3>
                        <button 
                            className="btn-primary" 
                            style={{ margin: 0, padding: '8px 12px', borderRadius: '10px', fontSize: '0.8rem' }}
                            onClick={createRoom}
                        >
                            + Create Room
                        </button>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                        <input 
                            className="input-field"
                            placeholder="Enter Room ID..."
                            value={joinRoomId}
                            onChange={(e) => setJoinRoomId(e.target.value)}
                            style={{ flex: 1, margin: 0, borderRadius: '12px', fontSize: '0.9rem', border: '1px solid rgba(255,255,255,0.1)', paddingLeft: '12px' }}
                        />
                        <button 
                            className="btn-primary" 
                            onClick={joinRoom}
                            style={{ margin: 0, padding: '8px 16px', borderRadius: '10px', fontSize: '0.8rem', background: 'var(--accent-muted)', color: 'var(--accent)' }}
                        >
                            Join
                        </button>
                    </div>
                    <div style={{ position: 'relative' }}>
                        <input 
                            id="chat-search"
                            className="input-field"
                            placeholder="Find Clinical Staff..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            style={{ margin: 0, paddingLeft: '35px', borderRadius: '12px', fontSize: '0.9rem', border: '1px solid rgba(255,255,255,0.1)' }}
                        />
                        <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', opacity: 0.4, fontSize: '0.75rem', fontWeight: 'bold' }}>FIND</span>
                    </div>
                </div>
                
                <div style={{ flex: 1, overflowY: 'auto', padding: '0.5rem' }}>
                    {searchQuery && filteredDiscovery.length > 0 && (
                        <div style={{ marginBottom: '1.5rem' }}>
                            <p style={{ fontSize: '0.7rem', opacity: 0.5, padding: '0 1rem 0.5rem', letterSpacing: '1px' }}>GLOBAL DISCOVERY</p>
                            {filteredDiscovery.map(u => (
                                <div 
                                    key={u._id}
                                    onClick={() => startConversation(u._id)}
                                    style={{ 
                                        padding: '0.8rem 1rem', 
                                        cursor: 'pointer', 
                                        borderRadius: '12px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '1rem',
                                        background: 'rgba(255,255,255,0.05)',
                                        marginBottom: '5px'
                                    }}
                                    className="conv-item"
                                >
                                    <Avatar name={u.name} />
                                    <div>
                                        <p style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>{u.name}</p>
                                        <p style={{ fontSize: '0.7rem', color: 'var(--accent)' }}>Initialize secure session</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    <p style={{ fontSize: '0.7rem', opacity: 0.5, padding: '1rem 1rem 0.5rem', letterSpacing: '1px' }}>ACTIVE SESSIONS</p>
                    {filteredConversations.map(conv => {
                        const partner = getChatPartner(conv);
                        const isActive = activeConv?._id === conv._id;
                        return (
                            <div 
                                key={conv._id}
                                onClick={() => setActiveConv(conv)}
                                style={{ 
                                    padding: '1rem', 
                                    cursor: 'pointer', 
                                    background: isActive ? 'rgba(45, 212, 191, 0.15)' : 'transparent',
                                    borderRadius: '12px',
                                    marginBottom: '0.5rem',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '1rem',
                                    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                                    border: isActive ? '1px solid var(--accent)' : '1px solid transparent',
                                }}
                                className="conv-item"
                            >
                                <Avatar name={partner.name} />
                                <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <p style={{ fontWeight: 'bold', fontSize: '1rem' }}>{partner.name}</p>
                                        {conv.roomId && (
                                            <span style={{ fontSize: '0.65rem', background: 'rgba(255,255,255,0.1)', padding: '2px 6px', borderRadius: '4px', opacity: 0.7 }}>
                                                #{conv.roomId}
                                            </span>
                                        )}
                                    </div>
                                    <p style={{ fontSize: '0.75rem', opacity: 0.6 }}>{partner.role}</p>
                                </div>

                                <div style={{ 
                                    width: '8px', 
                                    height: '8px', 
                                    borderRadius: '50%', 
                                    background: onlineUsers.has(partner.id || (conv.participants.find(p => p._id !== user.id)?._id)) ? '#34d399' : '#94a3b8', 
                                    opacity: 0.8,
                                    boxShadow: onlineUsers.has(partner.id) ? '0 0 8px #34d399' : 'none'
                                }}></div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Chat Window */}
            <div className="glass" style={{ flex: 1, display: 'flex', flexDirection: 'column', borderRadius: '16px' }}>
                {activeConv ? (
                    <>
                        <div style={{ padding: '1.2rem 2rem', borderBottom: '1px solid var(--glass-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.01)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1.2rem' }}>
                                <Avatar name={getChatPartner(activeConv).name} />
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'white' }}>
                                            {getChatPartner(activeConv).name}
                                        </h3>
                                        {activeConv.roomId && (
                                            <span style={{ fontSize: '0.7rem', background: 'var(--accent)', color: 'black', padding: '2px 8px', borderRadius: '12px', fontWeight: 'bold' }}>
                                                ID: {activeConv.roomId}
                                            </span>
                                        )}
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                        <span style={{ 
                                            width: '8px', 
                                            height: '8px', 
                                            borderRadius: '50%', 
                                            background: onlineUsers.has(activeConv.participants.find(p => p._id !== user.id)?._id) ? '#34d399' : '#94a3b8',
                                            boxShadow: onlineUsers.has(activeConv.participants.find(p => p._id !== user.id)?._id) ? '0 0 8px #34d399' : 'none'
                                        }}></span>
                                        <p style={{ fontSize: '0.8rem', color: onlineUsers.has(activeConv.participants.find(p => p._id !== user.id)?._id) ? '#34d399' : '#94a3b8', opacity: 0.9 }}>
                                            {onlineUsers.has(activeConv.participants.find(p => p._id !== user.id)?._id) ? 'Online' : 'Offline'}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div style={{ flex: 1, padding: '2rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', background: 'rgba(0,0,0,0.05)' }}>
                            {messages.map((m, i) => {
                                const senderIdString = typeof m.senderId === 'object' ? m.senderId._id : m.senderId;
                                const isMe = senderIdString.toString() === user.id.toString();
                                return (
                                    <div 
                                        key={i} 
                                        style={{ 
                                            alignSelf: isMe ? 'flex-end' : 'flex-start',
                                            maxWidth: '75%',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: isMe ? 'flex-end' : 'flex-start'
                                        }}
                                        className="animate-fade"
                                    >
                                        <div style={{ 
                                            padding: m.messageType === 'like' ? '0' : '8px 16px', 
                                            borderRadius: '22px',
                                            background: m.messageType === 'like' ? 'transparent' : (isMe ? 'linear-gradient(45deg, #00d2ff, #3a7bd5)' : 'rgba(255,255,255,0.1)'),
                                            color: 'white',
                                            fontSize: m.messageType === 'like' ? '2.5rem' : '0.95rem',
                                            lineHeight: '1.4',
                                            boxShadow: isMe && m.messageType !== 'like' ? '0 2px 8px rgba(0, 210, 255, 0.2)' : 'none',
                                            border: isMe || m.messageType === 'like' ? 'none' : '1px solid rgba(255,255,255,0.1)'
                                        }}>
                                            {m.messageType === 'text' || m.messageType === 'like' ? m.content : <ChatMedia message={m} />}
                                        </div>
                                        <span style={{ fontSize: '0.6rem', opacity: 0.3, marginTop: '4px', padding: '0 8px' }}>
                                            {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                );
                            })}
                            <div ref={chatEndRef} />
                        </div>

                        {/* Instagram-style Input Bar */}
                        <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid var(--glass-border)' }}>
                            <form onSubmit={sendMessage} style={{ 
                                display: 'flex', 
                                alignItems: 'center', 
                                gap: '12px',
                                background: 'rgba(255,255,255,0.05)',
                                borderRadius: '30px',
                                padding: '4px 8px 4px 16px',
                                border: '1px solid var(--glass-border)'
                            }}>
                                <span style={{ fontSize: '1.2rem', cursor: 'pointer', opacity: 0.6 }}>⊕</span>
                                <input 
                                    className="input-field" 
                                    value={newMessage}
                                    onChange={(e) => setNewMessage(e.target.value)}
                                    placeholder="Message..."
                                    style={{ 
                                        margin: 0, 
                                        border: 'none', 
                                        background: 'transparent',
                                        flex: 1,
                                        fontSize: '0.95rem',
                                        padding: '10px 0'
                                    }}
                                />
                                {newMessage.trim() ? (
                                    <button 
                                        type="submit"
                                        disabled={loading}
                                        style={{ 
                                            background: 'none', 
                                            border: 'none', 
                                            color: 'var(--accent)', 
                                            fontWeight: 'bold', 
                                            cursor: 'pointer',
                                            padding: '0 12px',
                                            fontSize: '0.95rem'
                                        }}
                                    >
                                        {loading ? '...' : 'Send'}
                                    </button>
                                ) : (
                                    <div style={{ display: 'flex', gap: '15px', paddingRight: '12px', opacity: 0.7, fontSize: '0.7rem', fontWeight: 'bold' }}>
                                        {isRecording ? (
                                            <span 
                                                onClick={stopRecording} 
                                                style={{ color: '#ff4444', cursor: 'pointer', animation: 'pulse 1s infinite' }}
                                            >
                                                STOP ({recordingTime}s)
                                            </span>
                                        ) : (
                                            <span onClick={startRecording} style={{ cursor: 'pointer' }} className="hover-bright">VOICE</span>
                                        )}
                                        <span onClick={() => fileInputRef.current.click()} style={{ cursor: 'pointer' }} className="hover-bright">MEDIA</span>
                                        <span onClick={sendLike} style={{ cursor: 'pointer' }} className="hover-bright">LIKE</span>
                                        <input 
                                            type="file" 
                                            ref={fileInputRef} 
                                            style={{ display: 'none' }} 
                                            onChange={handleMediaSelect}
                                            accept="image/*,application/pdf"
                                        />
                                    </div>
                                )}
                            </form>
                        </div>
                    </>
                ) : (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', opacity: 0.3 }}>
                        <div style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1rem', letterSpacing: '2px', color: 'var(--accent)' }}>SECURE</div>
                        <p style={{ fontSize: '1.1rem' }}>Select a conversation to begin encrypted transmission</p>
                    </div>
                )}
            </div>
            <style jsx>{`
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                @keyframes pulse {
                    0% { opacity: 1; transform: scale(1); }
                    50% { opacity: 0.6; transform: scale(1.05); }
                    100% { opacity: 1; transform: scale(1); }
                }
                .conv-item:hover {
                    background: rgba(255,255,255,0.03) !important;
                }
            `}</style>
        </div>
    );
}

const ChatMedia = ({ message }) => {
    const [url, setUrl] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchMedia = async () => {
            if (!message.mediaUrl) return;
            setLoading(true);
            try {
                const token = localStorage.getItem('token');
                const res = await fetch(`http://localhost:5000${message.mediaUrl}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (!res.ok) throw new Error("Failed to load media");
                const blob = await res.blob();
                setUrl(URL.createObjectURL(blob));
            } catch (err) {
                console.error("Media fetch error:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchMedia();
    }, [message.mediaUrl]);

    if (loading) return <div style={{ fontSize: '0.8rem', opacity: 0.5 }}>Loading media...</div>;
    if (!url) return <div style={{ fontSize: '0.8rem', color: '#ff4444' }}>[Media Unavailable]</div>;

    if (message.messageType === 'image') {
        return <img src={url} style={{ maxWidth: '100%', borderRadius: '12px', marginTop: '10px' }} alt="Sent media" />;
    }

    if (message.messageType === 'audio') {
        return <audio controls src={url} style={{ marginTop: '10px', width: '220px' }} />;
    }

    return (
        <a href={url} download={message.fileName || "attachment"} style={{ color: 'var(--accent)', fontSize: '0.8rem', textDecoration: 'underline' }}>
            Download Attachment
        </a>
    );
};
