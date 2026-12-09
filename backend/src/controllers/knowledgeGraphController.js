const knowledgeGraphService = require('../services/knowledgeGraphService');

exports.getGraph = async (req, res, next) => {
  try {
    res.status(200).json(await knowledgeGraphService.getGraph(req.user._id, req.query));
  } catch (error) {
    next(error);
  }
};

exports.exportGraph = async (req, res, next) => {
  try {
    const graph = await knowledgeGraphService.getGraph(req.user._id, req.query);
    res.set('Content-Disposition', 'attachment; filename="myml-knowledge-graph.json"');
    res.type('application/json').status(200).send(JSON.stringify(graph, null, 2));
  } catch (error) {
    next(error);
  }
};
