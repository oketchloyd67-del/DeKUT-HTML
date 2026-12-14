const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Never expose the JSON data store (it holds member records and password hashes)
app.use('/data', (req, res) => res.status(404).json({ error: 'Not found' }));

app.use(express.static(__dirname));

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Data file paths
const getDataPath = (filename) => path.join(DATA_DIR, filename);

// Read/write helpers
const readData = (filename) => {
  try {
    const filePath = getDataPath(filename);
    if (!fs.existsSync(filePath)) return null;
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (e) {
    console.error(`Error reading ${filename}:`, e.message);
    return null;
  }
};

const writeData = (filename, data) => {
  try {
    fs.writeFileSync(getDataPath(filename), JSON.stringify(data, null, 2));
    return true;
  } catch (e) {
    console.error(`Error writing ${filename}:`, e.message);
    return false;
  }
};

// Tuma payment gateway configuration (M-Pesa STK push)
const TUMA_BASE_URL = process.env.TUMA_BASE_URL || 'https://api.tuma.co.ke';
const TUMA_API_KEY = process.env.TUMA_API_KEY || 'tuma_cfdb5a0ccc6813c0a7ecf909c963abf5e76aecfe353eac898cbb369982b0e919_1786731357';
const TUMA_EMAIL = process.env.TUMA_EMAIL || 'claimsagency254@gmail.com';
const TUMA_CALLBACK_URL =
  process.env.TUMA_CALLBACK_URL || 'https://fit-life-gym-dib1.onrender.com/api/payments/tuma/callback';

// Initialize default data if files don't exist
const initDefaultData = () => {
  if (!fs.existsSync(getDataPath('trainers.json'))) {
    writeData('trainers.json', [
      { id: 1, name: "Sarah Kimani", role: "Yoga & Mobility Coach", img: "assets/images/photos/trainer-sarah.jpg", email: "sarah@fitlifegym.co.ke", phone: "+254 712 111 111", active: true },
      { id: 2, name: "Brian Ochieng", role: "Head CrossFit & Strength Coach", img: "assets/images/photos/trainer-brian.jpg", email: "brian@fitlifegym.co.ke", phone: "+254 712 222 222", active: true },
      { id: 3, name: "Amina Hassan", role: "Boxing & HIIT Instructor", img: "assets/images/photos/trainer-amina.jpg", email: "amina@fitlifegym.co.ke", phone: "+254 712 333 333", active: true },
      { id: 4, name: "David Mwangi", role: "Spin & Endurance Specialist", img: "assets/images/photos/trainer-david.jpg", email: "david@fitlifegym.co.ke", phone: "+254 712 444 444", active: true }
    ]);
  }
  if (!fs.existsSync(getDataPath('settings.json'))) {
    writeData('settings.json', {
      gymName: "FitLife Gym",
      phone: "+254 712 345 678",
      email: "hello@fitlifegym.co.ke",
      location: "Nairobi, Kenya",
      currency: "KES",
      pricing: {
        Basic: { price: 100, features: "Full gym equipment access, Locker room & showers, 1 free fitness assessment" },
        Pro: { price: 500, features: "24/7 full gym access, Unlimited yoga, spin, boxing & CrossFit, Monthly body composition check, Custom nutrition guide" },
        Elite: { price: 900, features: "Everything in the Pro plan, 4 personal training sessions per month, Dedicated private locker, Priority class booking & guest passes" }
      }
    });
  }
};

initDefaultData();

// Authentication helpers
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const SECRET_PATH = path.join(DATA_DIR, '.session-secret');
const SESSION_SECRET = (() => {
  try {
    if (fs.existsSync(SECRET_PATH)) {
      return fs.readFileSync(SECRET_PATH, 'utf8').trim();
    }
    const secret = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(SECRET_PATH, secret, { mode: 0o600 });
    return secret;
  } catch (e) {
    console.error('Error preparing session secret:', e.message);
    return 'fitlife-development-secret';
  }
})();

const hashPassword = (password, salt) =>
  `${salt}:${crypto.scryptSync(password, salt, 64).toString('hex')}`;

const verifyPassword = (password, stored) => {
  if (typeof stored !== 'string' || stored.indexOf(':') === -1) return false;
  const [salt, hash] = stored.split(':');
  const expected = Buffer.from(hash, 'hex');
  const candidate = crypto.scryptSync(password, salt, 64);
  return expected.length === candidate.length && crypto.timingSafeEqual(expected, candidate);
};

const signToken = (memberId) => {
  const payload = Buffer.from(
    JSON.stringify({ id: memberId, exp: Date.now() + SESSION_TTL_MS })
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
};

const verifyToken = (token) => {
  if (typeof token !== 'string' || token.indexOf('.') === -1) return null;
  const [payload, signature] = token.split('.');
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const actual = Buffer.from(signature || '');
  const expectedBuf = Buffer.from(expected);
  if (actual.length !== expectedBuf.length || !crypto.timingSafeEqual(actual, expectedBuf)) {
    return null;
  }
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data || !data.id || !data.exp || data.exp < Date.now()) return null;
    return data;
  } catch (e) {
    return null;
  }
};

