# AI Explorer LMS - Complete Learning Management System & Affiliate Platform 🎓

A professional full-stack Learning Management System (LMS) and Affiliate Marketing Platform built with Next.js, React, TypeScript, TailwindCSS, MongoDB, and modern web technologies.

AI Explorer LMS provides a complete online learning experience with course management, student accounts, instructor portals, learning packages, manual payment verification, affiliate commissions, digital wallets, withdrawal management, and a powerful admin dashboard.

The platform is designed to help students learn new skills, access premium educational content, track their learning progress, and earn affiliate commissions by referring new students.

---

# 🚀 Features

## 🎓 Student Features

### Student Dashboard

Students get a dedicated dashboard to manage their learning activities.

- Personalized student dashboard
- Profile management
- My Courses
- My Packages
- Course progress tracking
- Learning history
- Order and purchase history
- Payment status tracking
- Wallet overview
- Affiliate earnings
- Referral management
- Withdrawal history
- Mobile-friendly dashboard

---

# 📚 Course Management System

A complete course management and learning platform.

### Course Features

- Browse available courses
- Course categories
- Course descriptions
- Course pricing
- Course thumbnails
- Course details pages
- Course modules and sections
- Multiple lessons per module
- Course publishing and unpublishing
- Course access management
- Course enrollment system

### Course Structure

Each course supports multiple modules, and each module can contain multiple lessons.

```text
Course
│
├── Module 1
│   ├── Lesson 1
│   ├── Lesson 2
│   └── Lesson 3
│
├── Module 2
│   ├── Lesson 1
│   └── Lesson 2
│
└── Module 3
    ├── Lesson 1
    └── Lesson 2
```

---

# 🎬 Video Learning System

Students can watch course lessons directly through the learning platform.

Features:

- YouTube Unlisted video integration
- Individual video for each lesson
- YouTube URL support
- Responsive video player
- Lesson navigation
- Previous and next lesson
- Learning progress tracking
- Resume learning functionality
- Lesson descriptions
- Downloadable learning resources

### Learning Resources

Each lesson can include:

- PDF files
- Notes
- Documents
- Downloadable attachments
- External learning links
- Additional learning materials

---

# 📦 Packages System

A flexible learning package management system.

Students can:

- Browse available packages
- View package details
- Compare package pricing
- Purchase learning packages
- Access included courses
- View purchased packages in their dashboard

Admin can:

- Create packages
- Edit packages
- Delete packages
- Manage package pricing
- Add multiple courses to packages
- Manage package visibility

---

# 💳 Purchase & Payment System

A complete manual payment verification workflow.

### Purchase Process

1. Student selects a course or package.
2. If not registered, the student is redirected to registration.
3. After registration or login, the purchase process continues.
4. Student views available payment instructions.
5. Student makes payment using an available payment method.
6. Student submits transaction details and/or payment screenshot.
7. Order is submitted for admin verification.
8. Admin approves or rejects the payment.
9. Approved purchases automatically grant the relevant course or package access.

### Supported Payment Methods

```text
JazzCash
EasyPaisa
Bank Transfer
```

Payment methods and their details depend on administrator configuration.

### Payment Features

- Manual payment verification
- Payment transaction ID
- Payment screenshot submission
- Payment history
- Pending payment status
- Approved payment status
- Rejected payment status
- Admin payment verification
- Purchase access management

---

# 👤 User Authentication System

Separate authentication systems for students and administrators.

### Student Authentication

- Student registration
- Student login
- Secure logout
- Protected student dashboard
- Student profile management
- Role-based authorization

### Admin Authentication

- Separate admin login
- Protected admin dashboard
- Secure admin sessions
- Admin account security
- Administrative access control

### Authentication Routes

```text
/login
/register
/student

/admin/login
/admin
```

Student and admin sessions are maintained independently using secure authentication cookies.

---

# 💰 Affiliate Marketing System

A built-in affiliate system that allows students to earn commissions by referring new customers.

### Affiliate Features

- Unique referral codes
- Personal referral links
- Referral tracking
- Referral attribution
- Affiliate commission generation
- Commission approval system
- Commission rejection system
- Referral history
- Affiliate earnings tracking

### Commission Distribution

The affiliate commission is distributed between the referring student and the AI Explorer platform.

```text
Generated Affiliate Commission
          |
          |----------------------|
          |                      |
       60% Student            40% Platform
          |                      |
      Student Wallet         Platform Earnings
```

- 60% of generated affiliate commission goes to the referring student.
- 40% goes to the AI Explorer platform.
- Only approved student commissions become available wallet balance.
- Commission calculations are handled server-side.

---

# 💳 Student Wallet System

Every student has a dedicated wallet to track affiliate earnings.

### Wallet Features

- Available balance
- Pending commissions
- Total earnings
- Total withdrawn
- Wallet transaction history
- Commission history
- Withdrawal history
- Balance tracking

### Wallet Calculations

```text
Available Balance =
Approved Commissions
- Pending Withdrawal Reservations
- Paid Withdrawals
```

Only successfully paid withdrawals are counted as total withdrawn.

---

