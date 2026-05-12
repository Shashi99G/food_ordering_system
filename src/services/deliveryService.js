const { v4: uuidv4 } = require('uuid');
const Delivery = require('../models/Delivery');

const STATUS_TRANSITIONS = {
  ASSIGNED:   ['PICKED_UP'],
  PICKED_UP:  ['ON_THE_WAY'],
  ON_THE_WAY: ['DELIVERED'],
  DELIVERED:  [],
};

const assignDelivery = async ({ orderId, partnerId, partnerName, estimatedTime }) => {
  if (!orderId || !partnerId) {
    const err = new Error('orderId and partnerId are required');
    err.statusCode = 400;//Bad request (missing data).
    throw err;
  }

  const existing = await Delivery.findOne({ orderId });
  if (existing) {
    const err = new Error('Delivery already assigned for this order');
    err.statusCode = 409;//Conflict (duplicate data).
    throw err;
  }

  const delivery = new Delivery({
    deliveryId:    uuidv4(),
    orderId,
    partnerId,
    partnerName:   partnerName || '',
    estimatedTime: estimatedTime || 30,
  });

  return delivery.save();
};

const trackDelivery = async (orderId) => {
  const delivery = await Delivery.findOne({ orderId });
  if (!delivery) {
    const err = new Error('No delivery found for this order');
    err.statusCode = 404;//Resource not found.
    throw err;
  }
  return delivery;
};

const updateDeliveryStatus = async (id, status, latitude, longitude) => {
  if (!status) {
    const err = new Error('status is required');
    err.statusCode = 400;
    throw err;
  }

  const delivery = await Delivery.findOne({ deliveryId: id });
  if (!delivery) {
    const err = new Error('Delivery not found');
    err.statusCode = 404;
    throw err;
  }

  const newStatus = status.toUpperCase();
  const allowed   = STATUS_TRANSITIONS[delivery.status] || [];
  if (!allowed.includes(newStatus)) {
    const err = new Error(`Cannot transition from ${delivery.status} to ${newStatus}. Allowed: [${allowed.join(', ')}]`);
    err.statusCode = 422;//Logical error (invalid status flow).
    throw err;
  }

  delivery.status = newStatus;
  if (latitude  !== undefined) delivery.currentLocation.latitude  = latitude;
  if (longitude !== undefined) delivery.currentLocation.longitude = longitude;

  return delivery.save();
};

const getDeliveriesByPartner = async (partnerId) => {
  return Delivery.find({ partnerId }).sort({ createdAt: -1 });
};

module.exports = { assignDelivery, trackDelivery, updateDeliveryStatus, getDeliveriesByPartner };
