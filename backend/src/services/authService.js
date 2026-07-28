const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/userRepository');
const { JWT_SECRET, JWT_REFRESH_SECRET } = require('../config/env');

exports.signup = async (userData) => {
  try {
    const existingUser = await userRepository.findByEmail(userData.email);
    if (existingUser) {
      const error = new Error('User already exists');
      error.statusCode = 400;
      throw error;
    }
    const user = await userRepository.create(userData);
    return { userId: user._id, email: user.email, name: user.name };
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
  const user = await userRepository.findByEmail(email);
  if (!user || !(await user.comparePassword(password))) {
    const error = new Error('Invalid email or password');
    error.statusCode = 401;
    throw error;
  }

  const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '15m' });
  const refreshToken = jwt.sign({ userId: user._id }, JWT_REFRESH_SECRET, { expiresIn: '7d' });

  return {
    token,
    refreshToken,
    user: { userId: user._id, email: user.email, name: user.name }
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
