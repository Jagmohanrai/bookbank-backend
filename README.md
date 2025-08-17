# BookBank Backend API

A comprehensive backend API for the BookBank mobile application, built with Node.js, Express, and MongoDB.

## Features

- **User Authentication & Authorization**: JWT-based authentication with role-based access control
- **User Management**: Complete user CRUD operations with profile management
- **Book Management**: Comprehensive book catalog with search, filtering, and pagination
- **Subscription System**: Basic and Premium subscription plans
- **Admin Dashboard**: Administrative tools for managing users and books
- **Security**: Input validation, password hashing, and security middleware

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: Express-validator
- **Security**: Helmet, CORS, Morgan
- **Password Hashing**: bcryptjs
- **File Upload**: Multer
- **Email**: Nodemailer

## Project Structure

```
bookbank-backend/
├── server.js              # Main server file
├── package.json           # Dependencies and scripts
├── env.example            # Environment variables template
├── models/                # Database models
│   ├── User.js           # User model
│   └── Book.js           # Book model
├── routes/                # API routes
│   ├── auth.js           # Authentication routes
│   ├── books.js          # Book management routes
│   ├── users.js          # User management routes
│   ├── subscriptions.js  # Subscription routes
│   └── admin.js          # Admin routes
├── middleware/            # Custom middleware
│   └── auth.js           # Authentication middleware
└── README.md             # This file
```

## Getting Started

### Prerequisites

- Node.js 18.x or higher
- MongoDB 6.x or higher
- npm or yarn package manager

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd bookbank-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   cp env.example .env
   # Edit .env with your configuration
   ```

4. **Start the server**
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

## Environment Variables

Create a `.env` file in the root directory:

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/bookbank
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRE=7d
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
FRONTEND_URL=http://localhost:3000
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### Users
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile
- `GET /api/users` - Get all users (Admin only)
- `DELETE /api/users/:id` - Delete user (Admin only)

### Books
- `GET /api/books` - Get all books with filters
- `GET /api/books/:id` - Get book by ID
- `POST /api/books` - Create new book (Admin only)
- `PUT /api/books/:id` - Update book (Admin only)
- `DELETE /api/books/:id` - Delete book (Admin only)

### Subscriptions
- `GET /api/subscriptions/plans` - Get subscription plans
- `POST /api/subscriptions/subscribe` - Subscribe to plan
- `POST /api/subscriptions/cancel` - Cancel subscription
- `GET /api/subscriptions/status` - Get subscription status

### Admin
- `GET /api/admin/dashboard` - Admin dashboard stats
- `GET /api/admin/users` - Get all users with stats
- `GET /api/admin/books` - Get all books with stats

## Database Models

### User Model
```javascript
{
  firstName: String,
  lastName: String,
  email: String (unique),
  password: String (hashed),
  role: String (user/admin),
  subscriptionStatus: String (basic/premium),
  subscriptionExpiry: Date,
  readingPreferences: [String],
  favoriteGenres: [String],
  totalBooksRead: Number,
  currentStreak: Number,
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### Book Model
```javascript
{
  title: String,
  author: String,
  isbn: String (unique),
  description: String,
  genres: [String],
  readingLevel: String,
  ageGroup: String,
  pageCount: Number,
  coverImage: String,
  audioBookUrl: String,
  rating: Number,
  reviewCount: Number,
  readCount: Number,
  isActive: Boolean,
  isPremium: Boolean,
  tags: [String],
  publishedDate: Date,
  createdAt: Date,
  updatedAt: Date
}
```

## Security Features

- **Password Hashing**: bcryptjs for secure password storage
- **JWT Authentication**: Secure token-based authentication
- **Input Validation**: Express-validator for request validation
- **CORS Protection**: Configurable cross-origin resource sharing
- **Helmet Security**: Security headers and protection
- **Rate Limiting**: API rate limiting (to be implemented)
- **Request Logging**: Morgan for HTTP request logging

## Development

### Running Tests
```bash
npm test
```

### Code Linting
```bash
npm run lint
```

### Database Seeding
```bash
npm run seed
```

## Deployment

### Production Build
```bash
npm run build
```

### Environment Setup
- Set `NODE_ENV=production`
- Use strong JWT secret
- Configure production MongoDB URI
- Set up proper CORS origins
- Configure logging and monitoring

### Docker (Optional)
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["npm", "start"]
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support and questions:
- Create an issue in the repository
- Contact the development team
- Check the API documentation

## Roadmap

### Phase 1 (Current)
- ✅ Basic API structure
- ✅ User authentication
- ✅ Book management
- ✅ Basic security

### Phase 2 (Planned)
- 📊 Advanced analytics
- 🔍 Enhanced search
- 📱 Mobile optimization
- 🔐 Advanced security

### Phase 3 (Future)
- 🤖 AI recommendations
- 🌐 GraphQL support
- 📊 Real-time features
- �� WebSocket support
