const syntheticDataService = require('../services/syntheticDataService');

exports.analyze = async (req, res, next) => {
  try {
    const { datasetId } = req.body;
    res.status(201).json(await syntheticDataService.analyzeDataset(req.user._id, datasetId));
  } catch (error) {
    next(error);
  }
};

exports.generate = async (req, res, next) => {
  try {
    const { datasetId, rowCount, seed } = req.body;
    res.status(201).json(await syntheticDataService.generate(req.user._id, datasetId, rowCount, seed));
  } catch (error) {
    next(error);
  }
};

exports.list = async (req, res, next) => {
  try {
    res.status(200).json(await syntheticDataService.listRuns(req.user._id, req.query.projectId));
  } catch (error) {
    next(error);
  }
};

exports.get = async (req, res, next) => {
  try {
    res.status(200).json(await syntheticDataService.getRun(req.user._id, req.params.id));
  } catch (error) {
    next(error);
  }
};

exports.exportCsv = async (req, res, next) => {
  try {
    const run = await syntheticDataService.getRun(req.user._id, req.params.id);
    if (run.operation !== 'generation') {
      return res.status(400).json({ error: 'Only generated datasets can be exported' });
    }
    const csvValue = value => {
      if (value === null || value === undefined) return '';
      let text = String(value);
      if (/^[=+\-@]/.test(text)) text = `'${text}`;
      return `"${text.replace(/"/g, '""')}"`;
    };
    const csv = [
      run.columns.map(csvValue).join(','),
      ...run.rows.map(row => run.columns.map(column => csvValue(row[column])).join(','))
    ].join('\r\n');
    res.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="synthetic-data-${run._id}.csv"`
    });
    res.status(200).send(`\uFEFF${csv}`);
  } catch (error) {
    next(error);
  }
};

exports.exportXlsx = async (req, res, next) => {
  try {
    const { filename, content } = await syntheticDataService.exportXlsx(req.user._id, req.params.id);
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`
    });
    res.status(200).send(content);
  } catch (error) {
    next(error);
  }
};
