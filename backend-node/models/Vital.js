const mongoose = require('mongoose');

const vitalSchema = new mongoose.Schema({
    patientId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    heartRate: {
        type: Number,
        required: true
    },
    systolic: {
        type: Number,
        required: true
    },
    diastolic: {
        type: Number,
        required: true
    },
    sugar: {
        type: Number,
        required: true
    },
    loggedAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Vital', vitalSchema);
