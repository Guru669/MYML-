const userRepository = require('../repositories/userRepository');
const path = require('path');
const fs = require('fs');

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, email } = req.body;
    const updateData = { name, email };

    if (req.file) {
      // If there's an old avatar, delete it (optional but good practice)
      const user = await userRepository.findById(req.user.userId);
      if (user && user.avatar && user.avatar.startsWith('/uploads/avatars/')) {
        const oldPath = path.join(__dirname, '../../', user.avatar);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }
      updateData.avatar = `/uploads/avatars/${req.file.filename}`;
    }

    const updatedUser = await userRepository.update(req.user.userId, updateData);

    res.status(200).json({
      userId: updatedUser._id,
      email: updatedUser.email,
      name: updatedUser.name,
      role: updatedUser.role,
      avatar: updatedUser.avatar
    });
  } catch (err) {
    next(err);
  }
};

exports.getProfile = async (req, res, next) => {
  try {
    const user = await userRepository.findById(req.user.userId);
    res.status(200).json({
      userId: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      avatar: user.avatar
    });
  } catch (err) {
    next(err);
  }
};
