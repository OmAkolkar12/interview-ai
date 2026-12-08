const user = require('../models/user.model');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const tokenBlacklist = require('../models/blacklist.model');

/**
 * @name registerUser
 * @description Register a new user
 * @access Public
 */
async function registerUser(req, res) {
    const { username, email, password } = req.body
    if (!username || !email || !password) {
        return res.status(400).json({ message: 'All fields are required' });
    }
    const isUserExists = await user.findOne({
        $or: [{ username }, { email }]
    });
    if (isUserExists) {
        return res.status(400).json({ message: 'User already exists' });
    }
    const hash = await bcrypt.hash(password, 10);
    const newUser = new user({
        username,
        email,
        password: hash
    });
    await newUser.save();
    const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET, { expiresIn: '1d' });
    res.cookie("token", token)

    res.status(201).json({ message: 'User registered successfully',
        user: {
            id: newUser._id,
            username: newUser.username,
            email: newUser.email,
        }
    });
    
}

/**
 * @name loginUser
 * @description Login a user
 * @access Public
 */

async function loginUser(req, res) {
    const { email, password } = req.body;
    const newUser = await user.findOne({ email });
    if (!newUser) {
        return res.status(400).json({ message: 'Invalid credentials' });
    }
    const ispasswordValid = await bcrypt.compare(password, newUser.password);
    if (!ispasswordValid) {
        return res.status(400).json({ message: 'Invalid password' });
    }
    const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET, { expiresIn: '1d' });
    res.cookie("token", token);
    res.status(200).json({ message: 'User logged in successfully',
        user: {
            id: newUser._id,
            username: newUser.username,
            email: newUser.email,
        }
    });
}

/**
 * @name logoutUser
 * @description Clear the token cookie and add the token to the blacklist
 * @access Public
 */

async function logoutUser(req, res) {
    const token = req.cookies.token;
    if(token){
        await tokenBlacklist.create({ token });
        res.clearCookie('token');
        res.status(200).json({ message: 'User logged out successfully' });
    }
}

/**
 * @name getMe
 * @description Get the current logged in user
 * @access Private
 */

async function getMe(req, res) {
    const currentUser = await user.findById(req.user.id);
    res.status(200).json({ message: 'User fetched successfully',
        user: {
            id: currentUser._id,
            username: currentUser.username,
            email: currentUser.email,
        }
    });
}

module.exports = { registerUser, loginUser, logoutUser, getMe }; 