const getBearerToken = (req) => {
  const header = req.headers.authorization || '';
  return header.toLowerCase().indexOf('bearer ') === 0 ? header.slice(7).trim() : '';
};

// Strip credentials before sending a member to the browser
const publicMember = (member) => {
  if (!member) return null;
  const { passwordHash, ...safe } = member;
  return safe;
};

const getAuthedMember = (req) => {
  const session = verifyToken(getBearerToken(req));
  if (!session) return null;
  return getMembers().find((m) => m.id === session.id) || null;
};

// Data access functions
const getMembers = () => readData('members.json') || [];
const saveMembers = (data) => writeData('members.json', data);
const getTrainers = () => readData('trainers.json') || [];
const saveTrainers = (data) => writeData('trainers.json', data);
const getPayments = () => readData('payments.json') || [];
const savePayments = (data) => writeData('payments.json', data);
const getSettings = () => readData('settings.json') || {};
const saveSettings = (data) => writeData('settings.json', data);

const PLAN_NAMES = ['Basic', 'Pro', 'Elite'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Prices are in Kenya Shillings (KES)
const PLAN_PRICES_KES = { Basic: 100, Pro: 500, Elite: 900 };
const MIN_AMOUNT_KES = 100;
const YEARLY_DISCOUNT = 0.8;

// Amount to charge for a member's plan, in KES
const amountForMember = (member, settings) => {
  const pricing = (settings && settings.pricing) || {};
  const plan = member && member.plan;
  const configured = pricing[plan] ? parseFloat(pricing[plan].price) : NaN;
  const monthly = Math.round(Math.max(MIN_AMOUNT_KES, isFinite(configured) ? configured : PLAN_PRICES_KES[plan] || MIN_AMOUNT_KES));
  return member && member.billing === 'Yearly' ? Math.round(monthly * 12 * YEARLY_DISCOUNT) : monthly;
};

// Convert 0704168516 / +254704168516 / 254704168516 to 254704168516
const normalizePhone = (value) => {
  let digits = String(value || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.indexOf('254') === 0) digits = digits.slice(3);
  else if (digits.indexOf('0') === 0) digits = digits.slice(1);
  return /^(7|1)\d{8}$/.test(digits) ? '254' + digits : '';
};

// Tuma access token (valid for one hour, so we cache it)
let tumaToken = { value: '', expiresAt: 0 };
const getTumaToken = async () => {
  if (tumaToken.value && Date.now() < tumaToken.expiresAt) {
    return tumaToken.value;
  }
  const response = await fetch(TUMA_BASE_URL + '/auth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: TUMA_EMAIL, api_key: TUMA_API_KEY })
  });
  const data = await response.json().catch(() => ({}));
  const token = data && data.data && data.data.token;
  if (!response.ok || !token) {
    throw new Error((data && data.message) || 'Could not connect to the payment service.');
  }
  tumaToken = { value: token, expiresAt: Date.now() + 55 * 60 * 1000 };
  return token;
};

