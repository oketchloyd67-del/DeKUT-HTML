# FitLife Gym Website
A responsive marketing site for FitLife Gym, Nairobi, project by the Bitcoiner's group. It covers the full member journey: discover the gym, browse classes and coaches, compare plans, and register online.
## Pages
| Page | Purpose |
| --- | --- |
| `index.html` | Home, gym highlights, BMI calculator, class previews, activity gallery |
| `classes.html` | Weekly class timetable and class overviews |
| `trainers.html` | Coach profiles and booking calls to action |
| `membership.html` | Plan comparison with monthly and yearly pricing |
| `join.html` | Registration form with validation and confirmation |
| `credits.html` | Photography sources and licences |
## Included features
- Auto-rotating hero slideshow and an auto-scrolling activity gallery on the home page
- Responsive navigation with a mobile menu
- BMI calculator with metric and imperial units
- Monthly and yearly membership pricing switch
- Join form validation, plan prefill from membership links, and inline confirmation
- Floating WhatsApp shortcut and a front-desk chat assistant with quick answers
- SVG and PNG favicons, safe-area support, reduced-motion handling, and keyboard-accessible controls
## Project structure
```text
.
├── assets
│   ├── favicon.svg
│   ├── favicon-32.png
│   ├── apple-touch-icon.png
│   └── images/photos
├── css
│   ├── style.css
│   ├── classes.css
│   ├── membership.css
│   ├── trainers.css
│   └── join.css
├── js
│   ├── main.js
│   ├── bmi.js
│   ├── pricing.js
│   ├── form-validation.js
│   └── chatbot.js
├── index.html
└── ...
```

python3 -m http.server 8000
```
Then open `http://localhost:8000`.
## Features Added

This enhanced version includes:

- **Server-side data storage**: All member, trainer, and payment data stored in JSON files
- **Admin Dashboard**: Full admin panel at `/admin.html` to manage all aspects
- **Payment Processing**: Payment system at `/payment.html` with automatic amount calculation
- **Trainer Management**: Add, view, and toggle active/inactive status for trainers
- **Member Status**: View active/inactive status of all members
- **Payment History**: View complete payment transaction history in admin panel

## API Endpoints

### Members
- `GET /api/members` - Get all members
- `GET /api/members/count` - Get member count
- `POST /api/members` - Register new member
- `PUT /api/members/:id` - Update member
- `DELETE /api/members/:id` - Delete member

### Trainers
- `GET /api/trainers` - Get all trainers
- `POST /api/trainers` - Add new trainer
- `PUT /api/trainers/:id` - Update trainer (including active/inactive status)

### Payments
- `GET /api/payments` - Get all payments
- `GET /api/payments/total` - Get total revenue
- `POST /api/payments` - Process payment

### Settings
- `GET /api/settings` - Get gym settings
- `PUT /api/settings` - Update settings

### Revenue
- `GET /api/revenue` - Get revenue statistics

## Notes

- The join form validates and submits to the server
- The chat assistant answers common questions from a local script
- WhatsApp and phone links use `+254 712 345 678`

No environment variables are required. Just run `npm start`.