# 🏦 Withdrawal Management

Students can request withdrawals from their available affiliate balance.

### Student Features

- Submit withdrawal requests
- Enter withdrawal amount
- Select payment method
- Add account holder name
- Add payment account details
- View withdrawal status
- Track withdrawal history

### Admin Features

- View withdrawal requests
- Approve withdrawal requests
- Reject withdrawal requests
- Mark withdrawals as paid
- Add transaction references
- Manage withdrawal history

---

# 👨‍🏫 Instructor Management System

A dedicated instructor management system.

Features:

- Instructor accounts
- Instructor profiles
- Instructor dashboard
- Assigned courses
- Course management permissions
- Lesson management permissions
- Instructor account management
- Admin-controlled instructor access

---

# 🛠️ Admin Dashboard

A complete administrative management system.

## Dashboard Overview

Admin can monitor:

- Total students
- Total courses
- Total packages
- Total orders
- Total payments
- Total revenue
- Affiliate commissions
- Platform earnings
- Pending withdrawals
- Overall platform activity

---

# 📚 Course Management

Admin can:

- Create courses
- Edit courses
- Delete courses
- Manage course descriptions
- Upload course thumbnails
- Manage course pricing
- Publish and unpublish courses
- Manage course categories
- View course information

---

# 📂 Category Management

Admin can:

- Create categories
- Edit categories
- Delete categories
- Manage category names
- Manage category descriptions
- Organize courses

---

# 🎬 Lesson Management

Admin can:

- Create modules
- Edit modules
- Delete modules
- Create lessons
- Edit lessons
- Delete lessons
- Add YouTube video URLs
- Add lesson descriptions
- Attach PDF resources
- Add downloadable files
- Manage lesson order
- Organize course curriculum

---

# 📦 Package Management

Admin can:

- Create packages
- Edit packages
- Delete packages
- Set package pricing
- Add courses to packages
- Manage package descriptions
- Manage package availability

---

# 👥 Student Management

Admin can:

- View all students
- View student profiles
- Manage student accounts
- View student enrollments
- View student purchases
- View student payment history
- Manage student access

---

# 👨‍🏫 Instructor Management

Admin can:

- Add instructors
- Edit instructor profiles
- Manage instructor accounts
- Assign courses
- Manage instructor access
- Activate or deactivate instructors

---

# 🛒 Order Management

Admin can:

- View course orders
- View package orders
- View customer information
- View order details
- Track order status
- Manage purchase records
- Review pending purchases

---

# 💰 Payment Management

Admin can:

- View payment submissions
- Preview payment screenshots
- Verify transaction IDs
- Approve payments
- Reject payments
- Review payment history
- Manage payment records

---

# 🤝 Affiliate Management

Admin can:

- View affiliates
- Track referrals
- View generated commissions
- Approve commissions
- Reject commissions
- Monitor platform earnings
- Manage affiliate records

---

# 💳 Wallet & Withdrawal Management

Admin can:

- View student wallets
- Monitor wallet balances
- View wallet transactions
- Review withdrawal requests
- Approve withdrawals
- Reject withdrawals
- Mark payments as completed
- View withdrawal history

---

# 🔄 Data Reset System

The admin dashboard includes a controlled data reset feature.

Features:

- Individual data category selection
- Checkbox-based data selection
- Select All and Deselect All
- Student data reset
- Enrollment and learning progress reset
- Orders and payments reset
- Affiliate and wallet data reset
- Withdrawal history reset
- Confirmation before deletion
- Protected administrative and course data

Only explicitly selected data categories should be reset.

---

# ☁️ Cloudinary Image Upload System

Cloudinary is used for image storage and management.

Supported uploads include:

- Student profile images
- Instructor images
- Course thumbnails
- Package images
- Payment screenshots
- Other supported website images

Features:

- Image upload integration
- Image optimization
- Secure server-side upload handling
- Image URL storage
- Payment proof preview

Course videos are hosted separately through YouTube.

---

# 🇵🇰 Pakistan Specific Features

Designed to support Pakistani students and payment methods.

- PKR currency support
- JazzCash payments
- EasyPaisa payments
- Bank transfer support
- WhatsApp-based purchase communication
- Pakistan-friendly payment workflow

---

# 📱 Responsive Design

AI Explorer LMS is designed for multiple screen sizes.

Supported devices:

```text
Mobile Phones
Tablets
Laptops
Desktop Computers
```

Responsive features:

- Mobile-friendly navigation
- Responsive course cards
- Responsive package cards
- Two-column course and package grids on suitable mobile screens
- Mobile-friendly student dashboard
- Responsive admin dashboard
- Responsive video player
- Mobile-friendly forms
- Responsive tables and modals

---

# 🔐 Authentication & Security

Security features include:

- Secure authentication
- HTTP-only cookies
- Independent student and admin sessions
- Role-based access control
- Protected routes
- Server-side authorization
- Protected admin APIs
- Input validation
- Secure payment verification
- Server-side purchase validation
- Course access verification
- Secure Cloudinary integration
- Environment variable protection
- Duplicate payment and commission prevention

---

# 🛠️ Tech Stack

