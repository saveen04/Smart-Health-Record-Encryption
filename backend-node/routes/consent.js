const express = require('express');
const Consent = require('../models/Consent');
const authMiddleware = require('../middleware/auth');
const router = express.Router();

// Get all consents for current patient
router.get('/my-consents', authMiddleware, async (req, res) => {
    try {
        const consents = await Consent.find({ patientId: req.user.id }).populate('doctorId', 'name email');
        res.json(consents);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Grant Consent
router.post('/grant', authMiddleware, async (req, res) => {
    try {
        const { doctorId, expiryDate, accessLevel } = req.body;
        
        let consent = await Consent.findOne({ patientId: req.user.id, doctorId });
        
        if (consent) {
            consent.status = 'ACTIVE';
            consent.expiryDate = expiryDate;
            consent.accessLevel = accessLevel;
        } else {
            consent = new Consent({
                patientId: req.user.id,
                doctorId,
                expiryDate,
                accessLevel
            });
        }

        await consent.save();
        res.json({ message: 'Consent granted successfully', consent });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Revoke Consent
router.post('/revoke/:consentId', authMiddleware, async (req, res) => {
    try {
        const consent = await Consent.findOne({ _id: req.params.consentId, patientId: req.user.id });
        if (!consent) return res.status(404).json({ message: 'Consent not found' });

        consent.status = 'REVOKED';
        await consent.save();
        res.json({ message: 'Consent revoked' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
