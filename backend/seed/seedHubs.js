require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Hub = require('../models/Hub');

const initialHubs = [
  {
    name: 'Ahmedabad Central Hub',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: true,
  },
  {
    name: 'Surat Express Hub',
    city: 'Surat',
    pincode: '395003',
    isOperational: true,
  },
  {
    name: 'Vadodara North Hub',
    city: 'Vadodara',
    pincode: '390001',
    isOperational: true,
  },
  {
    name: 'Rajkot Maintenance Hub',
    city: 'Rajkot',
    pincode: '360001',
    isOperational: false,
  },
];

const seedHubs = async () => {
  try {
    await connectDB();
    await Hub.deleteMany({});
    const created = await Hub.insertMany(initialHubs);
    console.log(`Seeded ${created.length} hubs successfully:`);
    created.forEach((hub) => {
      console.log(` - ${hub.name} (${hub.city}, ${hub.pincode}) | operational: ${hub.isOperational} | id: ${hub._id}`);
    });
  } catch (err) {
    console.error('Failed to seed hubs:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedHubs();
