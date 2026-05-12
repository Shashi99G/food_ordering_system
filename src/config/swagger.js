const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Delivery Service API',
      version: '1.0.0',
      description: 'Delivery assignment and real-time tracking API for the Food Delivery System',
    },
    servers: [{ url: 'http://localhost:5004', description: 'Delivery Service' }],
  },
  apis: ['./src/routes/*.js'],
};

module.exports = swaggerJsdoc(options);
