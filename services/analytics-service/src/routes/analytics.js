const express = require('express');
const AnalyticsModel = require('../models/Analytics');

const router = express.Router();

// Get event statistics
router.get('/stats', async (req, res, next) => {
  try {
    const { dateFrom, dateTo } = req.query;

    const from = dateFrom ? new Date(dateFrom) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const to = dateTo ? new Date(dateTo) : new Date();

    const stats = await AnalyticsModel.getEventStats(from, to);

    res.json({ stats, dateRange: { from, to } });
  } catch (error) {
    next(error);
  }
});

// Get user activity
router.get('/user-activity', async (req, res, next) => {
  try {
    const { dateFrom, dateTo, limit } = req.query;

    const from = dateFrom ? new Date(dateFrom) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const to = dateTo ? new Date(dateTo) : new Date();

    const activity = await AnalyticsModel.getUserActivity(from, to, limit ? parseInt(limit) : 100);

    res.json({ activity, count: activity.length });
  } catch (error) {
    next(error);
  }
});

// Get events by type
router.get('/events/:type', async (req, res, next) => {
  try {
    const { type } = req.params;
    const { dateFrom, dateTo } = req.query;

    const from = dateFrom ? new Date(dateFrom) : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const to = dateTo ? new Date(dateTo) : new Date();

    const events = await AnalyticsModel.getEventsByType(type, from, to);

    res.json({ events, count: events.length });
  } catch (error) {
    next(error);
  }
});

// Get events by user
router.get('/users/:userId/events', async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { dateFrom, dateTo } = req.query;

    const from = dateFrom ? new Date(dateFrom) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const to = dateTo ? new Date(dateTo) : new Date();

    const events = await AnalyticsModel.getEventsByUser(parseInt(userId), from, to);

    res.json({ events, count: events.length });
  } catch (error) {
    next(error);
  }
});

// Track custom event
router.post('/track', async (req, res, next) => {
  try {
    const { eventType, eventSource, userId, metadata } = req.body;

    if (!eventType || !eventSource) {
      return res.status(400).json({ error: 'eventType and eventSource are required' });
    }

    const event = await AnalyticsModel.recordEvent({
      eventType,
      eventSource,
      userId,
      metadata,
      timestamp: new Date(),
    });

    res.status(201).json({ message: 'Event tracked successfully', event });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
