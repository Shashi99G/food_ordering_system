const express = require('express');
const router  = express.Router();
const {
  assignDelivery,
  trackDelivery,
  updateDeliveryStatus,
  getDeliveriesByPartner,
} = require('../controllers/deliveryController');

/**
 * @swagger
 * components:
 *   schemas:
 *     Delivery:
 *       type: object
 *       properties:
 *         deliveryId:  { type: string, example: "uuid-del-001" }
 *         orderId:     { type: string, example: "uuid-order-001" }
 *         partnerId:   { type: string, example: "partner-007" }
 *         partnerName: { type: string, example: "Alex Rider" }
 *         currentLocation:
 *           type: object
 *           properties:
 *             latitude:  { type: number, example: 40.7128 }
 *             longitude: { type: number, example: -74.006 }
 *         status:
 *           type: string
 *           enum: [ASSIGNED, PICKED_UP, ON_THE_WAY, DELIVERED]
 *           example: ASSIGNED
 *         estimatedTime: { type: integer, example: 30, description: "ETA in minutes" }
 *         createdAt: { type: string, format: date-time }
 */

/**
 * @swagger
 * /api/delivery/assign:
 *   post:
 *     summary: Assign a delivery partner to an order
 *     tags: [Delivery]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [orderId, partnerId]
 *             properties:
 *               orderId:       { type: string, example: "uuid-order-001" }
 *               partnerId:     { type: string, example: "partner-007" }
 *               partnerName:   { type: string, example: "Alex Rider" }
 *               estimatedTime: { type: integer, example: 30 }
 *     responses:
 *       201:
 *         description: Delivery assigned successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data: { $ref: '#/components/schemas/Delivery' }
 *       400:
 *         description: Missing orderId or partnerId
 *       409:
 *         description: Delivery already assigned for this order
 */
router.post('/assign', assignDelivery);

/**
 * @swagger
 * /api/delivery/track/{orderId}:
 *   get:
 *     summary: Track delivery status for a given order
 *     tags: [Delivery]
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema: { type: string }
 *         description: Order UUID to track
 *     responses:
 *       200:
 *         description: Delivery tracking details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data: { $ref: '#/components/schemas/Delivery' }
 *       404:
 *         description: No delivery found for this order
 */
router.get('/track/:orderId', trackDelivery);

/**
 * @swagger
 * /api/delivery/partner/{partnerId}:
 *   get:
 *     summary: Get all deliveries assigned to a partner
 *     tags: [Delivery]
 *     parameters:
 *       - in: path
 *         name: partnerId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: List of partner deliveries
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 count:   { type: integer }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Delivery' }
 */
router.get('/partner/:partnerId', getDeliveriesByPartner);

/**
 * @swagger
 * /api/delivery/{id}/status:
 *   put:
 *     summary: Update delivery status and current location
 *     tags: [Delivery]
 *     description: |
 *       Status flow: ASSIGNED → PICKED_UP → ON_THE_WAY → DELIVERED
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Delivery UUID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:    { type: string, example: "PICKED_UP" }
 *               latitude:  { type: number, example: 40.7580 }
 *               longitude: { type: number, example: -73.9855 }
 *     responses:
 *       200:
 *         description: Delivery status updated
 *       422:
 *         description: Invalid status transition
 *       404:
 *         description: Delivery not found
 */
router.put('/:id/status', updateDeliveryStatus);

module.exports = router;
