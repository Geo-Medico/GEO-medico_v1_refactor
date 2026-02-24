const express = require('express');
const { body, validationResult } = require('express-validator');
const { TransactionModel } = require('../models/Billing');
const { publishEvent } = require('../config/pubsub');

const router = express.Router();

// Get all transactions for a user
router.get('/transactions', async (req, res, next) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const transactions = await TransactionModel.findByUserId(parseInt(userId));
    res.json({ transactions, count: transactions.length });
  } catch (error) {
    next(error);
  }
});

// Get transaction by ID
router.get('/transactions/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const transaction = await TransactionModel.findById(id);

    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    res.json({ transaction });
  } catch (error) {
    next(error);
  }
});

// Create transaction
router.post(
  '/transactions',
  [
    body('userId').isInt(),
    body('type').notEmpty(),
    body('amount').isFloat({ min: 0 }),
    body('paymentMethod').notEmpty(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      // In production, integrate with Stripe or other payment provider
      const transaction = await TransactionModel.create({
        ...req.body,
        status: 'completed',
        transactionRef: `TXN-${Date.now()}`,
      });

      await publishEvent('billing-events', {
        type: 'TRANSACTION_COMPLETED',
        transactionId: transaction.id,
        userId: transaction.user_id,
        amount: transaction.amount,
        timestamp: new Date().toISOString(),
      });

      res.status(201).json({
        message: 'Transaction completed successfully',
        transaction,
      });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
