const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/userRepository');
const { JWT_SECRET, JWT_REFRESH_SECRET } = require('../config/env');

exports.signup = async (userData) => {
  try {
    const email = userData.email ? userData.email.trim().toLowerCase() : '';
    const existingUser = await userRepository.findByEmail(email);
    if (existingUser) {
      const error = new Error('User already exists');
      error.statusCode = 400;
      throw error;
    }
    const user = await userRepository.create({ ...userData, email });
    return {
      userId: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      organization: user.organization,
      bio: user.bio,
      avatar: user.avatar
    };
  } catch (err) {
    if (err.code === 11000) {
      const error = new Error('User already exists');
      error.statusCode = 400;
      throw error;
    }
    throw err;
  }
};

exports.login = async (email, password) => {
  if (!email || !password) {
    const error = new Error('Email and password are required');
    error.statusCode = 400;
    throw error;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await userRepository.findByEmail(normalizedEmail);

  if (!user || !(await user.comparePassword(password))) {
    const error = new Error('Invalid email or password');
    error.statusCode = 401;
    throw error;
  }

  const token = jwt.sign({ userId: user._id.toString() }, JWT_SECRET, { expiresIn: '15m' });
  const refreshToken = jwt.sign({ userId: user._id.toString() }, JWT_REFRESH_SECRET, { expiresIn: '7d' });

  return {
    token,
    refreshToken,
    user: {
      userId: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      organization: user.organization,
      bio: user.bio,
      avatar: user.avatar
    }
  };
};

exports.refreshToken = async (token) => {
  if (!token) throw new Error('Refresh token required');
  const decoded = jwt.verify(token, JWT_REFRESH_SECRET);
  const user = await userRepository.findById(decoded.userId);
  if (!user) throw new Error('Invalid token');

  const newToken = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '15m' });
  return { token: newToken };
};

exports.logout = async (token) => {
  // In a real app, you would blacklist the refresh token
  return { success: true };
};
