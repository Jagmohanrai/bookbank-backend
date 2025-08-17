const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = async (req, res, next) => {
  try {
    // Get token from header
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'No token, authorization denied' });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Get user from token
    const user = await User.findById(decoded.id).select('-password');
    
    if (!user) {
      return res.status(401).json({ error: 'Token is not valid' });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({ error: 'Account is deactivated' });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Token is not valid' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token has expired' });
    }
    console.error('Auth middleware error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Middleware to check if user is admin
const adminAuth = async (req, res, next) => {
  try {
    await auth(req, res, () => {});
    
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied. Admin role required.' });
    }
    
    next();
  } catch (error) {
    next(error);
  }
};

// Middleware to check subscription status
const subscriptionAuth = async (req, res, next) => {
  try {
    await auth(req, res, () => {});
    
    if (req.user.subscriptionStatus !== 'active') {
      return res.status(403).json({ 
        error: 'Active subscription required',
        subscriptionStatus: req.user.subscriptionStatus
      });
    }
    
    next();
  } catch (error) {
    next(error);
  }
};

// Middleware to check premium subscription
const premiumAuth = async (req, res, next) => {
  try {
    await auth(req, res, () => {});
    
    if (req.user.subscriptionStatus !== 'active') {
      return res.status(403).json({ 
        error: 'Active subscription required',
        subscriptionStatus: req.user.subscriptionStatus
      });
    }
    
    if (req.user.subscriptionPlan !== 'premium') {
      return res.status(403).json({ 
        error: 'Premium subscription required',
        subscriptionPlan: req.user.subscriptionPlan
      });
    }
    
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  auth,
  adminAuth,
  subscriptionAuth,
  premiumAuth
};
