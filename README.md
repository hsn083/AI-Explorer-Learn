# AI Explorer LMS

**A Complete Learning Management System & Affiliate Platform**

AI Explorer is a modern, full-featured Learning Management System (LMS) designed to provide online courses, digital learning, student management, instructor management, manual payment verification, affiliate commissions, and wallet/withdrawal functionality.

---

## 1. Project Overview

AI Explorer LMS provides a centralized platform where students can discover courses, purchase learning packages, access lessons, track their progress, and earn affiliate commissions by referring new students.

The platform includes separate dashboards for students, instructors, administrators, and super administrators.

## 2. Technology Stack

The project uses the following technologies:

| Technology | Purpose |
|---|---|
| Next.js | Frontend and backend framework |
| React.js | User interface |
| TypeScript | Type safety |
| Tailwind CSS | Styling and responsive design |
| Node.js | Server-side runtime |
| MongoDB | Database |
| Mongoose | Database modeling |
| YouTube Unlisted | Course lesson video hosting |
| Cloudinary | Image and payment screenshot uploads |
| Vercel | Deployment and hosting |

## 3. Main Features

### Public Website
- Professional homepage
- Responsive navigation
- Course marketplace
- Course details pages
- Packages and pricing
- Instructor information
- Student registration and login
- Contact and informational pages
- Responsive mobile and desktop layouts

### Student Dashboard
- Student profile management
- My Courses
- My Packages
- Course learning player
- Lesson and module navigation
- Learning progress tracking
- Quiz attempts
- Assignment submissions
- Certificates
- Order and payment history
- Wallet and affiliate earnings
- Withdrawal requests
- Referral links and referral codes

### Course Management
- Create and manage courses
- Course categories
- Course descriptions and pricing
- Course thumbnails
- Multiple modules per course
- Multiple lessons per module
- YouTube video URLs for individual lessons
- PDF and downloadable resources
- Lesson descriptions and learning materials
- Course publishing and visibility controls

### Package Management
- Create and manage learning packages
- Package pricing and descriptions
- Add multiple courses to packages
- Package purchase workflow
- Student package access management

### Instructor Portal
- Instructor accounts
- Instructor profile management
- Assigned courses
- Course and lesson management according to permissions
- Instructor dashboard

### Admin Dashboard
- Dashboard statistics
- Course management
- Category management
- Package management
- Lesson management
- Student management
- Instructor management
- Order management
- Payment verification
- Affiliate management
- Commission management
- Wallet management
- Withdrawal management
- Reports
- Account and security settings

### Payment System
The platform supports manual payment verification.

Payment workflow:

1. Student selects a course or package.
2. Student proceeds to purchase.
3. Payment instructions are displayed.
4. Student makes payment using an available payment method.
5. Student submits transaction details and/or payment screenshot.
6. Admin reviews the payment.
7. Admin approves or rejects the payment.
8. Approved purchases grant the relevant course or package access.

Supported payment methods depend on administrator configuration, such as JazzCash, Easypaisa, and bank transfer.

### Affiliate System
- Unique referral codes
- Referral links
- Referral attribution
- Affiliate commission generation
- Commission approval and rejection
- Affiliate earnings tracking
- Referral history

**Commission Distribution:**
- 60% of generated affiliate commission goes to the referring student.
- 40% goes to the AI Explorer platform.

Only the approved student share is credited to the student's payable wallet balance.

### Wallet & Withdrawals
- Available balance
- Pending commissions
- Total earnings
- Total withdrawn
- Wallet transaction history
- Withdrawal requests
- Payment account details
- Admin withdrawal approval
- Payment status tracking

## 4. Authentication & User Roles

The platform supports role-based access control.

| Role | Access |
|---|---|
| STUDENT | Student dashboard and purchased learning content |
| INSTRUCTOR | Instructor portal and assigned courses |
| ADMIN | Administrative management |
| SUPER_ADMIN | Highest-level administrative access |

