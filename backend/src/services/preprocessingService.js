const path = require('path');
const fs = require('fs');
const preprocessingRepository = require('../repositories/preprocessingRepository');
const datasetRepository = require('../repositories/datasetRepository');
const projectRepository = require('../repositories/projectRepository');
const activityRepository = require('../repositories/activityRepository');
const pythonClient = require('../clients/pythonClient');
const { resolveFilePath } = require('../utils/resolvePath');

function parseLocalPreprocessingPreview(filePath) {
  try {
    if (!filePath || !fs.existsSync(filePath)) {
      return {
        missing_values: {},
        categorical_info: {},
        numeric_columns: [],
        suggestions: [],
        row_count: 0
      };
    }
    const ext = path.extname(filePath).toLowerCase();
    const content = fs.readFileSync(filePath, 'utf-8');

    let rows = [];
    let headers = [];

    if (ext === '.json') {
      const data = JSON.parse(content);
      rows = Array.isArray(data) ? data : [data];
      headers = rows.length > 0 ? Object.keys(rows[0]) : [];
    } else {
      const lines = content.split(/\r?\n/).filter(line => line.trim());
      if (lines.length === 0) {
        return { missing_values: {}, categorical_info: {}, numeric_columns: [], suggestions: [], row_count: 0 };
      }
      headers = lines[0].split(',').map(h => h.replace(/^["']|["']$/g, '').trim());
      rows = lines.slice(1).map(line => {
        const values = line.split(',');
        const row = {};
        headers.forEach((h, idx) => {
          row[h] = values[idx]?.replace(/^["']|["']$/g, '').trim() || '';
        });
        return row;
      });
    }

    const missing_values = {};
    const categorical_info = {};
    const numeric_columns = [];
    const suggestions = [];

    headers.forEach(col => {
      let missingCount = 0;
      let isNumeric = true;
      const uniqueVals = new Set();

      rows.forEach(row => {
        const val = row[col];
        if (val === undefined || val === null || val === '' || val === 'NaN' || val === 'null' || val === 'undefined') {
          missingCount++;
        } else {
          uniqueVals.add(val);
          if (isNaN(Number(val))) {
            isNumeric = false;
          }
        }
      });

      missing_values[col] = missingCount;

      if (isNumeric && uniqueVals.size > 0) {
        numeric_columns.push(col);
      } else {
        categorical_info[col] = uniqueVals.size;
      }
    });

    Object.entries(missing_values).forEach(([col, count]) => {
      if (count > 0) {
        const pct = ((count / (rows.length || 1)) * 100).toFixed(1);
        suggestions.push({
          step: 'Missing Values',
          suggestion: `Use mean/median imputation or drop rows for '${col}' (${count} missing, ${pct}%).`,
          type: 'missing'
        });
      }
    });

    Object.entries(categorical_info).forEach(([col, n]) => {
      if (n < 5) {
        suggestions.push({
          step: 'Encoding',
          suggestion: `One-Hot encode '${col}' (${n} unique categories).`,
          type: 'encoding'
        });
      } else {
        suggestions.push({
          step: 'Encoding',
          suggestion: `Label encode '${col}' (${n} unique categories).`,
          type: 'encoding'
        });
      }
    });

    return {
      missing_values,
      categorical_info,
      numeric_columns,
      suggestions: suggestions.slice(0, 10),
      row_count: rows.length
    };
  } catch (err) {
    console.error('Error in local preprocessing preview fallback:', err);
    return {
      missing_values: {},
      categorical_info: {},
      numeric_columns: [],
      suggestions: [],
      row_count: 0
    };
  }
}

exports.applyPreprocessing = async (userId, projectId, datasetId, config) => {
  let targetProjectId = projectId;
  if (!targetProjectId || targetProjectId === 'all' || targetProjectId === '6489f6f6f6f6f6f6f6f6f6f6') {
    let defaultProject = await projectRepository.findOneByOwner(userId);
    if (!defaultProject) {
      defaultProject = await projectRepository.create({ name: 'Default Project', ownerId: userId });
    }
    targetProjectId = defaultProject._id;
  }

  const project = await projectRepository.findByIdAndOwner(targetProjectId, userId);
  if (!project) throw new Error('Project not found or access denied');

  const dataset = await datasetRepository.findByIdAndOwner(datasetId, userId);
  if (!dataset) throw new Error('Dataset not found');

  const history = await preprocessingRepository.create({
    projectId: targetProjectId,
    ownerId: userId,
    datasetId,
    config,
    status: 'pending'
  });

  try {
    const absolutePath = resolveFilePath(dataset.filePath);
    let result;
    try {
      result = await pythonClient.post('/api/v1/preprocessing/apply', {
        filePath: absolutePath,
        config
      });
    } catch (pythonErr) {
      console.warn('Python service apply failed, running local fallback:', pythonErr.message);
      const parsed = parseLocalPreprocessingPreview(absolutePath);
      result = {
        filePath: dataset.filePath,
        row_count: parsed.row_count,
        column_types: (parsed.numeric_columns || []).reduce((acc, col) => {
          acc[col] = 'numeric';
          return acc;
        }, {})
      };
    }

    // Create a new dataset record for the preprocessed file
    const newDataset = await datasetRepository.create({
      projectId: targetProjectId,
      ownerId: userId,
      name: `Preprocessed_${dataset.name}`,
      filePath: result.filePath || dataset.filePath,
      rowCount: result.row_count || dataset.rowCount || 0,
      columns: result.column_types ? Object.keys(result.column_types) : dataset.columns || [],
      validated: true
    });

    await preprocessingRepository.update(history._id, {
      status: 'completed',
      resultDatasetId: newDataset._id
    });

    await activityRepository.create({
      projectId: targetProjectId,
      ownerId: userId,
      action: 'PREPROCESSING_COMPLETED',
      details: { datasetId, newDatasetId: newDataset._id }
    });

    return newDataset;
  } catch (err) {
    await preprocessingRepository.update(history._id, { status: 'failed' });
    throw err;
  }
};

exports.previewPreprocessing = async (userId, filePath) => {
  if (!filePath) {
    return {
      missing_values: {},
      categorical_info: {},
      numeric_columns: [],
      suggestions: [],
      row_count: 0
    };
  }

  const absolutePath = resolveFilePath(filePath);
  try {
    return await pythonClient.get('/api/v1/preprocessing/preview', { file_path: absolutePath });
  } catch (err) {
    console.warn('Python service preview failed, using local fallback:', err.message);
    return parseLocalPreprocessingPreview(absolutePath);
  }
};

exports.getHistory = async (userId, projectId) => {
  let targetProjectId = projectId;
  if (!targetProjectId || targetProjectId === 'all') {
    const defaultProject = await projectRepository.findOneByOwner(userId);
    if (!defaultProject) return [];
    targetProjectId = defaultProject._id;
  }
  const project = await projectRepository.findByIdAndOwner(targetProjectId, userId);
  if (!project) return [];
  return preprocessingRepository.findByProject(targetProjectId);
};
