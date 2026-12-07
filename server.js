const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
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
      pricing: {
        Basic: { price: 30, features: "Full gym equipment access, Locker room & showers, 1 free fitness assessment" },
        Pro: { price: 55, features: "24/7 full gym access, Unlimited yoga, spin, boxing & CrossFit, Monthly body composition check, Custom nutrition guide" },
        Elite: { price: 90, features: "Everything in the Pro plan, 4 personal training sessions per month, Dedicated private locker, Priority class booking & guest passes" }
      }
    });
  }
};

initDefaultData();

// Data access functions
const getMembers = () => readData('members.json') || [];
const saveMembers = (data) => writeData('members.json', data);
const getTrainers = () => readData('trainers.json') || [];
const saveTrainers = (data) => writeData('trainers.json', data);
const getPayments = () => readData('payments.json') || [];
const savePayments = (data) => writeData('payments.json', data);
const getSettings = () => readData('settings.json') || {};
const saveSettings = (data) => writeData('settings.json', data);

// API Routes

// Members
app.get('/api/members', (req, res) => {
  res.json(getMembers());
});

app.get('/api/members/count', (req, res) => {
  res.json({ count: getMembers().length });
});

app.post('/api/members', (req, res) => {
  const members = getMembers();
  const newMember = {
    id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
    fullname: req.body.fullname,
    email: req.body.email,
    phone: req.body.phone,
    plan: req.body.plan,
    billing: req.body.billing || 'Monthly',
    goal: req.body.goal || '',
    active: true,
    registeredAt: new Date().toISOString()
  };
  members.push(newMember);
  if (saveMembers(members)) {
    res.json({ success: true, member: newMember });
  } else {
    res.status(500).json({ error: 'Failed to save member' });
  }
});

app.put('/api/members/:id', (req, res) => {
  const members = getMembers();
  const index = members.findIndex(m => m.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Member not found' });
  members[index] = { ...members[index], ...req.body };
  if (saveMembers(members)) {
    res.json({ success: true, member: members[index] });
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
    // For demo purposes, create a fake payment for unknown members
    const newPayment = {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
      memberId: memberId,
      memberName: 'Demo User',
      memberEmail: 'demo@fitlifegym.co.ke',
      plan: 'Pro',
      billing: 'Monthly',
      amount: '55.00',
      status: 'completed',
      paymentMethod: req.body.paymentMethod || 'card',
      paidAt: new Date().toISOString()
    };
    payments.push(newPayment);
    savePayments(payments);
    return res.json({ success: true, payment: newPayment });
  }

  const planPrices = { Basic: 30, Pro: 55, Elite: 90 };
  let amount = planPrices[member.plan] || 0;
  if (member.billing === 'Yearly') {
    amount = amount * 12 * 0.8;
  }

  const newPayment = {
    id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
    memberId: member.id,
    memberName: member.fullname,
    memberEmail: member.email,
    plan: member.plan,
    billing: member.billing,
    amount: amount.toFixed(2),
    status: 'completed',
    paymentMethod: req.body.paymentMethod || 'card',
    paidAt: new Date().toISOString()
  };

  payments.push(newPayment);
  if (savePayments(payments)) {
    res.json({ success: true, payment: newPayment });
  } else {
    res.status(500).json({ error: 'Failed to save payment' });
  }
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
      const prices = settings?.pricing || { Basic: 30, Pro: 55, Elite: 90 };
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
