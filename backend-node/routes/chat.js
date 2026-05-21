const express = require('express');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');
const router = express.Router();

// Get all conversations for current user
router.get('/', authMiddleware, async (req, res) => {
    try {
        const conversations = await Conversation.find({
            participants: req.user.id
        }).populate('participants', 'name email role publicKey');
        res.json(conversations);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Create/Get conversation between two users
router.post('/', authMiddleware, async (req, res) => {
    try {
        const targetId = req.body.receiverId || req.body.participantId;
        
        // Check if conversation already exists
        let conversation = await Conversation.findOne({
            participants: { $all: [req.user.id, targetId] },
            roomType: 'direct'
        });

        if (!conversation) {
            conversation = new Conversation({
                participants: [req.user.id, targetId],
                roomType: 'direct',
                roomName: 'Direct Chat'
            });
            await conversation.save();
        }
        res.json(conversation);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Alias for frontend compatibility
router.post('/start', authMiddleware, async (req, res) => {
    try {
        const targetId = req.body.receiverId || req.body.participantId;
        let conversation = await Conversation.findOne({
            participants: { $all: [req.user.id, targetId] },
            roomType: 'direct'
        });
        if (!conversation) {
            conversation = new Conversation({
                participants: [req.user.id, targetId],
                roomType: 'direct',
                roomName: 'Direct Chat'
            });
            await conversation.save();
        }
        res.json(conversation);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Create a Room (Group Chat)
router.post('/room', authMiddleware, async (req, res) => {
    try {
        const { roomName, participantIds } = req.body;
        const participants = participantIds || [];
        if (!participants.includes(req.user.id)) {
            participants.push(req.user.id);
        }

        const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
        const conversation = new Conversation({
            roomId,
            roomName: roomName || `Session-${roomId}`,
            roomType: participants.length > 2 ? 'group' : 'direct',
            createdBy: req.user.id,
            participants: participants
        });
        await conversation.save();
        res.json(conversation);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Create a Room via ID (Alias for dashboard)
router.post('/room/create', authMiddleware, async (req, res) => {
    try {
        const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
        const conversation = new Conversation({
            roomId,
            roomName: `Session-${roomId}`,
            roomType: 'group',
            createdBy: req.user.id,
            participants: [req.user.id]
        });
        await conversation.save();
        res.json(conversation);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Join a Room via ID
router.post('/room/join', authMiddleware, async (req, res) => {
    try {
        const { roomId } = req.body;
        if (!roomId) return res.status(400).json({ message: "Room ID is required" });

        const conversation = await Conversation.findOne({ roomId: roomId.toUpperCase() });
        if (!conversation) return res.status(404).json({ message: "Room not found" });

        if (!conversation.participants.includes(req.user.id)) {
            conversation.participants.push(req.user.id);
            await conversation.save();
        }

        // return the populated conversation so UI updates nicely
        await conversation.populate('participants', 'name email role publicKey');
        res.json(conversation);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get messages for a conversation
router.get('/:conversationId', authMiddleware, async (req, res) => {
    try {
        const messages = await Message.find({
            conversationId: req.params.conversationId
        }).sort({ createdAt: 1 });
        res.json(messages);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Alias for getting messages
router.get('/:conversationId/messages', authMiddleware, async (req, res) => {
    try {
        const messages = await Message.find({
            conversationId: req.params.conversationId
        }).sort({ createdAt: 1 });
        res.json(messages);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Add participant to conversation
router.post('/:conversationId/participants', authMiddleware, async (req, res) => {
    try {
        const { participantId } = req.body;
        const conversation = await Conversation.findById(req.params.conversationId);
        
        if (!conversation) return res.status(404).json({ message: "Conversation not found" });

        if (!conversation.participants.includes(participantId)) {
            conversation.participants.push(participantId);
            await conversation.save();
        }

        await conversation.populate('participants', 'name email role publicKey');
        res.json(conversation);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
