const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const recordRoutes = require('./routes/records');
const chatRoutes = require('./routes/chat');
const mediaRoutes = require('./routes/media');
const consentRoutes = require('./routes/consent');
const vitalRoutes = require('./routes/vitals');
const authMiddleware = require('./middleware/auth');
const Message = require('./models/Message');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Security Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Real-time Event Handling
const onlineUsers = new Map(); // userId -> socketId

io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('join_room', (data) => {
        const { userId, conversationId } = data;
        if (conversationId) {
            socket.join(conversationId);
            console.log(`User ${userId} joined room ${conversationId}`);
        }
        
        if (userId) {
            socket.userId = userId;
            onlineUsers.set(userId, socket.id);
            // Broadcast that user is online
            io.emit('user_status', { userId, status: 'online' });
            // Send current online users to the new connection
            socket.emit('online_list', Array.from(onlineUsers.keys()));
        }
    });

    socket.on('leave_room', (conversationId) => {
        if (conversationId) {
            socket.leave(conversationId);
            console.log(`User ${socket.userId} left room ${conversationId}`);
        }
    });

    socket.on('send_message', async (data) => {
        const { 
            conversationId, senderId, contentEncrypted, encryptedAesKey, nonce, 
            senderContentEncrypted, senderEncryptedAesKey, senderNonce,
            messageType, mediaUrl 
        } = data;
        
        // Save to DB
        const newMessage = new Message({
            conversationId,
            senderId,
            contentEncrypted,
            encryptedAesKey,
            nonce,
            senderContentEncrypted,
            senderEncryptedAesKey,
            senderNonce,
            messageType: messageType || 'text',
            mediaUrl: mediaUrl || null
        });
        await newMessage.save();

        // Emit to all participants in the conversation room
        io.to(conversationId).emit('receive_message', newMessage);
    });

    // Health Simulation
    let simulationInterval;
    socket.on('start_monitoring', (patientId) => {
        console.log(`Starting monitoring for ${patientId}`);
        simulationInterval = setInterval(() => {
            const healthData = {
                heartRate: 60 + Math.floor(Math.random() * 40),
                systolic: 110 + Math.floor(Math.random() * 30),
                diastolic: 70 + Math.floor(Math.random() * 20),
                sugar: 70 + Math.floor(Math.random() * 80),
                timestamp: new Date()
            };
            socket.emit('health_update', healthData);
        }, 3000);
    });

    socket.on('stop_monitoring', () => {
        clearInterval(simulationInterval);
    });

    // Emergency Alert
    socket.on('emergency_alert', (data) => {
        const { patientId, patientName, doctorId } = data;
        console.log(`🚨 EMERGENCY ALERT from ${patientName} (${patientId})`);
        
        // Notify the specific doctor or all doctors
        if (doctorId) {
            io.to(doctorId).emit('emergency_notification', {
                patientId,
                patientName,
                message: "CRITICAL: Patient has triggered an emergency alert!",
                timestamp: new Date()
            });
        }
    });

    socket.on('disconnect', () => {
        clearInterval(simulationInterval);
        if (socket.userId) {
            onlineUsers.delete(socket.userId);
            io.emit('user_status', { userId: socket.userId, status: 'offline' });
        }
        console.log('User disconnected');
    });
});

// Store io in app for use in routes
app.set('io', io);

// Rate Limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100
});
app.use(limiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/records', authMiddleware, recordRoutes);
app.use('/api/chat', authMiddleware, chatRoutes);
app.use('/api/chat/media', authMiddleware, mediaRoutes);
app.use('/api/consent', authMiddleware, consentRoutes);
app.use('/api/vitals', authMiddleware, vitalRoutes);

// DB Connection
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/health_crypto_db')
    .then(() => console.log('MongoDB Connected'))
    .catch(err => console.log(err));

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));