const express = require('express');
const multer = require('multer');
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const Record = require('../models/Record');
const User = require('../models/User');
const Consent = require('../models/Consent');
const router = express.Router();

const upload = multer({ dest: 'uploads/' });

const FAST_API_URL = process.env.FAST_API_URL || 'http://localhost:8000';

// Middleware to check if user is Patient (for upload)
const isPatient = (req, res, next) => {
    if (req.user.role !== 'Patient') return res.status(403).json({ message: 'Only patients can upload' });
    next();
};

// Upload Record
router.post('/upload', upload.single('file'), async (req, res) => {
    try {
        const { doctorId } = req.body;
        const patient = await User.findById(req.user.id);
        
        // Prepare data for FastAPI
        const formData = new FormData();
        formData.append('file', fs.createReadStream(req.file.path));
        formData.append('public_key', patient.publicKey);

        // Send to FastAPI for encryption
        const response = await axios.post(`${FAST_API_URL}/encrypt`, formData, {
            headers: formData.getHeaders()
        });

        const { encrypted_data_b64, encrypted_aes_key_b64, nonce_b64, hash } = response.data;

        // Save encrypted file to disk
        const encryptedFileName = `enc_${Date.now()}_${req.file.originalname}`;
        const encryptedPath = path.join(__dirname, '../encrypted_vault', encryptedFileName);
        
        if (!fs.existsSync(path.join(__dirname, '../encrypted_vault'))) {
            fs.mkdirSync(path.join(__dirname, '../encrypted_vault'));
        }

        fs.writeFileSync(encryptedPath, Buffer.from(encrypted_data_b64, 'base64'));

        // Save metadata to MongoDB
        const newRecord = new Record({
            patientId: req.user.id,
            doctorId: doctorId || null,
            fileName: req.file.originalname,
            filePath: encryptedPath,
            encryptedAesKey: encrypted_aes_key_b64,
            nonce: nonce_b64,
            hash
        });

        await newRecord.save();
        
        // Cleanup temp file
        fs.unlinkSync(req.file.path);

        res.status(201).json({ message: 'Record encrypted and saved successfully', recordId: newRecord._id });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Encryption service error' });
    }
});

// Get Records (Filtered by role)
router.get('/', async (req, res) => {
    try {
        let records = [];
        const role = req.user?.role;
        const userId = req.user?.id;

        if (!role || !userId) {
            return res.status(401).json({ message: 'User identification failed' });
        }

        if (role === 'Patient') {
            records = await Record.find({ patientId: userId }).populate('doctorId', 'name email');
        } else if (role === 'Doctor') {
            // Find records assigned directly or via patient consent
            const activeConsents = await Consent.find({
                doctorId: userId,
                status: 'ACTIVE',
                $or: [{ expiryDate: { $gt: new Date() } }, { expiryDate: null }]
            });
            const consentedPatientIds = activeConsents.map(c => c.patientId);

            records = await Record.find({
                $or: [
                    { doctorId: userId },
                    { patientId: { $in: consentedPatientIds } }
                ]
            }).populate('patientId', 'name email').populate('doctorId', 'name email');
        } else if (role === 'Admin') {
            records = await Record.find().populate('patientId doctorId', 'name email');
        } else {
            // Default to empty for unknown roles
            records = [];
        }

        res.json(records);
    } catch (err) {
        console.error('Records Fetch Error:', err);
        res.status(500).json({ message: 'Database query failed', error: err.message });
    }
});

// Decrypt and Download Record
router.get('/download/:id', async (req, res) => {
    try {
        const record = await Record.findById(req.params.id);
        if (!record) return res.status(404).json({ message: 'Record not found' });

        // Authorization Check
        if (req.user.role === 'Patient') {
            if (record.patientId.toString() !== req.user.id) {
                return res.status(403).json({ message: 'Unauthorized' });
            }
        } else if (req.user.role === 'Doctor') {
            // Check direct assignment
            const isAssigned = record.doctorId && record.doctorId.toString() === req.user.id;
            
            // Check active consent
            const activeConsent = await Consent.findOne({
                patientId: record.patientId,
                doctorId: req.user.id,
                status: 'ACTIVE',
                $or: [{ expiryDate: { $gt: new Date() } }, { expiryDate: null }]
            });

            if (!isAssigned && !activeConsent) {
                return res.status(403).json({ message: 'Unauthorized access: No active consent from patient.' });
            }
        }

        const patient = await User.findById(record.patientId);
        const encryptedContent = fs.readFileSync(record.filePath);

        // Prepare data for FastAPI
        const formData = new FormData();
        formData.append('encrypted_data_b64', encryptedContent.toString('base64'));
        formData.append('encrypted_aes_key_b64', record.encryptedAesKey);
        formData.append('nonce_b64', record.nonce);
        formData.append('private_key', patient.privateKeyEncrypted);

        // Send to FastAPI for decryption
        const response = await axios.post(`${FAST_API_URL}/decrypt`, formData, {
            headers: formData.getHeaders(),
            responseType: 'arraybuffer'
        });

        // Log access
        record.accessLogs.push({ userId: req.user.id, action: 'Decrypted & Downloaded' });
        await record.save();

        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Content-Disposition', `attachment; filename=${record.fileName}`);
        res.send(Buffer.from(response.data));
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Decryption service error' });
    }
});

module.exports = router;
