const landingService = require('../services/landingService');

exports.captureLead = async (req, res, next) => {
  try {
    const lead = await landingService.captureLead(req.body);
    res.status(201).json(lead);
  } catch (err) { next(err); }
};

exports.submitContact = async (req, res, next) => {
  try {
    const result = await landingService.submitContact(req.body);
    res.status(200).json(result);
  } catch (err) { next(err); }
};

exports.healthCheck = (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date() });
};
