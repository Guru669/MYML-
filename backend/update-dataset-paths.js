const mongoose = require('mongoose');

mongoose.connect('mongodb://127.0.0.1:27017/myml-studio')
  .then(async () => {
    const datasetSchema = new mongoose.Schema({
      name: String,
      filePath: String,
      columns: [String]
    }, { timestamps: true });
    const Dataset = mongoose.model('Dataset', datasetSchema);
    
    const datasets = await Dataset.find({});
    console.log('Updating dataset file paths...');
    
    for (const dataset of datasets) {
      if (!dataset.filePath.includes('.')) {
        const newPath = dataset.filePath + '.csv';
        console.log(`Updating ${dataset.name}: ${dataset.filePath} -> ${newPath}`);
        await Dataset.findByIdAndUpdate(dataset._id, { filePath: newPath });
      }
    }
    
    console.log('Done!');
    mongoose.connection.close();
  })
  .catch(console.error);
