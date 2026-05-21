'use client';
import { useRouter } from 'next/navigation';
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import Link from 'next/link';

export default function ChatPage() {
    const { user } = useAuth();
    const socket = useSocket();
    const [conversations, setConversations] = useState([]);
    const [selectedConversation, setSelectedConversation] = useState(null);
    const [messages, setMessages] = useState([]);
    const [messageInput, setMessageInput] = useState('');
    const [showCreateRoom, setShowCreateRoom] = useState(false);
    const [newRoomName, setNewRoomName] = useState('');
    const [availableUsers, setAvailableUsers] = useState([]);
    const [selectedParticipants, setSelectedParticipants] = useState([]);
    const [showAddParticipant, setShowAddParticipant] = useState(false);
    const messagesEndRef = useRef(null);

    const API_URL = 'http://localhost:5000';
    const router = useRouter();

    useEffect(() => {
        router.push('/dashboard/chat');
    }, [router]);

    useEffect(() => {
        // fetchConversations();
        // fetchUsers();
    }, []);

    useEffect(() => {
        if (socket) {
            socket.on('receive_message', (message) => {
                if (selectedConversation && message.conversationId === selectedConversation._id) {
                    setMessages(prev => [...prev, message]);
                }
            });

            return () => {
                socket.off('receive_message');
            };
        }
    }, [socket, selectedConversation]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const fetchConversations = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_URL}/api/chat`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const text = await res.text();
            try {
                const data = JSON.parse(text);
                if (res.ok) setConversations(data);
                else console.error('fetchConversations error:', data.message || text);
            } catch (err) {
                console.error('fetchConversations received invalid JSON (HTML):', text);
            }
        } catch (err) {
            console.error('Failed to fetch conversations:', err);
        }
    };

    const fetchUsers = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_URL}/api/auth/users`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            console.log('Fetched users:', data);
            const filteredUsers = data.filter(u => u._id !== user?.id);
            console.log('Filtered users:', filteredUsers);
            setAvailableUsers(filteredUsers);
        } catch (err) {
            console.error('Failed to fetch users:', err);
        }
    };

    const fetchMessages = async (conversationId) => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_URL}/api/chat/${conversationId}/messages`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const text = await res.text();
            try {
                const data = JSON.parse(text);
                if (res.ok) setMessages(data);
                else console.error('fetchMessages error:', data.message || text);
            } catch (err) {
                console.error('fetchMessages received invalid JSON (HTML):', text);
            }
        } catch (err) {
            console.error('Failed to fetch messages:', err);
        }
    };

    const selectConversation = (conversation) => {
        setSelectedConversation(conversation);
        
        // Leave previous room and join new room
        if (socket) {
            socket.emit('leave_room', selectedConversation?._id);
            socket.emit('join_room', { userId: user.id, conversationId: conversation._id });
        }
        
        fetchMessages(conversation._id);
    };

    const createRoom = async () => {
        console.log('Creating room with name:', newRoomName, 'and participants:', selectedParticipants);
        
        if (!newRoomName.trim()) {
            alert('Please enter a room name');
            return;
        }
        
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_URL}/api/chat/room`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    roomName: newRoomName,
                    participantIds: selectedParticipants
                })
            });
            
            const text = await res.text();
            try {
                const data = JSON.parse(text);
                console.log('Create room response:', data);
                
                if (res.ok) {
                    setShowCreateRoom(false);
                    setNewRoomName('');
                    setSelectedParticipants([]);
                    fetchConversations();
                    alert(`Room created successfully! Room Number: ${data.roomId}`);
                } else {
                    alert('Failed to create room: ' + (data.message || 'Unknown error'));
                }
            } catch (jsonErr) {
                console.error('Failed to parse createRoom response as JSON:', text);
                alert('Server returned HTML instead of JSON. The endpoint might be down or incorrect.');
            }
        } catch (err) {
            console.error('Failed to create room:', err);
            alert('Error creating room: ' + err.message);
        }
    };

    const startDirectChat = async (otherUserId) => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_URL}/api/chat/start`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ participantId: otherUserId })
            });
            
            if (res.ok) {
                const conversation = await res.json();
                fetchConversations();
                selectConversation(conversation);
            }
        } catch (err) {
            console.error('Failed to start chat:', err);
        }
    };

    const addParticipant = async (participantId) => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_URL}/api/chat/${selectedConversation._id}/participants`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ participantId })
            });
            
            if (res.ok) {
                const updated = await res.json();
                setSelectedConversation(updated);
                fetchConversations();
                setShowAddParticipant(false);
            }
        } catch (err) {
            console.error('Failed to add participant:', err);
        }
    };

    const sendMessage = async () => {
        if (!messageInput.trim() || !selectedConversation) return;

        try {
            // For demo, send plain text (in production, encrypt first)
            const contentEncrypted = messageInput;
            const encryptedAesKey = 'dummy_key';
            const nonce = 'dummy_nonce';

            socket.emit('send_message', {
                conversationId: selectedConversation._id,
                senderId: user.id,
                contentEncrypted,
                encryptedAesKey,
                nonce
            });

            setMessageInput('');
        } catch (err) {
            console.error('Failed to send message:', err);
        }
    };

    const toggleParticipant = (userId) => {
        setSelectedParticipants(prev =>
            prev.includes(userId)
                ? prev.filter(id => id !== userId)
                : [...prev, userId]
        );
    };

    return (
        <div style={{ display: 'flex', height: 'calc(100vh - 100px)', gap: '1rem' }}>
            {/* Conversations Sidebar */}
            <div className="glass card" style={{ width: '350px', display: 'flex', flexDirection: 'column', padding: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <h2 style={{ fontSize: '1.5rem', margin: 0 }}>Messages</h2>
                    <button
                        onClick={() => {
                            console.log('New Room button clicked');
                            setShowCreateRoom(true);
                        }}
                        style={{ background: 'var(--accent)', color: 'white', padding: '8px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer' }}
                    >
                        + New Room
                    </button>
                </div>

                <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {conversations.map(conv => (
                        <div
                            key={conv._id}
                            onClick={() => selectConversation(conv)}
                            style={{
                                padding: '1rem',
                                borderRadius: '8px',
                                background: selectedConversation?._id === conv._id ? 'rgba(52, 211, 153, 0.2)' : 'rgba(255,255,255,0.05)',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                            }}
                        >
                            <div style={{ fontWeight: 'bold', marginBottom: '0.25rem' }}>{conv.roomName}</div>
                            <div style={{ fontSize: '0.8rem', opacity: 0.6 }}>
                                {conv.roomType === 'group' ? `👥 ${conv.participants.length} members` : '💬 Direct chat'}
                            </div>
                        </div>
                    ))}
                </div>

                <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                    <h3 style={{ fontSize: '0.9rem', marginBottom: '0.75rem', opacity: 0.6 }}>Available Users</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '200px', overflowY: 'auto' }}>
                        {availableUsers.map(u => (
                            <div
                                key={u._id}
                                onClick={() => startDirectChat(u._id)}
                                style={{
                                    padding: '0.75rem',
                                    borderRadius: '6px',
                                    background: 'rgba(255,255,255,0.05)',
                                    cursor: 'pointer',
                                    fontSize: '0.9rem',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.5rem'
                                }}
                            >
                                <span style={{ fontSize: '1.2rem' }}>{u.role === 'Doctor' ? '👨‍⚕️' : '👤'}</span>
                                <div>
                                    <div>{u.name}</div>
                                    <div style={{ fontSize: '0.75rem', opacity: 0.5 }}>{u.role}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Chat Area */}
            <div className="glass card" style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '1.5rem' }}>
                {selectedConversation ? (
                    <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                            <div>
                                <h2 style={{ fontSize: '1.5rem', margin: 0 }}>{selectedConversation.roomName}</h2>
                                <div style={{ fontSize: '0.9rem', opacity: 0.6 }}>
                                    {selectedConversation.participants.map(p => p.name).join(', ')}
                                </div>
                            </div>
                            {selectedConversation.roomType === 'group' && (
                                <button
                                    onClick={() => setShowAddParticipant(true)}
                                    style={{ background: 'rgba(255,255,255,0.1)', color: 'white', padding: '8px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer' }}
                                >
                                    + Add Participant
                                </button>
                            )}
                        </div>

                        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1rem', padding: '1rem', background: 'rgba(0,0,0,0.2)', borderRadius: '8px' }}>
                            {messages.length === 0 ? (
                                <div style={{ textAlign: 'center', opacity: 0.5, marginTop: '2rem' }}>
                                    No messages yet. Start the conversation!
                                </div>
                            ) : (
                                messages.map(msg => (
                                    <div
                                        key={msg._id}
                                        style={{
                                            alignSelf: msg.senderId._id === user.id ? 'flex-end' : 'flex-start',
                                            maxWidth: '70%',
                                            padding: '0.75rem 1rem',
                                            borderRadius: '12px',
                                            background: msg.senderId._id === user.id ? 'var(--accent)' : 'rgba(255,255,255,0.1)',
                                            color: 'white'
                                        }}
                                    >
                                        <div style={{ fontSize: '0.75rem', opacity: 0.7, marginBottom: '0.25rem' }}>
                                            {msg.senderId.name}
                                        </div>
                                        <div>{msg.contentEncrypted}</div>
                                        <div style={{ fontSize: '0.7rem', opacity: 0.5, marginTop: '0.25rem' }}>
                                            {new Date(msg.createdAt).toLocaleTimeString()}
                                        </div>
                                    </div>
                                ))
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <input
                                type="text"
                                value={messageInput}
                                onChange={(e) => setMessageInput(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                                placeholder="Type a message..."
                                style={{
                                    flex: 1,
                                    padding: '1rem',
                                    borderRadius: '8px',
                                    border: '1px solid rgba(255,255,255,0.2)',
                                    background: 'rgba(255,255,255,0.05)',
                                    color: 'white',
                                    fontSize: '1rem'
                                }}
                            />
                            <button
                                onClick={sendMessage}
                                style={{ background: 'var(--accent)', color: 'white', padding: '0 2rem', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}
                            >
                                Send
                            </button>
                        </div>
                    </>
                ) : (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', opacity: 0.5 }}>
                        Select a conversation to start chatting
                    </div>
                )}
            </div>

            {/* Create Room Modal */}
            {showCreateRoom && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                    {console.log('Modal should be visible, showCreateRoom:', showCreateRoom)}
                    <div className="glass card" style={{ padding: '2rem', width: '500px', maxWidth: '90%' }}>
                        <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>Create New Room</h2>
                        <input
                            type="text"
                            value={newRoomName}
                            onChange={(e) => setNewRoomName(e.target.value)}
                            placeholder="Room name"
                            style={{
                                width: '100%',
                                padding: '0.75rem',
                                borderRadius: '8px',
                                border: '1px solid rgba(255,255,255,0.2)',
                                background: 'rgba(255,255,255,0.05)',
                                color: 'white',
                                marginBottom: '1rem'
                            }}
                        />
                        <div style={{ marginBottom: '1rem' }}>
                            <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Select Participants</h3>
                            <div style={{ maxHeight: '200px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                {availableUsers.map(u => (
                                    <div
                                        key={u._id}
                                        onClick={() => toggleParticipant(u._id)}
                                        style={{
                                            padding: '0.75rem',
                                            borderRadius: '6px',
                                            background: selectedParticipants.includes(u._id) ? 'rgba(52, 211, 153, 0.3)' : 'rgba(255,255,255,0.05)',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.5rem'
                                        }}
                                    >
                                        <span style={{ fontSize: '1.2rem' }}>{u.role === 'Doctor' ? '👨‍⚕️' : '👤'}</span>
                                        <div>
                                            <div>{u.name}</div>
                                            <div style={{ fontSize: '0.75rem', opacity: 0.5 }}>{u.role}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                            <button
                                onClick={() => setShowCreateRoom(false)}
                                style={{ background: 'rgba(255,255,255,0.1)', color: 'white', padding: '0.75rem 1.5rem', borderRadius: '8px', border: 'none', cursor: 'pointer' }}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={createRoom}
                                style={{ background: 'var(--accent)', color: 'white', padding: '0.75rem 1.5rem', borderRadius: '8px', border: 'none', cursor: 'pointer' }}
                            >
                                Create Room
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add Participant Modal */}
            {showAddParticipant && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                    <div className="glass card" style={{ padding: '2rem', width: '400px', maxWidth: '90%' }}>
                        <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>Add Participant</h2>
                        <div style={{ maxHeight: '300px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            {availableUsers
                                .filter(u => !selectedConversation.participants.some(p => p._id === u._id))
                                .map(u => (
                                    <div
                                        key={u._id}
                                        onClick={() => addParticipant(u._id)}
                                        style={{
                                            padding: '0.75rem',
                                            borderRadius: '6px',
                                            background: 'rgba(255,255,255,0.05)',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.5rem'
                                        }}
                                    >
                                        <span style={{ fontSize: '1.2rem' }}>{u.role === 'Doctor' ? '👨‍⚕️' : '👤'}</span>
                                        <div>
                                            <div>{u.name}</div>
                                            <div style={{ fontSize: '0.75rem', opacity: 0.5 }}>{u.role}</div>
                                        </div>
                                    </div>
                                ))}
                        </div>
                        <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
                            <button
                                onClick={() => setShowAddParticipant(false)}
                                style={{ background: 'rgba(255,255,255,0.1)', color: 'white', padding: '0.75rem 1.5rem', borderRadius: '8px', border: 'none', cursor: 'pointer' }}
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
