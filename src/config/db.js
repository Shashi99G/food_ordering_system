const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/delivery-service';
  const conn = await mongoose.connect(uri);
  console.log(`MongoDB Connected: ${conn.connection.host} → ${conn.connection.name}`);
};

module.exports = connectDB;
