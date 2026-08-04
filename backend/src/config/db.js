const mongoose = require('mongoose');
const dns = require('dns');

const connectDB = async () => {
  try {
    const connStr = process.env.MONGODB_URI;
    if (!connStr) {
      throw new Error('MONGODB_URI environment variable is not defined.');
    }

    // Set reliable public DNS servers to resolve MongoDB Atlas SRV/TXT records
    // preventing local network/router DNS ESERVFAIL errors
    try {
      dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4']);
    } catch (dnsErr) {
      console.warn(`[Database] Could not set custom DNS servers: ${dnsErr.message}`);
    }

    const conn = await mongoose.connect(connStr);
    console.log(`[Database] MongoDB Connected: ${conn.connection.host} / ${conn.connection.name}`);
  } catch (error) {
    console.error(`[Database] Error connecting to MongoDB: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;

