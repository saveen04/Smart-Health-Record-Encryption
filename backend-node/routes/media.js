const express = require('express');
const multer = require('multer');
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const router = express.Router();

const upload = multer({ dest: 'uploads/chat_temp/' });

const FAST_API_URL = process.env.FAST_API_URL || 'http://localhost:8000';

// Ensure directories exist
const CHAT_VAULT = path.join(__dirname, '../encrypted_chat_assets');
if (!fs.existsSync(CHAT_VAULT)) {
    fs.mkdirSync(CHAT_VAULT, { recursive: true });
}
if (!fs.existsSync(path.join(__dirname, '../uploads/chat_temp'))) {
    fs.mkdirSync(path.join(__dirname, '../uploads/chat_temp'), { recursive: true });
}

router.post('/upload', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'File is required' });
        }

        // Save file directly to chat vault without encryption
        const ext = path.extname(req.file.originalname);
        const fileName = `chat_${Date.now()}${ext}`;
        const finalPath = path.join(CHAT_VAULT, fileName);
        
        fs.renameSync(req.file.path, finalPath);

        res.json({
            mediaUrl: `/api/chat/media/download/${fileName}`,
            fileName: req.file.originalname,
            fileType: req.file.mimetype
        });
    } catch (err) {
        console.error('Chat Media Upload Error:', err);
        res.status(500).json({ message: 'Media upload failed' });
    }
});

// Download/Decrypt Chat Media
router.get('/download/:filename', async (req, res) => {
    try {
        const { filename } = req.params;
        const filePath = path.join(CHAT_VAULT, filename);

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ message: 'Media not found' });
        }

        // Note: Decryption is handled by the frontend for messages, 
        // but for files, we might want a similar route as records/download.
        // However, chat messages ALREADY have the keys in the socket payload.
        // So the frontend will fetch this raw encrypted file and then call FastAPI to decrypt it.
        // To facilitate this, we'll just serve the raw encrypted data.
        
        res.sendFile(filePath);
    } catch (err) {
        res.status(500).json({ message: 'Download failed' });
    }
});

module.exports = router;
