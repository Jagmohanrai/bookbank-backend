const express = require('express');
const { body, query, validationResult } = require('express-validator');
const Book = require('../models/Book');
const { auth, adminAuth, subscriptionAuth, premiumAuth } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/books
// @desc    Get all books with filtering and pagination
// @access  Public
router.get('/', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('genre').optional().isString().withMessage('Genre must be a string'),
  query('search').optional().isString().withMessage('Search must be a string'),
  query('readingLevel').optional().isIn(['beginner', 'intermediate', 'advanced']),
  query('ageGroup').optional().isIn(['Children', 'Young Adult', 'Adult', 'All Ages']),
  query('format').optional().isIn(['Paperback', 'Hardcover', 'E-Book', 'Audiobook', 'Digital']),
  query('availability').optional().isIn(['available', 'borrowed', 'reserved', 'maintenance']),
  query('sortBy').optional().isIn(['title', 'author', 'publicationYear', 'rating', 'createdAt']),
  query('sortOrder').optional().isIn(['asc', 'desc'])
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      page = 1,
      limit = 20,
      genre,
      search,
      readingLevel,
      ageGroup,
      format,
      availability,
      sortBy = 'title',
      sortOrder = 'asc'
    } = req.query;

    // Build filter object
    const filter = { isActive: true };
    
    if (genre) {
      filter.genre = { $in: [genre] };
    }
    
    if (readingLevel) {
      filter.readingLevel = readingLevel;
    }
    
    if (ageGroup) {
      filter.ageGroup = ageGroup;
    }
    
    if (format) {
      filter.format = format;
    }
    
    if (availability) {
      filter.availability = availability;
    }

    // Build search query
    if (search) {
      filter.$text = { $search: search };
    }

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Execute query
    const books = await Book.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .populate('addedBy', 'firstName lastName')
      .select('-__v');

    // Get total count for pagination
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
    console.error('Get books error:', error);
    res.status(500).json({ error: 'Server error while fetching books' });
  }
});

// @route   GET /api/books/featured
// @desc    Get featured books
// @access  Public
router.get('/featured', async (req, res) => {
  try {
    const featuredBooks = await Book.find({
      featured: true,
      isActive: true
    })
    .limit(10)
    .populate('addedBy', 'firstName lastName')
    .select('-__v');

    res.json({
      success: true,
      data: featuredBooks
    });
  } catch (error) {
    console.error('Get featured books error:', error);
    res.status(500).json({ error: 'Server error while fetching featured books' });
  }
});

// @route   GET /api/books/new-arrivals
// @desc    Get new arrival books
// @access  Public
router.get('/new-arrivals', async (req, res) => {
  try {
    const newArrivals = await Book.find({
      newArrival: true,
      isActive: true
    })
    .sort({ createdAt: -1 })
    .limit(10)
    .populate('addedBy', 'firstName lastName')
    .select('-__v');

    res.json({
      success: true,
      data: newArrivals
    });
  } catch (error) {
    console.error('Get new arrivals error:', error);
    res.status(500).json({ error: 'Server error while fetching new arrivals' });
  }
});

// @route   GET /api/books/best-sellers
// @desc    Get best seller books
// @access  Public
router.get('/best-sellers', async (req, res) => {
  try {
    const bestSellers = await Book.find({
      bestSeller: true,
      isActive: true
    })
    .sort({ 'rating.average': -1 })
    .limit(10)
    .populate('addedBy', 'firstName lastName')
    .select('-__v');

    res.json({
      success: true,
      data: bestSellers
    });
  } catch (error) {
    console.error('Get best sellers error:', error);
    res.status(500).json({ error: 'Server error while fetching best sellers' });
  }
});

// @route   GET /api/books/:id
// @desc    Get book by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const book = await Book.findById(req.params.id)
      .populate('addedBy', 'firstName lastName')
      .populate('lastModifiedBy', 'firstName lastName')
      .select('-__v');

    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    if (!book.isActive) {
      return res.status(404).json({ error: 'Book not found' });
    }

    res.json({
      success: true,
      data: book
    });
  } catch (error) {
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ error: 'Invalid book ID' });
    }
    console.error('Get book error:', error);
    res.status(500).json({ error: 'Server error while fetching book' });
  }
});

