const deliveryService = require('../services/deliveryService');

// POST /api/delivery/assign
const assignDelivery = async (req, res, next) => {
  try {
    const delivery = await deliveryService.assignDelivery(req.body);
    res.status(201).json({ success: true, data: delivery });
  } catch (err) {
    next(err);
  }
};

// GET /api/delivery/track/:orderId
const trackDelivery = async (req, res, next) => {
  try {
    const delivery = await deliveryService.trackDelivery(req.params.orderId);
    res.json({ success: true, data: delivery });
  } catch (err) {
    next(err);
  }
};

// PUT /api/delivery/:id/status
const updateDeliveryStatus = async (req, res, next) => {
  try {
    const { status, latitude, longitude } = req.body;
    const delivery = await deliveryService.updateDeliveryStatus(req.params.id, status, latitude, longitude);
    res.json({ success: true, data: delivery });
  } catch (err) {
    next(err);
  }
};

// GET /api/delivery/partner/:partnerId
const getDeliveriesByPartner = async (req, res, next) => {
  try {
    const deliveries = await deliveryService.getDeliveriesByPartner(req.params.partnerId);
    res.json({ success: true, count: deliveries.length, data: deliveries });
  } catch (err) {
    next(err);
  }
};

module.exports = { assignDelivery, trackDelivery, updateDeliveryStatus, getDeliveriesByPartner };
