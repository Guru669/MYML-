const userRepository = require('../repositories/userRepository');
const path = require('path');
const fs = require('fs');

exports.getAllUsers = async (req, res, next) => {
  try {
    const rawUsers = await userRepository.findAll();
    const formatted = rawUsers.map((u) => ({
      id: u._id.toString(),
      _id: u._id.toString(),
      name: u.name,
      email: u.email,
      role: u.role || 'Admin',
      status: u.status || 'active',
      avatar: u.avatar || null,
      organization: u.organization || 'MyML Studio',
      bio: u.bio || '',
      lastActive: u.lastActive ? u.lastActive.toISOString() : u.updatedAt ? u.updatedAt.toISOString() : new Date().toISOString(),
      createdAt: u.createdAt ? u.createdAt.toISOString() : new Date().toISOString(),
    }));
    res.status(200).json(formatted);
  } catch (err) {
    next(err);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, email, organization, bio, role } = req.body;
    const updateData = {};
    if (name) updateData.name = name.trim();
    if (email) updateData.email = email.trim().toLowerCase();
    if (organization !== undefined) updateData.organization = organization;
    if (bio !== undefined) updateData.bio = bio;
    if (role !== undefined) updateData.role = role;
    updateData.lastActive = new Date();

    if (req.file) {
      // If there's an old avatar, delete it
      const user = await userRepository.findById(req.user._id);
      if (user && user.avatar && user.avatar.startsWith('/uploads/avatars/')) {
        const oldPath = path.join(__dirname, '../../', user.avatar);
        if (fs.existsSync(oldPath)) {
          try {
            fs.unlinkSync(oldPath);
          } catch (e) {
            console.warn('Failed to delete old avatar:', e.message);
          }
        }
      }
      updateData.avatar = `/uploads/avatars/${req.file.filename}`;
    }

    const updatedUser = await userRepository.update(req.user._id, updateData);

    if (!updatedUser) {
      const error = new Error('User not found');
      error.statusCode = 404;
      throw error;
    }

    res.status(200).json({
      userId: updatedUser._id.toString(),
      id: updatedUser._id.toString(),
      email: updatedUser.email,
      name: updatedUser.name,
      role: updatedUser.role,
      avatar: updatedUser.avatar,
      organization: updatedUser.organization,
      bio: updatedUser.bio,
    });
  } catch (err) {
    next(err);
  }
};

exports.getProfile = async (req, res, next) => {
  try {
    const user = await userRepository.findById(req.user._id);
    if (!user) {
      const error = new Error('User not found');
      error.statusCode = 404;
      throw error;
    }
    res.status(200).json({
      userId: user._id.toString(),
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
      avatar: user.avatar,
      organization: user.organization || 'MyML Studio',
      bio: user.bio || '',
    });
  } catch (err) {
    next(err);
  }
};

exports.updateUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, role } = req.body;
    const patch = {};
    if (status) patch.status = status;
    if (role) patch.role = role;
    patch.lastActive = new Date();

    const updated = await userRepository.update(id, patch);
    if (!updated) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.status(200).json({
      id: updated._id.toString(),
      name: updated.name,
      email: updated.email,
      role: updated.role,
      status: updated.status,
    });
  } catch (err) {
    next(err);
  }
};
