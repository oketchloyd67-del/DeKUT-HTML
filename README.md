# FitLife Gym Website
A responsive marketing site for FitLife Gym, Nairobi, project by the Bitcoiner's group. It covers the full member journey: discover the gym, browse classes and coaches, compare plans, and register online.
## Pages
| Page | Purpose |
| --- | --- |
| `index.html` | Home, gym highlights, BMI calculator, class previews, activity gallery |
| `classes.html` | Weekly class timetable and class overviews |
| `trainers.html` | Coach profiles and booking calls to action |
| `membership.html` | Plan comparison with monthly and yearly pricing |
| `join.html` | Registration (signup) form with validation and account creation |
| `login.html` | Member login for existing accounts |
| `account.html` | Member dashboard: plan, status, billing, and payment history |
| `payment.html` | Membership payment for a registered member |
| `admin.html` | Admin dashboard for members, trainers, payments, and settings |
| `credits.html` | Photography sources and licences |
## Included features
- Auto-rotating hero slideshow and an auto-scrolling activity gallery on the home page
- Responsive navigation with a mobile menu
- BMI calculator with metric and imperial units
- Monthly and yearly membership pricing switch
- Member accounts: signup with a password, login, logout, and a member dashboard
- Join form validation, plan prefill from membership links, and inline confirmation
- Hashed passwords with signed session tokens, and a protected member account page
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
│   ├── auth.js
│   ├── login.js
│   ├── account.js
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

### Auth
- `POST /api/auth/register` - Create an account (returns a session token)
- `POST /api/auth/login` - Log in and receive a session token
- `GET /api/auth/me` - Current member and their payments (requires `Authorization: Bearer <token>`)
- `POST /api/auth/logout` - End the client session

### Members
- `GET /api/members` - Get all members
- `DELETE /api/members` - Remove all member records (admin "Clear All")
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
- `POST /api/payments` - Record a manual payment
- `POST /api/payments/stk-push` - Send an M-Pesa STK push to the member's phone (Tuma)
- `GET /api/payments/status/:id` - Check the status of an M-Pesa payment
- `POST /api/payments/tuma/callback` - Tuma payment result callback

### Settings
- `GET /api/settings` - Get gym settings
- `PUT /api/settings` - Update settings

### Revenue
- `GET /api/revenue` - Get revenue statistics

## Notes

- The join form creates a member account, then sends the member to their account page to pay
- Payment amounts come from the plan pricing in settings and are charged in Kenya Shillings (yearly billing is 20% off)
- M-Pesa STK push uses Tuma. Set `TUMA_API_KEY`, `TUMA_EMAIL`, and `TUMA_CALLBACK_URL` in the environment to override the built-in defaults
- `data/` is never served over HTTP, so member records and password hashes stay private
- The chat assistant answers common questions from a local script
- WhatsApp and phone links use `+254 712 345 678`

## Deployment

The Express server can host the whole site (`npm start`), or the pages can be
served statically (Vercel, GitHub Pages) while the API runs on Render. `js/config.js`
switches the API host automatically: pages served by the Node server or from
`localhost` use `/api`, every other host calls the deployed backend at
`https://fit-life-gym-dib1.onrender.com/api`. Change `BACKEND_ORIGIN` there if the
backend moves.

The server needs no configuration; Render supplies `PORT` itself. CORS is open
because the front end and API can live on different domains. Keep in mind that
`data/` is written to disk, so the backend needs a persistent disk (or a real
database) or member accounts will be lost whenever the service restarts.
