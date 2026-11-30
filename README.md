# FitLife Gym Website
A responsive marketing site for FitLife Gym, Nairobi, built for the DeKUT-HTML frontend project by the Bitcoiner's group. It covers the full member journey: discover the gym, browse classes and coaches, compare plans, and register online.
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
## Run locally
The site is plain HTML, CSS, and JavaScript with no build step. Serve the folder with any static server:
```bash
python3 -m http.server 8000
```
Then open `http://localhost:8000`.
## Notes
- The join form validates and confirms in the browser. It does not submit to a server or payment provider yet.
- The chat assistant answers common questions from a local script. Update the replies in `js/chatbot.js` when services or hours change.
- WhatsApp and phone links use `+254 712 345 678`. Replace these with the live business number before launch.
- Photography is credited on `credits.html` and is licensed through Wikimedia Commons.
## Deployment
The project can be published directly from the repository root with GitHub Pages, Netlify, Cloudflare Pages, or any static host. No environment variables or build command are required.
