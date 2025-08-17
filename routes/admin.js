const express = require('express');
const User = require('../models/User');
const Book = require('../models/Book');
const { auth, adminAuth } = require('../middleware/auth');

const router = express.Router();

// All routes require admin authentication
router.use(auth, adminAuth);

// @route   GET /api/admin/dashboard
// @desc    Get admin dashboard stats
// @access  Private (Admin)
router.get('/dashboard', async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ isActive: true });
    const totalBooks = await Book.countDocuments();
    const activeBooks = await Book.countDocuments({ isActive: true });
    
    const subscriptionStats = await User.aggregate([
      {
        $group: {
          _id: '$subscriptionStatus',
          count: { $sum: 1 }
        }
      }
    ]);

    const planStats = await User.aggregate([
      {
        $group: {
          _id: '$subscriptionPlan',
          count: { $sum: 1 }
        }
      }
    ]);

    const recentUsers = await User.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('firstName lastName email role createdAt');

    const recentBooks = await Book.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title author genre createdAt');

    res.json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          active: activeUsers,
          inactive: totalUsers - activeUsers
        },
        books: {
          total: totalBooks,
          active: activeBooks,
          inactive: totalBooks - activeBooks
        },
        subscriptions: subscriptionStats,
        plans: planStats,
        recentUsers,
        recentBooks
      }
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Server error while fetching dashboard' });
  }
});

// @route   GET /api/admin/users
// @desc    Get all users with pagination
// @access  Private (Admin)
router.get('/users', async (req, res) => {
  try {
    const { page = 1, limit = 20, search, role, subscriptionStatus } = req.query;
    
    const filter = {};
    
    if (search) {
      filter.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (role) {
      filter.role = role;
    }
    
    if (subscriptionStatus) {
      filter.subscriptionStatus = subscriptionStatus;
    }

    const skip = (page - 1) * limit;
    
    const users = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await User.countDocuments(filter);

    res.json({
      success: true,
      data: users,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalUsers: total,
        hasNextPage: page * limit < total,
        hasPrevPage: page > 1
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Server error while fetching users' });
  }
});

// @route   PUT /api/admin/users/:id
// @desc    Update user (Admin only)
// @access  Private (Admin)
router.put('/users/:id', async (req, res) => {
  try {
    const { role, subscriptionPlan, subscriptionStatus, isActive } = req.body;
    
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Update allowed fields
    if (role !== undefined) user.role = role;
    if (subscriptionPlan !== undefined) user.subscriptionPlan = subscriptionPlan;
    if (subscriptionStatus !== undefined) user.subscriptionStatus = subscriptionStatus;
    if (isActive !== undefined) user.isActive = isActive;

    await user.save();

    res.json({
      success: true,
      message: 'User updated successfully',
      data: user
    });
  } catch (error) {
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ error: 'Invalid user ID' });
    }
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Server error while updating user' });
  }
});

// @route   DELETE /api/admin/users/:id
// @desc    Deactivate user (Admin only)
// @access  Private (Admin)
router.delete('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.isActive = false;
    await user.save();

    res.json({
      success: true,
      message: 'User deactivated successfully'
    });
  } catch (error) {
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ error: 'Invalid user ID' });
    }
    console.error('Deactivate user error:', error);
    res.status(500).json({ error: 'Server error while deactivating user' });
  }
});

// @route   GET /api/admin/books
// @desc    Get all books with admin details
// @access  Private (Admin)
router.get('/books', async (req, res) => {
  try {
    const { page = 1, limit = 20, search, genre, availability } = req.query;
    
    const filter = {};
    
    if (search) {
      filter.$text = { $search: search };
    }
    
    if (genre) {
      filter.genre = { $in: [genre] };
    }
    
    if (availability) {
      filter.availability = availability;
    }

    const skip = (page - 1) * limit;
    
    const books = await Book.find(filter)
      .populate('addedBy', 'firstName lastName')
      .populate('lastModifiedBy', 'firstName lastName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Book.countDocuments(filter);

    res.json({
      success: true,
      data: books,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalBooks: total,
        hasNextPage: page * limit < total,
        hasPrevPage: page > 1
      }
    });
  } catch (error) {
    console.error('Get admin books error:', error);
    res.status(500).json({ error: 'Server error while fetching books' });
  }
});

// @route   POST /api/admin/books/bulk-upload
// @desc    Bulk upload books (Admin only)
// @access  Private (Admin)
router.post('/books/bulk-upload', async (req, res) => {
  try {
    const { books } = req.body;
    
    if (!Array.isArray(books) || books.length === 0) {
      return res.status(400).json({ error: 'Books array is required' });
    }

    const bookData = books.map(book => ({
      ...book,
      addedBy: req.user.id,
      lastModifiedBy: req.user.id
    }));

    const createdBooks = await Book.insertMany(bookData);

    res.status(201).json({
      success: true,
      message: `${createdBooks.length} books uploaded successfully`,
      data: createdBooks
    });
  } catch (error) {
    console.error('Bulk upload error:', error);
    res.status(500).json({ error: 'Server error during bulk upload' });
  }
});

module.exports = router;
