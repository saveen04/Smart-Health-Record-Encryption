const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
    roomId: { type: String, unique: true, sparse: true },
    roomName: { type: String, default: 'Direct Chat' },
    roomType: { type: String, enum: ['direct', 'group'], default: 'direct' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Conversation', conversationSchema);
