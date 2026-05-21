const mongoose = require('mongoose');

const recordSchema = new mongoose.Schema({
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    fileName: { type: String, required: true },
    filePath: { type: String, required: true }, // Encrypted file location
    encryptedAesKey: { type: String, required: true }, // AES key encrypted with patient's RSA public key
    nonce: { type: String, required: true },
    hash: { type: String, required: true }, // SHA-256 for integrity
    accessLogs: [{
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        action: String,
        timestamp: { type: Date, default: Date.now }
    }],
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Record', recordSchema);
