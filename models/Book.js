const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Book title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  author: {
    type: String,
    required: [true, 'Author name is required'],
    trim: true,
    maxlength: [100, 'Author name cannot exceed 100 characters']
  },
  isbn: {
    type: String,
    unique: true,
    sparse: true,
    match: [/^(?:\d{10}|\d{13})$/, 'ISBN must be 10 or 13 digits']
  },
  description: {
    type: String,
    required: [true, 'Book description is required'],
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  genre: {
    type: [String],
    required: [true, 'At least one genre is required'],
    enum: [
      'Fiction', 'Non-Fiction', 'Mystery', 'Romance', 'Science Fiction',
      'Fantasy', 'Horror', 'Thriller', 'Biography', 'History', 'Science',
      'Technology', 'Philosophy', 'Religion', 'Self-Help', 'Business',
      'Economics', 'Politics', 'Travel', 'Cooking', 'Art', 'Music',
      'Poetry', 'Drama', 'Comics', 'Children', 'Young Adult', 'Academic',
      'Textbook', 'Reference', 'Other'
    ]
  },
  language: {
    type: String,
    required: [true, 'Language is required'],
    default: 'English'
  },
  publisher: {
    type: String,
    trim: true,
    maxlength: [100, 'Publisher name cannot exceed 100 characters']
  },
  publicationYear: {
    type: Number,
    min: [1000, 'Publication year must be valid'],
    max: [new Date().getFullYear() + 1, 'Publication year cannot be in the future']
  },
  pages: {
    type: Number,
    min: [1, 'Pages must be at least 1'],
    max: [10000, 'Pages cannot exceed 10000']
  },
  format: {
    type: String,
    enum: ['Paperback', 'Hardcover', 'E-Book', 'Audiobook', 'Digital'],
    default: 'Paperback'
  },
  coverImage: {
    type: String,
    default: ''
  },
  fileUrl: {
    type: String,
    default: ''
  },
  audioUrl: {
    type: String,
    default: ''
  },
  readingLevel: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced'],
    default: 'intermediate'
  },
  ageGroup: {
    type: String,
    enum: ['Children', 'Young Adult', 'Adult', 'All Ages'],
    default: 'All Ages'
  },
  tags: [String],
  rating: {
    average: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    count: {
      type: Number,
      default: 0
    }
  },
  availability: {
    type: String,
    enum: ['available', 'borrowed', 'reserved', 'maintenance'],
    default: 'available'
  },
  location: {
    shelf: String,
    section: String,
    room: String
  },
  copies: {
    total: {
      type: Number,
      default: 1,
      min: 1
    },
    available: {
      type: Number,
      default: 1,
      min: 0
    }
  },
  subscriptionRequired: {
    type: String,
    enum: ['none', 'basic', 'premium'],
    default: 'none'
  },
  featured: {
    type: Boolean,
    default: false
  },
  newArrival: {
    type: Boolean,
    default: false
  },
  bestSeller: {
    type: Boolean,
    default: false
  },
  price: {
    type: Number,
    min: 0,
    default: 0
  },
  currency: {
    type: String,
    default: 'USD'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  addedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  lastModifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Indexes for better query performance
bookSchema.index({ title: 'text', author: 'text', description: 'text' });
bookSchema.index({ genre: 1 });
bookSchema.index({ readingLevel: 1 });
bookSchema.index({ ageGroup: 1 });
bookSchema.index({ availability: 1 });
bookSchema.index({ subscriptionRequired: 1 });
bookSchema.index({ featured: 1, newArrival: 1, bestSeller: 1 });

// Virtual for availability status
bookSchema.virtual('isAvailable').get(function() {
  return this.availability === 'available' && this.copies.available > 0;
});

// Method to update book availability
bookSchema.methods.updateAvailability = function(status) {
  this.availability = status;
  return this.save();
};

// Method to borrow a copy
bookSchema.methods.borrowCopy = function() {
  if (this.copies.available > 0) {
    this.copies.available -= 1;
    if (this.copies.available === 0) {
      this.availability = 'borrowed';
    }
    return this.save();
  }
  throw new Error('No copies available for borrowing');
};

// Method to return a copy
bookSchema.methods.returnCopy = function() {
  if (this.copies.available < this.copies.total) {
    this.copies.available += 1;
    if (this.availability === 'borrowed' && this.copies.available > 0) {
      this.availability = 'available';
    }
    return this.save();
  }
  throw new Error('All copies are already available');
};

// Ensure virtual fields are serialized
bookSchema.set('toJSON', {
  virtuals: true
});

module.exports = mongoose.model('Book', bookSchema);