Student and admin authentication sessions are separated.

- Student login: `/login`
- Student registration: `/register`
- Student dashboard: `/student`
- Admin login: `/admin/login`
- Admin dashboard: `/admin`

Authentication must be validated server-side. Protected pages and APIs must enforce the appropriate permissions.

## 5. Course Learning Workflow

The course structure follows:

```text
Course
 ├── Module 1
 │    ├── Lesson 1
 │    │    ├── YouTube Video
 │    │    ├── Description
 │    │    └── Resources
 │    └── Lesson 2
 │
 ├── Module 2
 │    ├── Lesson 1
 │    └── Lesson 2
 │
 └── Module 3
      └── Lessons
```

Students can access authorized courses, watch lessons, download available resources, and track their learning progress.

Course video hosting currently uses YouTube Unlisted URLs. Unlisted videos are not fully protected from sharing.

## 6. File Upload System

Cloudinary is used for image uploads, including:

- Payment screenshots
- Student profile images
- Instructor images
- Course thumbnails
- Package images
- Other supported website images

Videos are hosted separately through YouTube rather than uploaded to Cloudinary.

Cloudinary credentials must remain on the server and must never be exposed in frontend code.

## 7. Responsive Design

The website is designed to support:

- Mobile phones
- Tablets
- Laptops
- Desktop monitors

Responsive layouts include:
- Mobile navigation
- Responsive course and package cards
- Mobile-friendly dashboards
- Responsive forms
- Responsive video players
- Mobile-friendly tables and modals

Course and package cards should display two cards per row on suitable mobile screen sizes.

## 8. Installation & Setup

### Requirements

- Node.js
- npm
- MongoDB database
- Cloudinary account
- Git

### Clone Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd YOUR_PROJECT_FOLDER
```

### Install Dependencies

```bash
npm install
```

### Environment Variables

Create a `.env.local` file in the project root.

Example configuration:

```env
MONGODB_URI=your_mongodb_connection_string

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Add any additional environment variables required by the existing application.

**Security:** Never commit `.env.local` or expose database credentials, API secrets, authentication secrets, or private configuration.

### Start Development Server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

### Production Build

```bash
npm run build
```

### Start Production Server

```bash
npm run start
```

## 9. Deployment

The application can be deployed using Vercel.

General deployment steps:

1. Push the project to GitHub.
2. Import the repository into Vercel.
3. Configure the required environment variables.
4. Connect the production MongoDB database.
5. Configure Cloudinary credentials.
6. Deploy the application.
7. Test authentication, payments, course access, and dashboards.

## 10. Security & Data Protection

Important security practices:

- Server-side authentication and authorization.
- Role-based access restrictions.
- Secure HTTP-only authentication cookies.
- Separate student and admin sessions.
- Server-side payment verification.
- Server-side course entitlement checks.
- Input validation and sanitization.
- Secure image upload validation.
- Protected administrative APIs.
- Environment variables for private credentials.
- Duplicate commission and payment prevention.
- Safe handling of financial and wallet transactions.

## 11. Project Maintenance

Before making changes:

1. Review the existing implementation.
2. Preserve existing database records.
3. Avoid unnecessary database schema changes.
4. Test student and admin authentication separately.
5. Test purchase and payment approval workflows.
6. Verify course access after approval.
7. Test affiliate commissions and withdrawals.
8. Test responsive layouts.
9. Run the production build.

## 12. Important Notes

- Do not expose administrator credentials.
- Do not store video files directly in MongoDB.
- Do not expose Cloudinary API secrets.
- Do not grant course access before payment approval.
- Do not credit unapproved affiliate commissions.
- Do not modify historical financial records without a proper migration and audit process.
- Keep student and admin sessions independent.

---

**Project:** AI Explorer LMS  
**Type:** Learning Management System & Affiliate Platform  
**Framework:** Next.js  
**Database:** MongoDB  
**Status:** Project documentation

#   A I - E x p l o r e r - L e a r n  
 