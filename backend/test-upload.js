const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const { connectDB } = require('./src/config/db');
const datasetService = require('./src/services/datasetService');
const User = require('./src/models/User');

async function test() {
  try {
    console.log('Connecting to database...');
    await connectDB();
    
    // Find or create a user
    let user = await User.findOne();
    if (!user) {
      console.log('Creating test user...');
      user = await User.create({
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123'
      });
    }
    console.log(`Using user ID: ${user._id}`);

    // Create a dummy CSV file
    const uploadDir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    const testFilePath = path.join(uploadDir, 'test-dummy-csv');
    fs.writeFileSync(testFilePath, 'id,name,value\n1,Alice,100\n2,Bob,200\n');

    const mockFile = {
      path: 'uploads/test-dummy-csv',
      filename: 'test-dummy-csv',
      originalname: 'test.csv'
    };

    console.log('Calling uploadAndValidate...');
    const result = await datasetService.uploadAndValidate(user._id, '6489f6f6f6f6f6f6f6f6f6f6', mockFile);
    console.log('Upload success! Result:', result);
  } catch (err) {
    console.error('Error during upload test:', err.stack);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed.');
  }
}

test();
