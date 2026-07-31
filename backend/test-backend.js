require('dotenv').config();
const http = require('http');

console.log('Testing backend server syntax and route imports...');

try {
  const app = require('./src/server');
  console.log('✅ Server loaded successfully without syntax errors!');
} catch (error) {
  console.error('❌ Server startup error:', error);
  process.exit(1);
}
