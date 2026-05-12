const mongoose = require('mongoose');

const DELIVERY_STATUSES = ['ASSIGNED', 'PICKED_UP', 'ON_THE_WAY', 'DELIVERED'];

const deliverySchema = new mongoose.Schema({
  deliveryId:      { type: String, required: true, unique: true, index: true },
  orderId:         { type: String, required: [true, 'orderId is required'], unique: true },
  partnerId:       { type: String, required: [true, 'partnerId is required'] },
  partnerName:     { type: String, default: '' },
  currentLocation: {
    latitude:  { type: Number, default: 0 },
    longitude: { type: Number, default: 0 },
  },
  status:        { type: String, enum: DELIVERY_STATUSES, default: 'ASSIGNED' },
  estimatedTime: { type: Number, default: 30, comment: 'minutes' },
  createdAt:     { type: Date, default: Date.now },
});

module.exports = mongoose.model('Delivery', deliverySchema);
module.exports.DELIVERY_STATUSES = DELIVERY_STATUSES;
