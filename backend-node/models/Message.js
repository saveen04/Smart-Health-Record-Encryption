const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
    conversationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    contentEncrypted: { type: String }, // Now optional for media/audio
    senderContentEncrypted: { type: String },
    encryptedAesKey: { type: String },
    senderEncryptedAesKey: { type: String },
    nonce: { type: String },
    senderNonce: { type: String },
    messageType: { type: String, enum: ['text', 'image', 'audio', 'file', 'like'], default: 'text' },
    mediaUrl: { type: String },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Message', messageSchema);
