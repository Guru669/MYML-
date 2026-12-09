const Project = require('../models/Project');
const Dataset = require('../models/Dataset');
const Model = require('../models/Model');
const TrainingRun = require('../models/TrainingRun');
const StressTest = require('../models/StressTest');
const FairnessReport = require('../models/FairnessReport');
const SyntheticDataRun = require('../models/SyntheticDataRun');
const ResearchSession = require('../models/ResearchSession');
const ResearchExperiment = require('../models/ResearchExperiment');

const MAX_RECORDS_PER_TYPE = 250;
const NODE_TYPES = new Set([
  'project',
  'dataset',
  'training_run',
  'model',
  'stress_test',
  'fairness_report',
  'synthetic_data_run',
  'research_session',
  'research_experiment'
]);

function invalidInput(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

async function loadOwned(ModelType, ownerId, fields) {
  const records = await ModelType.find({ ownerId })
    .select(fields)
    .sort({ createdAt: -1 })
    .limit(MAX_RECORDS_PER_TYPE + 1)
    .lean();
  return {
    records: records.slice(0, MAX_RECORDS_PER_TYPE),
    truncated: records.length > MAX_RECORDS_PER_TYPE
  };
}

function nodeId(type, record) {
  return `${type}:${record._id}`;
}

exports.getGraph = async (ownerId, { type, search } = {}) => {
  if (type && !NODE_TYPES.has(type)) throw invalidInput('Unsupported graph node type');
  if (search !== undefined &&
      (typeof search !== 'string' || search.length > 100)) {
    throw invalidInput('Search must be at most 100 characters');
  }

  const collections = await Promise.all([
    loadOwned(Project, ownerId, 'name status createdAt'),
    loadOwned(Dataset, ownerId, 'name projectId rowCount columns qualityScore createdAt'),
    loadOwned(TrainingRun, ownerId, 'projectId datasetId modelId status progress createdAt'),
    loadOwned(Model, ownerId, 'name algorithm type status projectId trainingRunId createdAt'),
    loadOwned(StressTest, ownerId, 'projectId modelId datasetId taskType sampleCount createdAt'),
    loadOwned(FairnessReport, ownerId, 'projectId modelId datasetId targetColumn groupColumn createdAt'),
    loadOwned(SyntheticDataRun, ownerId, 'projectId sourceDatasetId operation rowCount createdAt'),
    loadOwned(ResearchSession, ownerId, 'projectId datasetId modelId question createdAt'),
    loadOwned(ResearchExperiment, ownerId, 'projectId researchSessionId modelId datasetId status stressTestId createdAt')
  ]);
  const [
    projects, datasets, trainingRuns, models, stressTests,
    fairnessReports, syntheticRuns, researchSessions, experiments
  ] = collections.map(collection => collection.records);
  const truncated = collections.some(collection => collection.truncated);
  const nodes = [];
  const edges = [];
  const nodeIds = new Set();
  const edgeIds = new Set();

  const addNode = (typeName, record, label, metadata = {}) => {
    const id = nodeId(typeName, record);
    if (nodeIds.has(id)) return id;
    nodeIds.add(id);
    nodes.push({ id, type: typeName, label, metadata });
    return id;
  };
  const addEdge = (sourceType, source, targetType, target, relation) => {
    if (!source || !target) return;
    const sourceId = nodeId(sourceType, source);
    const targetId = nodeId(targetType, target);
    const id = `${sourceId}|${relation}|${targetId}`;
    if (edgeIds.has(id)) return;
    edgeIds.add(id);
    edges.push({ id, source: sourceId, target: targetId, relation });
  };

  const projectById = new Map(projects.map(record => [record._id.toString(), record]));
  const datasetById = new Map(datasets.map(record => [record._id.toString(), record]));
  const trainingRunById = new Map(trainingRuns.map(record => [record._id.toString(), record]));
  const modelById = new Map(models.map(record => [record._id.toString(), record]));
  const stressTestById = new Map(stressTests.map(record => [record._id.toString(), record]));
  const researchSessionById = new Map(researchSessions.map(record => [record._id.toString(), record]));

  projects.forEach(project => addNode('project', project, project.name, { status: project.status }));
  datasets.forEach(dataset => {
    addNode('dataset', dataset, dataset.name, {
      rowCount: dataset.rowCount,
      columns: dataset.columns?.length,
      qualityScore: dataset.qualityScore
    });
    addEdge('project', projectById.get(dataset.projectId?.toString()), 'dataset', dataset, 'contains');
  });
  trainingRuns.forEach(run => {
    addNode('training_run', run, `Training ${run.status}`, { status: run.status, progress: run.progress });
    addEdge('project', projectById.get(run.projectId?.toString()), 'training_run', run, 'contains');
    addEdge('dataset', datasetById.get(run.datasetId?.toString()), 'training_run', run, 'trained_on');
    addEdge('training_run', run, 'model', modelById.get(run.modelId?.toString()), 'produced');
  });
  models.forEach(model => {
    addNode('model', model, model.name, {
      algorithm: model.algorithm,
      taskType: model.type,
      status: model.status
    });
    addEdge('project', projectById.get(model.projectId?.toString()), 'model', model, 'contains');
    addEdge('training_run', trainingRunById.get(model.trainingRunId?.toString()), 'model', model, 'produced');
  });
  stressTests.forEach(run => {
    addNode('stress_test', run, `Stress test · ${run.taskType}`, { sampleCount: run.sampleCount });
    addEdge('project', projectById.get(run.projectId?.toString()), 'stress_test', run, 'contains');
    addEdge('dataset', datasetById.get(run.datasetId?.toString()), 'stress_test', run, 'tested_on');
    addEdge('model', modelById.get(run.modelId?.toString()), 'stress_test', run, 'tested_model');
  });
  fairnessReports.forEach(report => {
    addNode('fairness_report', report, `Fairness · ${report.groupColumn}`, {
      targetColumn: report.targetColumn,
      groupColumn: report.groupColumn
    });
    addEdge('project', projectById.get(report.projectId?.toString()), 'fairness_report', report, 'contains');
    addEdge('dataset', datasetById.get(report.datasetId?.toString()), 'fairness_report', report, 'evaluated_on');
    addEdge('model', modelById.get(report.modelId?.toString()), 'fairness_report', report, 'evaluated_model');
  });
  syntheticRuns.forEach(run => {
    addNode('synthetic_data_run', run, `Synthetic data · ${run.operation}`, { rowCount: run.rowCount });
    addEdge('project', projectById.get(run.projectId?.toString()), 'synthetic_data_run', run, 'contains');
    addEdge('dataset', datasetById.get(run.sourceDatasetId?.toString()), 'synthetic_data_run', run, 'derived_from');
  });
  researchSessions.forEach(session => {
    addNode('research_session', session, session.question, {});
    addEdge('project', projectById.get(session.projectId?.toString()), 'research_session', session, 'contains');
    addEdge('dataset', datasetById.get(session.datasetId?.toString()), 'research_session', session, 'investigated');
    addEdge('model', modelById.get(session.modelId?.toString()), 'research_session', session, 'investigated');
  });
  experiments.forEach(experiment => {
    addNode('research_experiment', experiment, `Experiment · ${experiment.status}`, { status: experiment.status });
    addEdge('project', projectById.get(experiment.projectId?.toString()), 'research_experiment', experiment, 'contains');
    addEdge('research_session', researchSessionById.get(experiment.researchSessionId?.toString()), 'research_experiment', experiment, 'proposed');
    addEdge('dataset', datasetById.get(experiment.datasetId?.toString()), 'research_experiment', experiment, 'uses');
    addEdge('model', modelById.get(experiment.modelId?.toString()), 'research_experiment', experiment, 'tests');
    addEdge('research_experiment', experiment, 'stress_test', stressTestById.get(experiment.stressTestId?.toString()), 'produced');
  });

  const normalizedSearch = search?.trim().toLowerCase();
  const filteredNodes = nodes.filter(node =>
    (!type || node.type === type) &&
    (!normalizedSearch || node.label.toLowerCase().includes(normalizedSearch))
  );
  const visibleNodeIds = new Set(filteredNodes.map(node => node.id));
  const filteredEdges = edges.filter(edge =>
    visibleNodeIds.has(edge.source) && visibleNodeIds.has(edge.target)
  );

  return {
    nodes: filteredNodes,
    edges: filteredEdges,
    truncated,
    counts: {
      nodes: filteredNodes.length,
      edges: filteredEdges.length
    }
  };
};
