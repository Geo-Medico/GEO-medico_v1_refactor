const express = require('express');
const { body, validationResult } = require('express-validator');
const { SubscriptionModel } = require('../models/Billing');
const { publishEvent } = require('../config/pubsub');

const router = express.Router();

// Get all subscriptions for a user
router.get('/', async (req, res, next) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const subscriptions = await SubscriptionModel.findByUserId(parseInt(userId));
    res.json({ subscriptions, count: subscriptions.length });
  } catch (error) {
    next(error);
  }
});

// Get subscription by ID
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const subscription = await SubscriptionModel.findById(id);

    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    res.json({ subscription });
  } catch (error) {
    next(error);
  }
});

// Create subscription
router.post(
  '/',
  [
    body('userId').isInt(),
    body('plan').notEmpty(),
    body('amount').isFloat({ min: 0 }),
    body('billingCycle').isIn(['monthly', 'quarterly', 'yearly']),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const subscription = await SubscriptionModel.create(req.body);

      await publishEvent('billing-events', {
        type: 'SUBSCRIPTION_CREATED',
        subscriptionId: subscription.id,
        userId: subscription.user_id,
        plan: subscription.plan,
        timestamp: new Date().toISOString(),
      });

      res.status(201).json({
        message: 'Subscription created successfully',
        subscription,
      });
    } catch (error) {
      next(error);
    }
  }
);

// Update subscription
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const subscription = await SubscriptionModel.update(id, req.body);

    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    res.json({ message: 'Subscription updated successfully', subscription });
  } catch (error) {
    next(error);
  }
});

// Cancel subscription
router.post('/:id/cancel', async (req, res, next) => {
  try {
    const { id } = req.params;
    const subscription = await SubscriptionModel.cancel(id);

    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    await publishEvent('billing-events', {
      type: 'SUBSCRIPTION_CANCELLED',
      subscriptionId: subscription.id,
      userId: subscription.user_id,
      timestamp: new Date().toISOString(),
    });

    res.json({ message: 'Subscription cancelled successfully', subscription });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
