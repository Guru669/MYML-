const pythonLabRepository = require('../repositories/pythonLabRepository');
const pythonClient = require('../clients/pythonClient');

exports.saveScript = async (userId, projectId, data) => {
  if (data.id) {
    return pythonLabRepository.update(data.id, userId, data);
  } else {
    return pythonLabRepository.create({ ...data, projectId, ownerId: userId });
  }
};

exports.runScript = async (userId, scriptId) => {
  const script = await pythonLabRepository.findByIdAndOwner(scriptId, userId);
  if (!script) throw new Error('Script not found');

  const result = await pythonClient.post('/api/v1/lab/execute', { code: script.code });

  await pythonLabRepository.update(scriptId, userId, {
    $push: {
      history: {
        output: result.output,
        status: result.status,
        executedAt: new Date()
      }
    }
  });

  return result;
};

exports.runDirect = async (code) => {
  return pythonClient.post('/api/v1/lab/execute', { code });
};

exports.listScripts = async (userId, projectId) => {
  return pythonLabRepository.findByProject(projectId);
};
