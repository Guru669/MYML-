const leadRepository = require('../repositories/leadRepository');

exports.captureLead = async (data) => {
  return leadRepository.create(data);
};

exports.submitContact = async (data) => {
  // In a real app, this might send an email
  console.log('Contact form submitted:', data);
  return { success: true };
};
