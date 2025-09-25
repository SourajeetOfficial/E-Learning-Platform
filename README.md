# E-Learning Platform Backend

A comprehensive Node.js backend for an e-learning platform with course management, lesson tracking, quizzes, and progress monitoring.

## 🚀 Features

### Authentication & User Management
- User registration with email verification
- JWT-based authentication
- Role-based access control (Student, Instructor, Admin)
- Profile management with image uploads
- Password reset functionality

### Course Management
- Create, update, and delete courses
- Course publishing (draft/published status)
- Course enrollment system
- File uploads (cover images, materials)
- Course filtering and search

### Lesson System
- Multi-section lessons with rich content
- File attachments per section
- Video and link support
- Lesson ordering and management

### Quiz System
- Create quizzes for lessons
- Multiple choice questions
- Time limits and attempt restrictions
- Automatic scoring and feedback
- Attempt history tracking

### Progress Tracking
- Lesson access tracking
- Completion status monitoring
- Overall course progress calculation
- Last accessed lesson tracking

## 🛠️ Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT
- **File Storage**: Cloudinary
- **Email**: Nodemailer
- **Security**: Helmet, CORS, Rate Limiting

## 📋 Prerequisites

- Node.js (v14 or higher)
- MongoDB
- Cloudinary account
- Gmail account (for email verification)

## 🔧 Installation

1. **Clone the repository**
   ```bash
   git clone <https://github.com/SourajeetOfficial/E-Learning-Platform.git>
   cd e-learning-platform/backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Start the server**
   ```bash
   # Development
   npm run dev
   
   # Production
   npm start
   ```

## 🔐 Environment Variables

Create a `.env` file in the backend directory:

```env
# Database
MONGO_URI=mongodb://localhost:27017/elearning-platform

# JWT
JWT_SECRET=your-super-secret-jwt-key

# Server
PORT=5000
NODE_ENV=development

# CORS
CORS_ORIGIN=http://localhost:3000

# Email Configuration
EMAIL_VERIFICATION_ENABLED=true
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
FRONTEND_URL=http://localhost:3000

# Cloudinary
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Instructor Domains (comma-separated)
TEACHER_ALLOWED_DOMAINS=university.edu,company.com
```

## 📚 API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `GET /api/auth/verify/:token` - Email verification
- `POST /api/auth/resend-verification` - Resend verification email
- `POST /api/auth/refresh-token` - Refresh JWT token
- `POST /api/auth/logout` - User logout

### Course Endpoints
- `POST /api/courses/create` - Create course (Instructor)
- `GET /api/courses` - Get courses with filtering
- `GET /api/courses/:id` - Get single course
- `PUT /api/courses/:courseId` - Update course (Instructor)
- `PUT /api/courses/:courseId/status` - Update course status
- `POST /api/courses/enroll/:courseId` - Enroll in course
- `DELETE /api/courses/:courseId` - Delete course (Instructor)

### Lesson Endpoints
- `POST /api/lessons` - Create lesson (Instructor)
- `GET /api/lessons/course/:courseId` - Get lessons by course
- `GET /api/lessons/single/:lessonId` - Get single lesson
- `PUT /api/lessons/:lessonId` - Update lesson (Instructor)
- `DELETE /api/lessons/:lessonId` - Delete lesson (Instructor)

### Quiz Endpoints
- `POST /api/quizzes/create` - Create quiz (Instructor)
- `GET /api/quizzes/lesson/:lessonId` - Get quiz by lesson
- `POST /api/quizzes/submit/:quizId` - Submit quiz attempt (Student)
- `GET /api/quizzes/attempts/:quizId` - Get quiz attempts (Student)

### Progress Endpoints
- `POST /api/progress/track/:courseId/:lessonId` - Track lesson access
- `POST /api/progress/complete/:courseId/:lessonId` - Mark lesson complete
- `GET /api/progress/:courseId` - Get course progress

### User Endpoints
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile
- `POST /api/users/profile-picture` - Upload profile picture

## 🗂️ Project Structure

```
backend/
├── config/
│   ├── cloudinaryConfig.js
│   └── db.js
├── controllers/
│   ├── authController.js
│   ├── courseController.js
│   ├── lessonController.js
│   ├── progressController.js
│   ├── quizController.js
│   ├── userController.js
│   └── userProfileController.js
├── middleware/
│   ├── authMiddleware.js
│   ├── uploadMiddleware.js
│   └── validationMiddleware.js
├── models/
│   ├── courseModel.js
│   ├── lessonModel.js
│   ├── progressModel.js
│   ├── quizAttemptModel.js
│   ├── quizModel.js
│   └── userModel.js
├── routes/
│   ├── authRoutes.js
│   ├── courseRoutes.js
│   ├── lessonRoutes.js
│   ├── progressRoutes.js
│   ├── quizRoutes.js
│   ├── userProfileRoutes.js
│   └── userRoutes.js
├── utils/
│   └── cloudinaryUtils.js
├── server.js
├── package.json
└── README.md
```

## 🔒 Security Features

- JWT-based authentication
- Role-based access control
- Rate limiting (300 requests per 15 minutes)
- Helmet.js for security headers
- CORS configuration
- Input validation
- File upload restrictions
- Email verification system

## 🧪 Testing

The API can be tested using:
- Postman
- Thunder Client (VS Code extension)
- curl commands
- Any REST client

### Sample Test Flow
1. Register a new user
2. Verify email (if enabled)
3. Login to get JWT token
4. Create a course (as instructor)
5. Add lessons to the course
6. Create quizzes for lessons
7. Enroll student in course
8. Track progress and complete lessons

## 🚀 Deployment

### Environment Setup
1. Set up MongoDB database
2. Configure Cloudinary account
3. Set up email service (Gmail recommended)
4. Configure environment variables

### Production Considerations
- Use environment variables for all secrets
- Enable HTTPS
- Set up proper CORS origins
- Configure rate limiting
- Set up monitoring and logging
- Use PM2 for process management

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Contact the development team

## 🔄 Version History

- **v0.1.0** - Initial release with core features
- **v0.2.0** - Added progress tracking
- **v0.3.0** - Enhanced security and validation

---

**Built with ❤️ for education**