const sendStkPush = async (amount, phone, description) => {
  const token = await getTumaToken();
  const response = await fetch(TUMA_BASE_URL + '/payment/stk-push', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + token
    },
    body: JSON.stringify({
      amount: Number(amount),
      phone: phone,
      callback_url: TUMA_CALLBACK_URL,
      description: String(description || 'FitLife Gym payment').slice(0, 255)
    })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data || data.success === false) {
    throw new Error((data && data.message) || 'The payment prompt could not be sent. Please try again.');
  }
  return data.data || {};
};

const findMemberByEmail = (email) =>
  getMembers().find(
    (m) => (m.email || '').toLowerCase() === String(email || '').trim().toLowerCase()
  );

// Validate signup input and build a member record. Returns { error, status } or { member }.
const buildMember = (body, options) => {
  const fullname = String(body.fullname || '').trim();
  const email = String(body.email || '').trim();
  const phone = String(body.phone || '').trim();
  const plan = body.plan;
  const password = typeof body.password === 'string' ? body.password : '';

  if (fullname.length < 2) {
    return { error: 'Please enter your full name.' };
  }
  if (!EMAIL_PATTERN.test(email)) {
    return { error: 'Please enter a valid email address.' };
  }
  if (phone.replace(/\D/g, '').length < 7) {
    return { error: 'Please enter a valid phone number.' };
  }
  if (!PLAN_NAMES.includes(plan)) {
    return { error: 'Please choose a membership plan.' };
  }
  if (options.requirePassword && password.length < 8) {
    return { error: 'Password must be at least 8 characters.' };
  }
  if (findMemberByEmail(email)) {
    return { error: 'An account with that email already exists. Please log in instead.', status: 409 };
  }

  const member = {
    id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
    fullname,
    email,
    phone,
    plan,
    billing: body.billing === 'Yearly' ? 'Yearly' : 'Monthly',
    goal: body.goal || '',
    active: true,
    registeredAt: new Date().toISOString()
  };
  if (password) {
    member.passwordHash = hashPassword(password, crypto.randomBytes(16).toString('hex'));
  }
  return { member };
};

// API Routes

// Members
app.get('/api/members', (req, res) => {
  res.json(getMembers().map(publicMember));
});

app.get('/api/members/count', (req, res) => {
  res.json({ count: getMembers().length });
});

app.post('/api/members', (req, res) => {
  const result = buildMember(req.body, { requirePassword: false });
  if (result.error) {
    return res.status(result.status || 400).json({ error: result.error });
  }
  const members = getMembers();
  members.push(result.member);
  if (saveMembers(members)) {
    res.json({ success: true, member: publicMember(result.member) });
  } else {
    res.status(500).json({ error: 'Failed to save member' });
  }
});

app.put('/api/members/:id', (req, res) => {
  const members = getMembers();
  const index = members.findIndex(m => m.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Member not found' });
  const updates = { ...req.body };
  delete updates.passwordHash;
  delete updates.id;
  if (typeof updates.password === 'string' && updates.password.length >= 8) {
    updates.passwordHash = hashPassword(
      updates.password,
      crypto.randomBytes(16).toString('hex')
    );
  }
  delete updates.password;
  members[index] = { ...members[index], ...updates };
  if (saveMembers(members)) {
    res.json({ success: true, member: publicMember(members[index]) });
  } else {
    res.status(500).json({ error: 'Failed to update member' });
  }
});

app.delete('/api/members/:id', (req, res) => {
  const members = getMembers();
  const filtered = members.filter(m => m.id !== req.params.id);
  if (saveMembers(filtered)) {
    res.json({ success: true });
  } else {
    res.status(500).json({ error: 'Failed to delete member' });
  }
});

// Remove every member record (used by the admin "Clear All" button)
app.delete('/api/members', (req, res) => {
  if (saveMembers([])) {
    res.json({ success: true });
  } else {
    res.status(500).json({ error: 'Failed to clear members' });
  }
});

// Auth
app.post('/api/auth/register', (req, res) => {
  const result = buildMember(req.body, { requirePassword: true });
  if (result.error) {
    return res.status(result.status || 400).json({ error: result.error });
  }
  const members = getMembers();
  members.push(result.member);
  if (!saveMembers(members)) {
    return res.status(500).json({ error: 'Failed to save member' });
  }
  res.json({
    success: true,
    token: signToken(result.member.id),
    member: publicMember(result.member)
  });
});

app.post('/api/auth/login', (req, res) => {
  const email = String(req.body.email || '').trim();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!email || !password) {
    return res.status(400).json({ error: 'Please enter your email and password.' });
  }
  const member = findMemberByEmail(email);
  if (!member || !verifyPassword(password, member.passwordHash)) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }
  res.json({ success: true, token: signToken(member.id), member: publicMember(member) });
});