// @route   POST /api/books
// @desc    Create a new book
// @access  Private (Admin only)
router.post('/', [
  auth,
  require('../middleware/auth').adminAuth,
  body('title').trim().isLength({ min: 1, max: 200 }).withMessage('Title is required and must be less than 200 characters'),
  body('author').trim().isLength({ min: 1, max: 100 }).withMessage('Author is required and must be less than 100 characters'),
  body('description').trim().isLength({ min: 1, max: 2000 }).withMessage('Description is required and must be less than 2000 characters'),
  body('genre').isArray({ min: 1 }).withMessage('At least one genre is required'),
  body('genre.*').isIn([
    'Fiction', 'Non-Fiction', 'Mystery', 'Romance', 'Science Fiction',
    'Fantasy', 'Horror', 'Thriller', 'Biography', 'History', 'Science',
    'Technology', 'Philosophy', 'Religion', 'Self-Help', 'Business',
    'Economics', 'Politics', 'Travel', 'Cooking', 'Art', 'Music',
    'Poetry', 'Drama', 'Comics', 'Children', 'Young Adult', 'Academic',
    'Textbook', 'Reference', 'Other'
  ]),
  body('language').optional().isString(),
  body('publisher').optional().isString().isLength({ max: 100 }),
  body('publicationYear').optional().isInt({ min: 1000, max: new Date().getFullYear() + 1 }),
  body('pages').optional().isInt({ min: 1, max: 10000 }),
  body('format').optional().isIn(['Paperback', 'Hardcover', 'E-Book', 'Audiobook', 'Digital']),
  body('readingLevel').optional().isIn(['beginner', 'intermediate', 'advanced']),
  body('ageGroup').optional().isIn(['Children', 'Young Adult', 'Adult', 'All Ages']),
  body('subscriptionRequired').optional().isIn(['none', 'basic', 'premium']),
  body('price').optional().isFloat({ min: 0 }),
  body('currency').optional().isString()
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const bookData = {
      ...req.body,
      addedBy: req.user.id,
      lastModifiedBy: req.user.id
    };

    const book = new Book(bookData);
    await book.save();

    const populatedBook = await Book.findById(book._id)
      .populate('addedBy', 'firstName lastName')
      .select('-__v');

    res.status(201).json({
      success: true,
      message: 'Book created successfully',
      data: populatedBook
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ error: 'Book with this ISBN already exists' });
    }
    console.error('Create book error:', error);
    res.status(500).json({ error: 'Server error while creating book' });
  }
});

// @route   PUT /api/books/:id
// @desc    Update a book
// @access  Private (Admin only)
router.put('/:id', [
  auth,
  require('../middleware/auth').adminAuth,
  body('title').optional().trim().isLength({ min: 1, max: 200 }),
  body('author').optional().trim().isLength({ min: 1, max: 100 }),
  body('description').optional().trim().isLength({ min: 1, max: 2000 }),
  body('genre').optional().isArray({ min: 1 }),
  body('genre.*').optional().isIn([
    'Fiction', 'Non-Fiction', 'Mystery', 'Romance', 'Science Fiction',
    'Fantasy', 'Horror', 'Thriller', 'Biography', 'History', 'Science',
    'Technology', 'Philosophy', 'Religion', 'Self-Help', 'Business',
    'Economics', 'Politics', 'Travel', 'Cooking', 'Art', 'Music',
    'Poetry', 'Drama', 'Comics', 'Children', 'Young Adult', 'Academic',
    'Textbook', 'Reference', 'Other'
  ])
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    // Update book fields
    const updates = req.body;
    updates.lastModifiedBy = req.user.id;

    Object.keys(updates).forEach(key => {
      if (updates[key] !== undefined) {
        book[key] = updates[key];
      }
    });

    await book.save();

    const updatedBook = await Book.findById(book._id)
      .populate('addedBy', 'firstName lastName')
      .populate('lastModifiedBy', 'firstName lastName')
      .select('-__v');

    res.json({
      success: true,
      message: 'Book updated successfully',
      data: updatedBook
    });
  } catch (error) {
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ error: 'Invalid book ID' });
    }
    console.error('Update book error:', error);
    res.status(500).json({ error: 'Server error while updating book' });
  }
});

// @route   DELETE /api/books/:id
// @desc    Delete a book (soft delete)
// @access  Private (Admin only)
router.delete('/:id', [
  auth,
  require('../middleware/auth').adminAuth
], async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    // Soft delete
    book.isActive = false;
    book.lastModifiedBy = req.user.id;
    await book.save();

    res.json({
      success: true,
      message: 'Book deleted successfully'
    });
  } catch (error) {
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ error: 'Invalid book ID' });
    }
    console.error('Delete book error:', error);
    res.status(500).json({ error: 'Server error while deleting book' });
  }
});

// @route   POST /api/books/:id/rate
// @desc    Rate a book
// @access  Private (Subscription required)
router.post('/:id/rate', [
  auth,
  subscriptionAuth,
  body('rating').isFloat({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { rating } = req.body;
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    if (!book.isActive) {
      return res.status(404).json({ error: 'Book not found' });
    }

    // Update rating
    const currentTotal = book.rating.average * book.rating.count;
    const newTotal = currentTotal + rating;
    const newCount = book.rating.count + 1;
    const newAverage = newTotal / newCount;

    book.rating.average = Math.round(newAverage * 100) / 100;
    book.rating.count = newCount;

    await book.save();

    res.json({
      success: true,
      message: 'Rating added successfully',
      data: {
        averageRating: book.rating.average,
        totalRatings: book.rating.count
      }
    });
  } catch (error) {
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ error: 'Invalid book ID' });
    }
    console.error('Rate book error:', error);
    res.status(500).json({ error: 'Server error while rating book' });
  }
});

module.exports = router;
