const express = require('express');
const router = express.Router();
const Vital = require('../models/Vital');
const authMiddleware = require('../middleware/auth');

// @route   POST /api/vitals
// @desc    Log a new vital reading
router.post('/', async (req, res) => {
    try {
        const { heartRate, systolic, diastolic, sugar } = req.body;
        
        const newVital = new Vital({
            patientId: req.user.id,
            heartRate,
            systolic,
            diastolic,
            sugar
        });

        const vital = await newVital.save();
        res.json(vital);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET /api/vitals
// @desc    Get all vital readings for current user
router.get('/', async (req, res) => {
    try {
        const vitals = await Vital.find({ patientId: req.user.id }).sort({ loggedAt: 1 });
        res.json(vitals);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET /api/vitals/latest
// @desc    Get most recent vital reading
router.get('/latest', authMiddleware, async (req, res) => {
    try {
        const vital = await Vital.findOne({ patientId: req.user.id }).sort({ loggedAt: -1 });
        res.json(vital || {});
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   GET /api/vitals/patient/:patientId
// @desc    Allow doctors to view patient vitals
router.get('/patient/:patientId', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'Doctor') {
            return res.status(403).json({ message: 'Access denied: Only clinical staff can track patient telemetry.' });
        }
        
        // In a full implementation, we would check the Consent/Record assignment here.
        // For this demo, we allow Doctors to view specific patient vitals if they have the ID.
        const vitals = await Vital.find({ patientId: req.params.patientId }).sort({ loggedAt: 1 });
        res.json(vitals);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