app.get('/api/auth/me', (req, res) => {
  const member = getAuthedMember(req);
  if (!member) {
    return res.status(401).json({ error: 'Not signed in' });
  }
  const payments = getPayments().filter((p) => p.memberId === member.id);
  res.json({ success: true, member: publicMember(member), payments });
});

app.post('/api/auth/logout', (req, res) => {
  res.json({ success: true });
});

// Trainers
app.get('/api/trainers', (req, res) => {
  res.json(getTrainers());
});

app.post('/api/trainers', (req, res) => {
  const trainers = getTrainers();
  const newTrainer = {
    id: trainers.length > 0 ? Math.max(...trainers.map(t => t.id)) + 1 : 1,
    name: req.body.name,
    role: req.body.role,
    img: req.body.img || 'assets/images/photos/trainer-default.jpg',
    email: req.body.email,
    phone: req.body.phone || '',
    active: true
  };
  trainers.push(newTrainer);
  if (saveTrainers(trainers)) {
    res.json({ success: true, trainer: newTrainer });
  } else {
    res.status(500).json({ error: 'Failed to save trainer' });
  }
});

app.put('/api/trainers/:id', (req, res) => {
  const trainers = getTrainers();
  const index = trainers.findIndex(t => t.id === parseInt(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'Trainer not found' });
  trainers[index] = { ...trainers[index], ...req.body };
  if (saveTrainers(trainers)) {
    res.json({ success: true, trainer: trainers[index] });
  } else {
    res.status(500).json({ error: 'Failed to update trainer' });
  }
});

// Payments
app.get('/api/payments', (req, res) => {
  res.json(getPayments());
});

app.get('/api/payments/total', (req, res) => {
  const payments = getPayments();
  const total = payments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
  res.json({ total: total.toFixed(2) });
});

app.post('/api/payments', (req, res) => {
  const payments = getPayments();
  const memberId = req.body.memberId;
  const members = getMembers();
  const member = members.find(m => m.id === memberId);

  if (!member) {
    return res.status(404).json({ error: 'Member not found. Please register first.' });
  }

  const amount = amountForMember(member, getSettings());

  const newPayment = {
    id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
    memberId: member.id,
    memberName: member.fullname,
    memberEmail: member.email,
    plan: member.plan,
    billing: member.billing,
    amount: amount.toFixed(2),
    currency: 'KES',
    status: 'completed',
    paymentMethod: req.body.paymentMethod || 'manual',
    paidAt: new Date().toISOString()
  };

  payments.push(newPayment);
  if (savePayments(payments)) {
    res.json({ success: true, payment: newPayment });
  } else {
    res.status(500).json({ error: 'Failed to save payment' });
  }
});

