const User = require('../models/User');

const mongoose = require('mongoose');

exports.create = (data) => User.create(data);
exports.findByEmail = (email) => User.findOne({ email });

exports.findById = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  return User.findById(id);
};
