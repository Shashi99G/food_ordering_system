const express       = require('express');
const cors          = require('cors');
const swaggerUi     = require('swagger-ui-express');
const swaggerSpec   = require('./config/swagger');
const deliveryRoutes = require('./routes/deliveryRoutes');
const errorHandler  = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) =>
  res.json({ status: 'OK', service: 'delivery-service', timestamp: new Date().toISOString() })
);

app.get('/', (req, res) => res.redirect('/api-docs'));
app.get('/api-docs.json', (req, res) => res.json(swaggerSpec));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api/delivery', deliveryRoutes);

app.use((req, res) =>
  res.status(404).json({ success: false, message: 'Route not found' })
);

app.use(errorHandler);

module.exports = app;
