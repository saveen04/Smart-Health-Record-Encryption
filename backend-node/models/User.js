const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['Patient', 'Doctor', 'Admin'], default: 'Patient' },
    publicKey: { type: String }, // RSA Public Key
    privateKeyEncrypted: { type: String }, // RSA Private Key (Encrypted with password hash or separate secret)
    avatar: { type: String }, // Base64 profile picture
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);
