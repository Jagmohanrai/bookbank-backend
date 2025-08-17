const express = require('express');
const User = require('../models/User');
const { auth, adminAuth } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/subscriptions/plans
// @desc    Get subscription plans
// @access  Public
router.get('/plans', (req, res) => {
  const plans = [
    {
      id: 'basic',
      name: 'Basic Plan',
      price: 9.99,
      currency: 'USD',
      period: 'monthly',
      features: [
        'Access to basic book collection',
        'Standard reading features',
        'Basic customer support'
      ]
    },
    {
      id: 'premium',
      name: 'Premium Plan',
      price: 19.99,
      currency: 'USD',
      period: 'monthly',
      features: [
        'Access to entire book collection',
        'Premium reading features',
        'Audiobook access',
        'Priority customer support',
        'Offline reading',
        'Advanced analytics'
      ]
    }
  ];

  res.json({
    success: true,
    data: plans
  });
});

// @route   POST /api/subscriptions/subscribe
// @desc    Subscribe to a plan
// @access  Private
router.post('/subscribe', auth, async (req, res) => {
  try {
    const { planId } = req.body;
    
    if (!planId || !['basic', 'premium'].includes(planId)) {
      return res.status(400).json({ error: 'Invalid plan ID' });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Update subscription
    user.subscriptionPlan = planId;
    user.subscriptionStatus = 'active';
    user.subscriptionExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    await user.save();

    res.json({
      success: true,
      message: 'Subscription activated successfully',
      data: {
        plan: user.subscriptionPlan,
        status: user.subscriptionStatus,
        expiry: user.subscriptionExpiry
      }
    });
  } catch (error) {
    console.error('Subscribe error:', error);
    res.status(500).json({ error: 'Server error during subscription' });
  }
});

// @route   POST /api/subscriptions/cancel
// @desc    Cancel subscription
// @access  Private
router.post('/cancel', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.subscriptionStatus = 'inactive';
    await user.save();

    res.json({
      success: true,
      message: 'Subscription cancelled successfully'
    });
  } catch (error) {
    console.error('Cancel subscription error:', error);
    res.status(500).json({ error: 'Server error during cancellation' });
  }
});

module.exports = router;