## Frontend

- Next.js
- React.js
- TypeScript
- TailwindCSS
- Lucide Icons

## Backend

- Next.js API Routes
- Node.js

## Database

- MongoDB
- Mongoose

## Authentication

- JWT-based authentication (where implemented)
- Secure HTTP-only Cookies
- Role-Based Access Control

## Video Hosting

- YouTube Unlisted Videos

## Image Storage

- Cloudinary

## Deployment

- GitHub
- Vercel

---

# 📦 Installation

## Requirements

- Node.js
- npm
- MongoDB
- Cloudinary Account
- Git

## Clone Repository

```bash
git clone https://github.com/hsn083/AI-Explorer-Learn.git
```

---

## Enter Project Folder

```bash
cd AI-Explorer-Learn
```

---

## Install Dependencies

```bash
npm install
```

---

## 🔧 Environment Variables

Create a `.env.local` file in the project root.

Example configuration:

```env
# MongoDB Configuration
MONGODB_URI=your_mongodb_connection_string

# Authentication
JWT_SECRET=your_jwt_secret_key

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# Application URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Add any additional environment variables required by the actual application.

For production, set `NEXT_PUBLIC_APP_URL=https://www.aiexploreracademy.online` in your hosting provider. The Google Search Console verification meta tag is preconfigured; `GOOGLE_SITE_VERIFICATION` or the homepage Google verification code in Admin Settings can override its token. The production sitemap is available at `https://www.aiexploreracademy.online/sitemap.xml`.

**Important:** Never upload `.env.local` or private API credentials to GitHub.

---

# ▶️ Run Development Server

```bash
npm run dev
```

Open your browser:

```text
http://localhost:3000
```

---

# 🏗️ Production Build

```bash
npm run build
```

---

# 🚀 Start Production Server

```bash
npm run start
```

---

# 📁 Project Structure

The exact folder structure may vary depending on the current implementation.

```text
AI-Explorer-Learn/
│
├── public/
│   ├── images/
│   ├── logo.png
│   └── hero.png
│
├── src/
│   │
│   ├── app/
│   │   ├── admin/
│   │   │   ├── login/
│   │   │   ├── courses/
│   │   │   ├── categories/
│   │   │   ├── packages/
│   │   │   ├── lessons/
│   │   │   ├── students/
│   │   │   ├── instructors/
│   │   │   ├── orders/
│   │   │   ├── payments/
│   │   │   ├── affiliates/
│   │   │   ├── commissions/
│   │   │   ├── wallets/
│   │   │   └── withdrawals/
│   │   │
│   │   ├── student/
│   │   ├── instructor/
│   │   ├── courses/
│   │   ├── packages/
│   │   ├── login/
│   │   ├── register/
│   │   └── api/
│   │
│   ├── components/
│   ├── models/
│   ├── lib/
│   ├── utils/
│   └── styles/
│
├── .env.local
├── .gitignore
├── package.json
├── next.config.ts
├── tsconfig.json
└── README.md
```

---

# 🌐 Main Website Pages

## Public Pages

```text
/
/courses
/courses/[slug]
/packages
/packages/[slug]
/login
/register
```

## Student Pages

```text
/student
/student/courses
/student/packages
/student/orders
/student/wallet
/student/withdrawals
/student/affiliate
/student/profile
```

## Instructor Pages

```text
/instructor
/instructor/courses
/instructor/profile
```

## Admin Pages

```text
/admin
/admin/login
/admin/courses
/admin/categories
/admin/packages
/admin/lessons
/admin/students
/admin/instructors
/admin/orders
/admin/payments
/admin/affiliates
/admin/commissions
/admin/wallets
/admin/withdrawals
/admin/reports
/admin/security
```

---

# 🚀 Deployment

## Deploy on Vercel

1. Push the project to GitHub.
2. Import the repository into Vercel.
3. Configure environment variables.
4. Connect MongoDB.
5. Configure Cloudinary credentials.
6. Deploy the project.
7. Test student and admin authentication.
8. Test course purchases and payment verification.
9. Test course access and affiliate workflows.

---

# 📝 Available Scripts

Development:

```bash
npm run dev
```

Production Build:

```bash
npm run build
```

Production Server:

```bash
npm run start
```

Code Checking (if configured):

```bash
npm run lint
```

---

# 📌 Important Notes

- Student and admin authentication sessions are independent.
- Course access is granted only after successful payment approval.
- Course videos currently use YouTube Unlisted URLs.
- Cloudinary is used for images, not course video hosting.
- Affiliate commissions follow the 60/40 distribution model.
- Only approved student commissions become available wallet balance.
- Financial records should be preserved during data cleanup.
- Never expose private environment variables.
- Admin APIs must enforce server-side authorization.

---

# 📄 License

This project is developed for AI Explorer.

2026. All rights reserved.

---

## 👨‍💻 Created By

Designed and Developed by Hassan Ahmad

---

**AI Explorer LMS**

Learn Skills. Build Your Future. Earn Through Learning.

Built with ❤️ using Next.js, React, TypeScript, MongoDB, and modern web technologies.