// Send an M-Pesa STK push to the member's phone and record a pending payment
app.post('/api/payments/stk-push', async (req, res) => {
  const members = getMembers();
  const member = members.find((m) => m.id === req.body.memberId);
  if (!member) {
    return res.status(404).json({ error: 'Member not found. Please register first.' });
  }

  const phone = normalizePhone(req.body.phone || member.phone);
  if (!phone) {
    return res.status(400).json({ error: 'Enter a valid Safaricom number, for example 0704168516.' });
  }

  const amount = amountForMember(member, getSettings());
  const payments = getPayments();
  const payment = {
    id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
    memberId: member.id,
    memberName: member.fullname,
    memberEmail: member.email,
    plan: member.plan,
    billing: member.billing,
    amount: amount.toFixed(2),
    currency: 'KES',
    phone: phone,
    paymentMethod: 'mpesa',
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  try {
    const result = await sendStkPush(
      amount,
      phone,
      'FitLife Gym ' + member.plan + ' ' + member.billing.toLowerCase() + ' membership'
    );
    payment.merchantRequestId = result.merchant_request_id || '';
    payment.checkoutRequestId = result.checkout_request_id || '';
    payment.status = 'pending';
    payments.push(payment);
    savePayments(payments);
    res.json({
      success: true,
      message: result.customer_message || 'Check your phone and enter your M-Pesa PIN.',
      payment: payment
    });
  } catch (e) {
    console.error('STK push failed:', e.message);
    res.status(502).json({ error: e.message || 'Could not send the payment prompt. Please try again.' });
  }
});

// Tuma sends the payment result here after the member enters their PIN
app.post('/api/payments/tuma/callback', (req, res) => {
  const body = req.body || {};
  const checkoutId = body.checkout_request_id || body.checkoutRequestId || '';
  const merchantId = body.merchant_request_id || body.merchantRequestId || '';
  const payments = getPayments();
  const payment = payments.find(
    (p) =>
      (checkoutId && p.checkoutRequestId === checkoutId) ||
      (merchantId && p.merchantRequestId === merchantId)
  );

  if (!payment) {
    return res.json({ success: true, message: 'No matching payment' });
  }

  const code = Number(body.result_code);
  const status = String(body.status || '').toLowerCase();
  if (code === 0 || status === 'completed') {
    payment.status = 'completed';
    payment.mpesaReceipt = body.mpesa_receipt_number || '';
    payment.paidAt = new Date().toISOString();
  } else {
    payment.status = 'failed';
    payment.failureReason = body.failure_reason || body.result_desc || 'Payment was not completed.';
  }
  payment.resultCode = Number.isFinite(code) ? code : null;
  savePayments(payments);
  res.json({ success: true, message: 'Callback received' });
});

// The payment page polls this while the member completes the prompt on their phone
app.get('/api/payments/status/:id', (req, res) => {
  const payment = getPayments().find((p) => p.id === req.params.id);
  if (!payment) {
    return res.status(404).json({ error: 'Payment not found' });
  }
  res.json({
    id: payment.id,
    status: payment.status,
    amount: payment.amount,
    currency: payment.currency || 'KES',
    plan: payment.plan,
    billing: payment.billing,
    mpesaReceipt: payment.mpesaReceipt || '',
    failureReason: payment.failureReason || '',
    paidAt: payment.paidAt || ''
  });
});

// Settings
app.get('/api/settings', (req, res) => {
  res.json(getSettings());
});

app.put('/api/settings', (req, res) => {
  const settings = getSettings();
  const updated = { ...settings, ...req.body };
  if (saveSettings(updated)) {
    res.json({ success: true, settings: updated });
  } else {
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

// Revenue calculation
app.get('/api/revenue', (req, res) => {
  const members = getMembers();
  const payments = getPayments();
  const settings = getSettings();

  let monthlyRevenue = 0;
  members.forEach(m => {
    if (m.active) {
      const prices = settings?.pricing || { Basic: 100, Pro: 500, Elite: 900 };
      const price = prices[m.plan]?.price || 0;
      monthlyRevenue += price;
    }
  });

  const totalPayments = payments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);

  res.json({
    monthlyRevenue: monthlyRevenue.toFixed(2),
    totalPayments: totalPayments.toFixed(2),
    activeMembers: members.filter(m => m.active).length
  });
});

// Start server
const server = app.listen(PORT, () => {
  console.log(`FitLife Gym server running on http://localhost:${PORT}`);
  console.log('Data files stored in /data directory');
});

// Export for testing
module.exports = app;
