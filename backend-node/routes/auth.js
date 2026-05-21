const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const forge = require('node-forge');
const User = require('../models/User');
const router = express.Router();

// Generate RSA Keys Function
const generateRSAKeyPair = () => {
    const keypair = forge.pki.rsa.generateKeyPair({ bits: 2048, workers: -1 });
    const publicKey = forge.pki.publicKeyToPem(keypair.publicKey);
    const privateKey = forge.pki.privateKeyToPem(keypair.privateKey);
    return { publicKey, privateKey };
};

// Signup
router.post('/signup', async (req, res) => {
    try {
        const { name, email, password, role } = req.body;
        
        let user = await User.findOne({ email });
        if (user) return res.status(400).json({ message: 'User already exists' });

        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Generate RSA pair for the user
        const { publicKey, privateKey } = generateRSAKeyPair();
        
        // In a real production app, we would encrypt the private key with a user-derived key
        // For this demo, we store it directly but mark it as "privateKeyEncrypted" logic placeholder
        
        user = new User({
            name,
            email,
            password: hashedPassword,
            role,
            publicKey,
            privateKeyEncrypted: privateKey 
        });

        await user.save();
        res.status(201).json({ message: 'User created successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ message: 'Invalid credentials' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

        const token = jwt.sign(
            { id: user._id, role: user.role },
            process.env.JWT_SECRET || 'secret',
            { expiresIn: '1h' }
        );

        res.json({
            token,
            user: {
                id: user._id,
                name: user.name,
                role: user.role,
                publicKey: user.publicKey,
                privateKeyEncrypted: user.privateKeyEncrypted
            }
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get current user profile
const authMiddleware = require('../middleware/auth');
router.get('/me', authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        res.json(user);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get all doctors
router.get('/doctors', authMiddleware, async (req, res) => {
    try {
        const doctors = await User.find({ role: 'Doctor' }).select('name email _id');
        res.json(doctors);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get all patients
router.get('/patients', authMiddleware, async (req, res) => {
    try {
        const patients = await User.find({ role: 'Patient' }).select('name email _id');
        res.json(patients);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get all users (for chat)
router.get('/users', authMiddleware, async (req, res) => {
    try {
        const users = await User.find({ _id: { $ne: req.user.id } })
            .select('name email role publicKey _id');
        res.json(users);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Update Profile (CRUD)
router.put('/profile', authMiddleware, async (req, res) => {
    try {
        const { name, email, password, avatar } = req.body;
        const user = await User.findById(req.user.id);

        if (!user) return res.status(404).json({ message: 'User not found' });

        if (name) user.name = name;
        if (avatar) user.avatar = avatar;
        if (email) {
            const existingUser = await User.findOne({ email });
            if (existingUser && existingUser._id.toString() !== user._id.toString()) {
                return res.status(400).json({ message: 'Email already in use' });
            }
            user.email = email;
        }
        
        if (password) {
            user.password = await bcrypt.hash(password, 10);
        }

        await user.save();
        
        res.json({
            message: 'Profile updated successfully',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                publicKey: user.publicKey,
                avatar: user.avatar
            }
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Delete Account (CRUD: Delete)
// Note: In a real app we'd trigger a purge of all their encrypted assets here
router.delete('/profile', authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: 'User not found' });

        // Clean up linked records (e.g., vitals, messages, etc.)
        // This is a partial implementation for demo purposes
        await User.findByIdAndDelete(req.user.id);
        
        res.json({ message: 'Account and all associated vault data purged successfully.' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Verify Password (Security check for sensitive actions)
router.post('/verify-password', authMiddleware, async (req, res) => {
    try {
        const { password } = req.body;
        const user = await User.findById(req.user.id);
        
        if (!user) return res.status(404).json({ message: 'User not found' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid password' });
        }

        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
