const express = require('express');
const crypto = require('crypto');
// security: use JWT and bcryptjs for tokens and password hashing
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
require('dotenv').config();
const path = require('path');
const fs = require('fs');
const { Op } = require('sequelize');

// Ensure data directory exists for SQLite file storage
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const sequelize = require('./db');
const defineUser = require('./models/user');
const defineSubject = require('./models/subject');
const defineTutorSubject = require('./models/tutorSubject');
const defineResource = require('./models/resource');
const defineResourceSubject = require('./models/resourceSubject');
const definePhase = require('./models/phase');
const defineGrade = require('./models/grade');

const User = defineUser(sequelize);
const Subject = defineSubject(sequelize);
const TutorSubject = defineTutorSubject(sequelize);
const Resource = defineResource(sequelize);
const ResourceSubject = defineResourceSubject(sequelize);
const Phase = definePhase(sequelize);
const Grade = defineGrade(sequelize);
const Availability = require('./models/availability')(sequelize);
const Booking = require('./models/booking')(sequelize);
const Payment = require('./models/payment')(sequelize);
const Purchase = require('./models/purchase')(sequelize);

// PayFast configuration (for development/testing)
const axios = require('axios');
const PAYFAST_PASSPHRASE = process.env.PAYFAST_PASSPHRASE || 'learnvibe-test-passphrase';
const PAYFAST_MERCHANT_ID = process.env.PAYFAST_MERCHANT_ID || '';
const PAYFAST_MERCHANT_KEY = process.env.PAYFAST_MERCHANT_KEY || '';
const PAYFAST_SANDBOX = (typeof process.env.PAYFAST_SANDBOX === 'undefined') ? true : process.env.PAYFAST_SANDBOX === 'true';
const PAYFAST_VERIFY_URL = PAYFAST_SANDBOX ? 'https://sandbox.payfast.co.za/eng/query/validate' : 'https://www.payfast.co.za/eng/query/validate';
// Contact details for merchant (for frontend display)
const PAYFAST_MERCHANT_EMAIL = process.env.PAYFAST_MERCHANT_EMAIL || 'learnvibe25@gmail.com';
const PAYFAST_MERCHANT_PHONE = process.env.PAYFAST_MERCHANT_PHONE || '0728222586';

// Define associations at module load so routes and tests can use eager-loading
// (start() also calls sync but associations need to exist even when server
// is not started). Guard to avoid duplicate association definition.
if (!Resource.associations || !Resource.associations.subject) {
  Subject.belongsTo(User, { as: 'tutor', foreignKey: 'tutor_id' });
  User.hasMany(Subject, { foreignKey: 'tutor_id' });
  Resource.belongsTo(User, { foreignKey: 'tutor_id' });
  User.hasMany(Resource, { foreignKey: 'tutor_id' });
  Resource.belongsTo(Subject, { foreignKey: 'subject_id' });
  Subject.hasMany(Resource, { foreignKey: 'subject_id' });
  // academic associations
  Subject.belongsTo(Phase, { foreignKey: 'phase_id' });
  Phase.hasMany(Subject, { foreignKey: 'phase_id' });
  Subject.belongsTo(Grade, { foreignKey: 'grade_id' });
  Grade.hasMany(Subject, { foreignKey: 'grade_id' });
  Grade.belongsTo(Phase, { foreignKey: 'phase_id' });
  Phase.hasMany(Grade, { foreignKey: 'phase_id' });
  Resource.belongsTo(Grade, { foreignKey: 'grade_id' });
  Grade.hasMany(Resource, { foreignKey: 'grade_id' });
  // availability/booking/payment associations
  Availability.belongsTo(User, { foreignKey: 'tutor_id' });
  User.hasMany(Availability, { foreignKey: 'tutor_id' });
  Booking.belongsTo(User, { as: 'tutor', foreignKey: 'tutor_id' });
  Booking.belongsTo(User, { as: 'student', foreignKey: 'student_id' });
  User.hasMany(Booking, { foreignKey: 'tutor_id', as: 'tutorBookings' });
  User.hasMany(Booking, { foreignKey: 'student_id', as: 'studentBookings' });
  Booking.belongsTo(Availability, { foreignKey: 'availability_id' });
  Availability.hasOne(Booking, { foreignKey: 'availability_id' });
  Payment.belongsTo(Booking, { foreignKey: 'booking_id' });
  Booking.hasOne(Payment, { foreignKey: 'booking_id' });
  // purchases relation
  Purchase.belongsTo(User, { foreignKey: 'buyer_id' });
  User.hasMany(Purchase, { foreignKey: 'buyer_id' });
  Purchase.belongsTo(Resource, { foreignKey: 'resource_id' });
  Resource.hasMany(Purchase, { foreignKey: 'resource_id' });
  Purchase.belongsTo(Payment, { foreignKey: 'payment_id' });
  Payment.hasOne(Purchase, { foreignKey: 'payment_id' });
}

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve the minimal frontend statically from the backend so the site
// is available at the backend origin (e.g. http://localhost:3001/).
const frontendPath = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendPath));

// Password hashing using bcrypt
function hashPassword(password){
  // synchronous for simplicity in this minimal app
  return bcrypt.hashSync(String(password || ''), 10);
}

// Serve the frontend index at the root. Keep other API routes unchanged.
app.get('/', (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// Health endpoint (keeps the previous root behavior available at /health)
app.get('/health', (req, res) => {
  res.json({ ok: true, env: process.env.NODE_ENV || 'development' });
});

// Use jsonwebtoken for tokens
const JWT_SECRET = process.env.JWT_SECRET || process.env.APP_SECRET || crypto.randomBytes(32).toString('hex');
function signToken(payload){
  // include a short expiry by default
  return jwt.sign(payload, JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
}
function verifyToken(token){
  try{ return jwt.verify(token, JWT_SECRET); }catch(e){ return null; }
}
function authMiddleware(req,res,next){
  const a = req.headers.authorization || '';
  const m = a.match(/^Bearer\s+(.+)$/i);
  if (!m) return res.status(401).json({ error: 'missing_token' });
  const payload = verifyToken(m[1]);
  if (!payload) return res.status(401).json({ error: 'invalid_token' });
  req.auth = payload;
  next();
}

// Serve uploaded resources from data/resources
const resourcesDir = path.join(__dirname, '..', 'data', 'resources');
if (!fs.existsSync(resourcesDir)) fs.mkdirSync(resourcesDir, { recursive: true });
app.use('/resources', express.static(resourcesDir));

// Protected download route for resources that are for sale
app.get('/resources/:id/download', async (req, res) => {
  try{
    const resource = await Resource.findByPk(req.params.id);
    if (!resource) return res.status(404).json({ error: 'not_found' });
    const file = path.join(resourcesDir, resource.filename);
    if (!fs.existsSync(file)) return res.status(404).json({ error: 'file_not_found' });
    // If resource is for sale, require authentication and purchase or ownership
    if (resource.price && parseFloat(resource.price) > 0){
      const a = req.headers.authorization || '';
      const m = a.match(/^Bearer\s+(.+)$/i);
      if (!m) return res.status(401).json({ error: 'missing_token' });
      const payload = verifyToken(m[1]);
      if (!payload) return res.status(401).json({ error: 'invalid_token' });
      // owner (tutor) can download
      if (String(payload.sub) === String(resource.tutor_id)) return res.sendFile(file);
      // student must have a Purchase record
      const p = await Purchase.findOne({ where: { resource_id: resource.id, buyer_id: payload.sub } });
      if (!p) return res.status(403).json({ error: 'not_purchased' });
      return res.sendFile(file);
    }
    // free resource: serve public file
    return res.sendFile(file);
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
});

// Setup multer for file uploads
const multer = require('multer');
const storage = multer.diskStorage({
  destination: (req,file,cb) => cb(null, resourcesDir),
  filename: (req,file,cb) => {
    // prepend timestamp to avoid collisions
    const name = `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9.\-_]/g,'_')}`;
    cb(null, name);
  }
});
const upload = multer({ storage });

// Create user
// Signup - create user with role
app.post('/signup', async (req, res) => {
  try{
    const { name, email, password, role } = req.body || {};
    if (!name || !email || !password || !role) return res.status(400).json({ error: 'missing_fields' });
    if (!['student','tutor'].includes(role)) return res.status(400).json({ error: 'invalid_role' });
    const password_hash = hashPassword(password);
    const u = await User.create({ name, email, password_hash, role });
    console.log('signup', u.id, u.email, u.role);
    return res.status(201).json({ id: u.id, name: u.name, email: u.email, role: u.role });
  }catch(e){
    if (e.name === 'SequelizeUniqueConstraintError') return res.status(409).json({ error: 'email_taken' });
    console.error(e);
    return res.status(500).json({ error: 'internal_error' });
  }
});

// Login - returns token
app.post('/login', async (req,res) => {
  try{
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'missing_fields' });
    const u = await User.findOne({ where: { email } });
    if (!u) return res.status(401).json({ error: 'invalid_credentials' });
    let passwordOk = false;
    // First, try bcrypt (new users)
    try{
      passwordOk = bcrypt.compareSync(String(password), u.password_hash);
      console.log('login: bcrypt compare result for', u.email, passwordOk);
    }catch(e){ passwordOk = false; }
    // If bcrypt failed and stored hash looks like legacy SHA256 hex, attempt migration
    if (!passwordOk && typeof u.password_hash === 'string' && /^[a-f0-9]{64}$/.test(u.password_hash)){
      console.log('login: detected legacy SHA256 hash for', u.email);
      const sha = crypto.createHash('sha256').update(String(password)).digest('hex');
      console.log('login: computed sha for provided password', sha.slice(0,8));
      if (sha === u.password_hash){
        // migrate: create bcrypt hash and update user
        try{
          const newHash = bcrypt.hashSync(String(password), 10);
          u.password_hash = newHash;
          // record migration timestamp
          try{ u.migrated_at = new Date(); }catch(e){}
          await u.save();
          console.log('migrated legacy password for user', u.id, u.email);
          passwordOk = true;
        }catch(e){ console.error('failed to migrate password for', u.id, e); }
      }
    }
    if (!passwordOk) return res.status(401).json({ error: 'invalid_credentials' });
    const token = signToken({ sub: u.id, role: u.role, email: u.email });
    console.log('login', u.id);
    return res.json({ token });
  }catch(e){ console.error(e); return res.status(500).json({ error: 'internal_error' }); }
});

// Me
app.get('/me', authMiddleware, async (req,res) => {
  const u = await User.findByPk(req.auth.sub, { attributes: ['id','name','email','role','bio','createdAt'] });
  if (!u) return res.status(404).json({ error: 'not_found' });
  res.json(u);
});

// List users (minimal, no pagination)
app.get('/users', async (req, res) => {
  const users = await User.findAll({ attributes: ['id','name','email','role','createdAt'] });
  res.json(users);
});

// Subjects list
app.get('/subjects', async (req,res) => {
  const subs = await Subject.findAll({ attributes: ['id','name'] });
  res.json(subs);
});

// Create a subject (for testing convenience)
app.post('/subjects', async (req,res) => {
  try{
    const { name, tutor_id } = req.body || {};
    if (!name || !tutor_id) return res.status(400).json({ error: 'missing_name_or_tutor' });
    // verify tutor exists and is a tutor
    const tutor = await User.findByPk(tutor_id);
    if (!tutor || tutor.role !== 'tutor') return res.status(400).json({ error: 'invalid_tutor' });
    const s = await Subject.create({ name, tutor_id });
    console.log('created subject', s.id, s.name);
    res.status(201).json(s);
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
});

// Admin: update subject (reassign tutor)
app.put('/subjects/:id', authMiddleware, async (req, res) => {
  try{
    if (!req.auth || req.auth.role !== 'admin') return res.status(403).json({ error: 'forbidden' });
    const subject = await Subject.findByPk(req.params.id);
    if (!subject) return res.status(404).json({ error: 'not_found' });
    const { name, tutor_id } = req.body || {};
    if (name) subject.name = name;
    if (tutor_id){
      const t = await User.findByPk(tutor_id);
      if (!t || t.role !== 'tutor') return res.status(400).json({ error: 'invalid_tutor' });
      subject.tutor_id = tutor_id;
    }
    await subject.save();
    res.json({ id: subject.id, name: subject.name, tutor_id: subject.tutor_id });
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
});

// Associate tutor with subjects (body: subjectIds)
app.put('/tutors/:id', authMiddleware, async (req,res) => {
  try{
    const tutorId = req.params.id;
    if (req.auth.sub !== tutorId && req.auth.role !== 'tutor') return res.status(403).json({ error: 'forbidden' });
    const { name, bio, subjectIds } = req.body || {};
    const tutor = await User.findByPk(tutorId);
    if (!tutor) return res.status(404).json({ error: 'not_found' });
    if (name) tutor.name = name;
    if (bio) tutor.bio = bio;
    await tutor.save();
    // Previously allowed associating multiple subjects to a tutor. That model
    // was removed in favor of single-tutor-per-subject; reassigning subjects
    // must be done via the admin /subjects/:id endpoint.
    console.log('updated tutor', tutor.id);
    res.json({ id: tutor.id, name: tutor.name, bio: tutor.bio });
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
});

// List tutors for a subject
// Return the single tutor assigned to a subject
app.get('/subjects/:id/tutors', async (req,res) => {
  const subject = await Subject.findByPk(req.params.id);
  if (!subject) return res.status(404).json({ error: 'not_found' });
  const tutor = await User.findByPk(subject.tutor_id, { attributes: ['id','name','bio','email'] });
  if (!tutor) return res.status(404).json({ error: 'not_found' });
  res.json(tutor);
});

// Upload resources (tutors only)
app.post('/resources/upload', authMiddleware, upload.single('file'), async (req,res) => {
  try{
    if (!req.file) return res.status(400).json({ error: 'missing_file' });
    if (req.auth.role !== 'tutor') return res.status(403).json({ error: 'forbidden' });
    // require subject_id for single-tutor-per-subject model
    const subject_id = req.body.subject_id || req.body.subjectId || null;
    if (!subject_id) return res.status(400).json({ error: 'missing_subject_id' });
    const subject = await Subject.findByPk(subject_id);
    if (!subject) return res.status(404).json({ error: 'subject_not_found' });
    // only the assigned tutor may upload for this subject
    if (String(subject.tutor_id) !== String(req.auth.sub)){
      // remove uploaded file
      try { fs.unlinkSync(path.join(resourcesDir, req.file.filename)); } catch(e){}
      return res.status(403).json({ error: 'forbidden', message: 'not assigned tutor for this subject' });
    }
    const filePath = path.join(resourcesDir, req.file.filename);
    const buf = fs.readFileSync(filePath);
    const filehash = crypto.createHash('sha256').update(buf).digest('hex');
    // create resource (no duplicate rejection in single-tutor-per-subject model)
    const meta = {};
    if (req.body.title) meta.title = req.body.title;
    if (req.body.description) meta.description = req.body.description;
    // optional price for paid resources
    if (typeof req.body.price !== 'undefined' && req.body.price !== null){
      // store as string/decimal accepted by Sequelize DECIMAL
      meta.price = String(req.body.price);
    }
    // optional grade selection
    const grade_id = req.body.grade_id || req.body.gradeId || null;
    if (grade_id){
      const grade = await Grade.findByPk(grade_id);
      if (!grade){
        try { fs.unlinkSync(path.join(resourcesDir, req.file.filename)); } catch(e){}
        return res.status(400).json({ error: 'invalid_grade' });
      }
      // if subject defines a specific grade, it must match
      if (subject.grade_id && String(subject.grade_id) !== String(grade_id)){
        try { fs.unlinkSync(path.join(resourcesDir, req.file.filename)); } catch(e){}
        return res.status(400).json({ error: 'grade_mismatch', message: 'subject has a fixed grade' });
      }
      // if subject has a phase, ensure grade belongs to same phase
      if (subject.phase_id && String(grade.phase_id) !== String(subject.phase_id)){
        try { fs.unlinkSync(path.join(resourcesDir, req.file.filename)); } catch(e){}
        return res.status(400).json({ error: 'grade_phase_mismatch' });
      }
      meta.grade_id = grade_id;
    }
    const r = await Resource.create(Object.assign({ filename: req.file.filename, original_name: req.file.originalname, filehash, upload_time: new Date(), tutor_id: req.auth.sub, subject_id }, meta));
    console.log('resource uploaded', r.id, r.filename, 'by', req.auth.sub, 'for subject', subject_id);
    const resWithRelations = await Resource.findByPk(r.id, { include: [{ model: Subject, attributes: ['id','name','tutor_id'] }, { model: User, attributes: ['id','name','email'] }] });
    res.status(201).json(resWithRelations);
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
});

// POST /resources/:id/purchase - student purchases a resource
app.post('/resources/:id/purchase', authMiddleware, async (req, res) => {
  try{
    if (!req.auth || req.auth.role !== 'student') return res.status(403).json({ error: 'forbidden' });
    const resource = await Resource.findByPk(req.params.id);
    if (!resource) return res.status(404).json({ error: 'not_found' });
    if (!resource.price) return res.status(400).json({ error: 'not_for_sale' });
    const t = await sequelize.transaction();
    try{
      const total = parseFloat(resource.price);
      const tutorAmount = Math.round((total * 0.8) * 100) / 100;
      const platformAmount = Math.round((total * 0.2) * 100) / 100;
      // create pending payment record
      const payment = await Payment.create({ resource_id: resource.id, buyer_id: req.auth.sub, booking_id: null, tutor_amount: tutorAmount, platform_amount: platformAmount, total_amount: total, status: 'pending', type: 'resource' }, { transaction: t });
      await t.commit();
      // return payfast payload
      res.status(201).json({ payment_id: payment.id, payfast: { merchant_reference: payment.id, amount: total, payfast_url: 'https://sandbox.payfast.co.za/eng/process' } });
    }catch(e){ await t.rollback(); throw e; }
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
});

// List resources for tutor
app.get('/tutors/:id/resources', async (req,res) => {
  const tutor = await User.findByPk(req.params.id);
  if (!tutor) return res.status(404).json({ error: 'not_found' });
  const resources = await Resource.findAll({ where: { tutor_id: tutor.id }, attributes: ['id','filename','original_name','upload_time','subject_id'], include: [{ model: Subject, attributes: ['id','name','tutor_id'] }] });
  res.json(resources);
});

// List resources for a subject
app.get('/subjects/:id/resources', async (req,res) => {
  const subject = await Subject.findByPk(req.params.id);
  if (!subject) return res.status(404).json({ error: 'not_found' });
  const resources = await Resource.findAll({ where: { subject_id: subject.id }, include: [{ model: User, attributes: ['id','name','email'] }], attributes: ['id','filename','original_name','upload_time'] });
  res.json(resources);
});

// Tutor availability endpoints
// POST /availability - tutor adds available timeslots
app.post('/availability', authMiddleware, async (req, res) => {
  try{
    if (!req.auth || req.auth.role !== 'tutor') return res.status(403).json({ error: 'forbidden' });
    const tutor_id = req.auth.sub;
    const { date, start_time, end_time } = req.body || {};
    if (!date || !start_time || !end_time) return res.status(400).json({ error: 'missing_fields' });
    // basic overlap detection: ensure no existing availability overlaps this tutor
    const overlaps = await Availability.findOne({ where: {
      tutor_id,
      date,
      [Op.or]: [
        { start_time: { [Op.between]: [start_time, end_time] } },
        { end_time: { [Op.between]: [start_time, end_time] } }
      ]
    }});
    if (overlaps) return res.status(400).json({ error: 'overlap' });
    const a = await Availability.create({ tutor_id, date, start_time, end_time });
    res.status(201).json(a);
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
});

// GET /availability - tutor lists their own availability
app.get('/availability', authMiddleware, async (req, res) => {
  try{
    if (!req.auth || req.auth.role !== 'tutor') return res.status(403).json({ error: 'forbidden' });
    const tutor_id = req.auth.sub;
    const list = await Availability.findAll({ where: { tutor_id } });
    res.json(list);
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
});

// Students: view tutor availability (only free slots)
app.get('/tutors/:id/availability', async (req, res) => {
  try{
    const tutorId = req.params.id;
    const slots = await Availability.findAll({ where: { tutor_id: tutorId, is_booked: false } });
    res.json(slots);
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
});

// Booking endpoint
// POST /book { availability_id }
app.post('/book', authMiddleware, async (req, res) => {
  try{
    if (!req.auth || req.auth.role !== 'student') return res.status(403).json({ error: 'forbidden' });
    const student_id = req.auth.sub;
    const { availability_id } = req.body || {};
    if (!availability_id) return res.status(400).json({ error: 'missing_availability_id' });
    // find availability and ensure free
    const a = await Availability.findByPk(availability_id);
    if (!a) return res.status(404).json({ error: 'availability_not_found' });
    if (a.is_booked) return res.status(400).json({ error: 'already_booked' });
    // create booking and payment atomically
    const t = await sequelize.transaction();
    try{
      // mark availability booked
      a.is_booked = true;
      await a.save({ transaction: t });
      // create booking in pending payment state
      const booking = await Booking.create({ tutor_id: a.tutor_id, student_id, date: a.date, start_time: a.start_time, end_time: a.end_time, status: 'confirmed', payment_status: 'pending', availability_id: a.id }, { transaction: t });
      // create a pending Payment record (will be marked completed by PayFast IPN)
      const total = 300.00;
      const tutorAmount = 250.00;
      const platformAmount = 50.00;
      const payment = await Payment.create({ booking_id: booking.id, tutor_amount: tutorAmount, platform_amount: platformAmount, total_amount: total, status: 'pending' }, { transaction: t });
      await t.commit();
      // return booking with payment info and a mocked PayFast redirect payload
      const b = await Booking.findByPk(booking.id, { include: [{ model: Payment }, { model: Availability }] });
      // For now we return the payment id as merchant_reference so the client can simulate payfast checkout in tests
      res.status(201).json(Object.assign({ booking: b }, { payfast: { merchant_reference: payment.id, amount: total, payfast_url: 'https://sandbox.payfast.co.za/eng/process' } }));
    }catch(e){ await t.rollback(); throw e; }
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
});

// PayFast IPN / webhook endpoint
// PayFast will POST IPN data here. We expect a passphrase in the payload for verification in this minimal implementation.
app.post('/payfast/webhook', express.urlencoded({ extended: false }), async (req, res) => {
  const qs = require('querystring');
  try{
    const body = req.body || {};
    // Re-post the raw POST data back to PayFast verify URL per their IPN guide
    const postData = qs.stringify(body);
    let verifyResp;
    try{
      verifyResp = await axios.post(PAYFAST_VERIFY_URL, postData, { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 5000 });
    }catch(e){
      console.error('payfast verify request failed', e && e.message);
      return res.status(502).send('VERIFY_FAILED');
    }
    const respText = (verifyResp && verifyResp.data) ? String(verifyResp.data).trim() : '';
    if (respText !== 'VALID'){
      console.warn('payfast webhook: verification failed, response=', respText);
      return res.status(400).send('INVALID');
    }

    // identify payment by m_payment_id (merchant payment id) or merchant_reference
    const payId = body.m_payment_id || body.merchant_reference || null;
    if (!payId) return res.status(400).send('MISSING_ID');
    const paymentRecord = await Payment.findByPk(payId);
    if (!paymentRecord){
      console.warn('payfast webhook: payment record not found for', payId);
      return res.status(404).send('NOT_FOUND');
    }

    // idempotent: if already completed, return OK
    if (paymentRecord.status === 'completed'){
      return res.status(200).send('ALREADY_PROCESSED');
    }

    // Validate amounts and merchant ids if provided
    const gross = parseFloat(body.amount_gross || body.amount || body.payment_gross || '0');
    if (isNaN(gross) || Math.abs(gross - parseFloat(paymentRecord.total_amount)) > 0.01){
      console.warn('payfast webhook: amount mismatch', gross, paymentRecord.total_amount);
      // Do not mark as completed if amount mismatch
      paymentRecord.status = 'failed';
      await paymentRecord.save();
      return res.status(400).send('AMOUNT_MISMATCH');
    }

    if (PAYFAST_MERCHANT_ID && body.merchant_id && String(body.merchant_id) !== String(PAYFAST_MERCHANT_ID)){
      console.warn('payfast webhook: merchant_id mismatch', body.merchant_id);
      paymentRecord.status = 'failed';
      await paymentRecord.save();
      return res.status(400).send('MERCHANT_MISMATCH');
    }

    // All checks passed: finalize payment and booking within a transaction
    const t = await sequelize.transaction();
    try{
      paymentRecord.status = 'completed';
      paymentRecord.timestamp = new Date();
      await paymentRecord.save({ transaction: t });
      const booking = await Booking.findByPk(paymentRecord.booking_id, { transaction: t });
      if (booking){
        booking.payment_status = 'paid';
        await booking.save({ transaction: t });
      }
      // If this was a resource purchase, create a Purchase record (idempotent)
      if (paymentRecord.type === 'resource' && paymentRecord.resource_id){
        const existing = await Purchase.findOne({ where: { payment_id: paymentRecord.id }, transaction: t });
        if (!existing){
          await Purchase.create({ resource_id: paymentRecord.resource_id, buyer_id: paymentRecord.buyer_id, payment_id: paymentRecord.id }, { transaction: t });
        }
      }
      await t.commit();
      return res.status(200).send('OK');
    }catch(e){
      await t.rollback();
      console.error('payfast webhook transaction error', e);
      return res.status(500).send('ERROR');
    }
  }catch(e){ console.error('payfast webhook error', e); return res.status(500).send('ERROR'); }
});

// GET /bookings - student lists own bookings
app.get('/bookings', authMiddleware, async (req, res) => {
  try{
    const auth = req.auth;
    if (!auth) return res.status(401).json({ error: 'missing_auth' });
    if (auth.role === 'student'){
      const list = await Booking.findAll({ where: { student_id: auth.sub }, include: [{ model: Payment }] });
      return res.json(list);
    }
    if (auth.role === 'tutor'){
      const list = await Booking.findAll({ where: { tutor_id: auth.sub }, include: [{ model: Payment }, { model: Availability }] });
      return res.json(list);
    }
    return res.status(403).json({ error: 'forbidden' });
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
});

// Admin payments summary
app.get('/admin/payments', authMiddleware, async (req, res) => {
  try{
    if (!req.auth || req.auth.role !== 'admin') return res.status(403).json({ error: 'forbidden' });
  // Filtering and pagination
  const { start_date, end_date, phase_id, grade_id, type, limit, offset } = req.query || {};
  let where = { status: 'completed' };
  const Op = require('sequelize').Op;
  if (type) where.type = type;
  if (start_date || end_date){
    where.timestamp = {};
    if (start_date) where.timestamp[Op.gte] = new Date(start_date);
    if (end_date) where.timestamp[Op.lte] = new Date(end_date);
  }

  // If filtering by phase/grade, we may need to filter bookings by tutor (subjects) and
  // resource purchases by resource.grade_id/phase_id. We'll compute tutorIds but
  // also use Purchase->Resource joins to filter resource payments.
  let tutorIds = null;
  if (phase_id || grade_id){
    const subjWhere = {};
    if (phase_id) subjWhere.phase_id = phase_id;
    if (grade_id) subjWhere.grade_id = grade_id;
    const subjects = await Subject.findAll({ where: subjWhere, attributes: ['tutor_id'] });
    tutorIds = Array.from(new Set(subjects.map(s => String(s.tutor_id)))).filter(Boolean);
    // Note: do not early-return here; resource payments may match by resource.grade_id
  }

  // Build include to fetch related models
  const include = [
    { model: Booking },
    { model: Purchase, include: [{ model: Resource, include: [{ model: Subject, include: [{ model: Phase }, { model: Grade }] }, { model: Grade }] }] }
  ];

  // Build resource-level conditions for grade/phase if provided
  const resourceConditions = {};
  if (grade_id) resourceConditions['$Purchase.Resource.grade_id$'] = grade_id;
  if (phase_id) resourceConditions['$Purchase.Resource.phase_id$'] = phase_id;

  // If tutorIds present, we'll filter booking payments by booking.tutor_id IN tutorIds.
  // For resource payments, if grade/phase filters were provided we require those too.
  if (tutorIds && tutorIds.length > 0){
    const bookingClause = { [Op.and]: [ { type: 'booking' }, { '$Booking.tutor_id$': { [Op.in]: tutorIds } } ] };
    const resourceClause = Object.keys(resourceConditions).length ? { [Op.and]: [ { type: 'resource' }, resourceConditions ] } : { type: 'resource' };
    where[Op.or] = [ resourceClause, bookingClause ];
  }else if (Object.keys(resourceConditions).length){
    // no tutorIds but resource filters exist -> only resource payments that match
    where = { status: 'completed', [Op.and]: [ { type: 'resource' }, resourceConditions ] };
  }

  const lim = Math.max(1, parseInt(limit || '50', 10));
  const off = Math.max(0, parseInt(offset || '0', 10));

  const result = await Payment.findAndCountAll({ where, include, limit: lim, offset: off, order: [['timestamp','DESC']], distinct: true });

  const payments = result.rows;
  // earnings summary for the returned page
  const totalTutor = payments.reduce((s,p) => s + parseFloat(p.tutor_amount || 0), 0);
  const totalPlatform = payments.reduce((s,p) => s + parseFloat(p.platform_amount || 0), 0);
  const total = payments.reduce((s,p) => s + parseFloat(p.total_amount || 0), 0);
  res.json({ count: result.count, payments, summary: { totalTutor, totalPlatform, total } });
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
});

// CSV export for admin payments
let Json2csvParser = null;
try{
  const mod = require('json2csv');
  Json2csvParser = mod.Parser || mod;
}catch(e){
  // json2csv not installed in this environment; fallback to simple CSV serializer
  Json2csvParser = null;
}

app.get('/admin/payments/export', authMiddleware, async (req, res) => {
  try{
    if (!req.auth || req.auth.role !== 'admin') return res.status(403).json({ error: 'forbidden' });
    // reuse filtering logic by calling the payments endpoint handler logic inline
    const { start_date, end_date, phase_id, grade_id, type } = req.query || {};
  let where = { status: 'completed' };
    const Op = require('sequelize').Op;
    if (type) where.type = type;
    if (start_date || end_date){
      where.timestamp = {};
      if (start_date) where.timestamp[Op.gte] = new Date(start_date);
      if (end_date) where.timestamp[Op.lte] = new Date(end_date);
    }
    let tutorIds = null;
    if (phase_id || grade_id){
      const subjWhere = {};
      if (phase_id) subjWhere.phase_id = phase_id;
      if (grade_id) subjWhere.grade_id = grade_id;
      const subjects = await Subject.findAll({ where: subjWhere, attributes: ['tutor_id'] });
      tutorIds = Array.from(new Set(subjects.map(s => String(s.tutor_id)))).filter(Boolean);
      // do not early-return; resource payments may match by resource.grade_id even if no subjects found
    }
    const include = [
      { model: Booking },
      { model: Purchase, include: [{ model: Resource, include: [{ model: Subject, include: [{ model: Phase }, { model: Grade }] }, { model: Grade }] }] }
    ];
    // Build resource-level conditions for grade/phase if provided
    const resourceConditions = {};
    if (grade_id) resourceConditions['$Purchase.Resource.grade_id$'] = grade_id;
    if (phase_id) resourceConditions['$Purchase.Resource.phase_id$'] = phase_id;
    if (tutorIds && tutorIds.length > 0){
      const bookingClause = { [Op.and]: [ { type: 'booking' }, { '$Booking.tutor_id$': { [Op.in]: tutorIds } } ] };
      const resourceClause = Object.keys(resourceConditions).length ? { [Op.and]: [ { type: 'resource' }, resourceConditions ] } : { type: 'resource' };
      where[Op.or] = [ resourceClause, bookingClause ];
    }else if (Object.keys(resourceConditions).length){
      where = { status: 'completed', [Op.and]: [ { type: 'resource' }, resourceConditions ] };
    }
    const payments = await Payment.findAll({ where, include, order: [['timestamp','DESC']], distinct: true });
    // shape data for CSV
    const rows = payments.map(p => ({
      id: p.id,
      type: p.type,
      status: p.status,
      total_amount: String(p.total_amount),
      tutor_amount: String(p.tutor_amount),
      platform_amount: String(p.platform_amount),
      timestamp: p.timestamp,
      booking_id: p.booking_id || '',
      resource_id: p.resource_id || (p.Purchase && p.Purchase.resource_id) || '',
      resource_title: (p.Purchase && p.Purchase.Resource && p.Purchase.Resource.title) || '',
      resource_subject: (p.Purchase && p.Purchase.Resource && p.Purchase.Resource.Subject && p.Purchase.Resource.Subject.name) || '',
      resource_grade: (p.Purchase && p.Purchase.Resource && p.Purchase.Resource.Grade && p.Purchase && p.Purchase.Resource.Grade.name) || ''
    }));
    let csv;
    if (Json2csvParser){
      const parser = new Json2csvParser();
      csv = parser.parse(rows);
    }else{
      // simple CSV: headers from row keys, comma-escape values
      if (!rows || rows.length === 0){ csv = ''; }
      else{
        const keys = Object.keys(rows[0]);
        const esc = v => {
          if (v === null || typeof v === 'undefined') return '';
          const s = String(v).replace(/"/g,'""');
          return s.includes(',') || s.includes('\n') || s.includes('"') ? `"${s}"` : s;
        };
        const lines = [keys.join(',')];
        for (const r of rows){
          lines.push(keys.map(k => esc(r[k])).join(','));
        }
        csv = lines.join('\n');
      }
    }
    res.header('Content-Type','text/csv');
    res.attachment('payments.csv');
    res.send(csv);
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
});

// Phases and Grades endpoints
// GET /phases - returns phases with grades and subjects
app.get('/phases', async (req, res) => {
  const phases = await Phase.findAll({ include: [{ model: Grade, attributes: ['id','name'] }, { model: Subject, attributes: ['id','name'] }] });
  res.json(phases);
});

// GET /phases/:id/subjects - subjects in a phase
app.get('/phases/:id/subjects', async (req, res) => {
  const phase = await Phase.findByPk(req.params.id);
  if (!phase) return res.status(404).json({ error: 'not_found' });
  const subjects = await Subject.findAll({ where: { phase_id: phase.id }, attributes: ['id','name','grade_id','tutor_id'] });
  res.json(subjects);
});

// GET /subjects/:id/grades - returns the grade for the subject if assigned, otherwise grades in subject's phase
app.get('/subjects/:id/grades', async (req, res) => {
  const subject = await Subject.findByPk(req.params.id);
  if (!subject) return res.status(404).json({ error: 'not_found' });
  if (subject.grade_id){
    const g = await Grade.findByPk(subject.grade_id);
    return res.json(g ? [g] : []);
  }
  if (subject.phase_id){
    const grades = await Grade.findAll({ where: { phase_id: subject.phase_id }, attributes: ['id','name'] });
    return res.json(grades);
  }
  return res.json([]);
});

// Tutor dashboard: assigned subject and their uploaded resources
app.get('/tutor/dashboard', authMiddleware, async (req, res) => {
  try{
    if (!req.auth || req.auth.role !== 'tutor') return res.status(403).json({ error: 'forbidden' });
    const tutorId = req.auth.sub;
    const subject = await Subject.findOne({ where: { tutor_id: tutorId }, attributes: ['id','name'] });
    if (!subject) return res.json({ subject: null, resources: [] });
    const resources = await Resource.findAll({ where: { tutor_id: tutorId, subject_id: subject.id }, attributes: ['id','filename','original_name','title','description','upload_time'] });
    // include confirmed and paid bookings for tutor only
    const bookings = await Booking.findAll({ where: { tutor_id: tutorId, status: 'confirmed', payment_status: 'paid' }, attributes: ['id','date','start_time','end_time','status','payment_status'], include: [{ model: Payment }, { model: Availability }] });
    res.json({ subject, resources, bookings });
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
});

// Update resource metadata (title, description)
app.put('/resources/:id', authMiddleware, async (req, res) => {
  try{
    if (!req.auth || req.auth.role !== 'tutor') return res.status(403).json({ error: 'forbidden' });
    const r = await Resource.findByPk(req.params.id);
    if (!r) return res.status(404).json({ error: 'not_found' });
    if (String(r.tutor_id) !== String(req.auth.sub)) return res.status(403).json({ error: 'forbidden' });
    const { title, description } = req.body || {};
    if (typeof title !== 'undefined') r.title = title;
    if (typeof description !== 'undefined') r.description = description;
    await r.save();
    res.json({ id: r.id, title: r.title, description: r.description });
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
});

// Delete resource (owner tutor only)
app.delete('/resources/:id', authMiddleware, async (req, res) => {
  try{
    if (!req.auth || req.auth.role !== 'tutor') return res.status(403).json({ error: 'forbidden' });
    const r = await Resource.findByPk(req.params.id);
    if (!r) return res.status(404).json({ error: 'not_found' });
    if (String(r.tutor_id) !== String(req.auth.sub)) return res.status(403).json({ error: 'forbidden' });
    // delete file
    try{ fs.unlinkSync(path.join(resourcesDir, r.filename)); }catch(e){}
    await r.destroy();
    res.json({ ok: true });
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
});

// Admin: list recent migrations (users whose password was migrated)
app.get('/admin/migrations', authMiddleware, async (req, res) => {
  try{
    if (!req.auth || req.auth.role !== 'admin') return res.status(403).json({ error: 'forbidden' });
    const days = parseInt(req.query.days || process.env.MIGRATIONS_DAYS || '30', 10) || 30;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    // find users with migrated_at >= since
    const users = await User.findAll({ where: { migrated_at: { [Op.gte]: since } }, attributes: ['id','email','migrated_at'] });
    res.json(users);
  }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
});

// Start server after syncing DB
async function start(){
  await sequelize.authenticate();
  // define associations
  // single-tutor-per-subject: Subject.tutor_id -> User.id
  Subject.belongsTo(User, { as: 'tutor', foreignKey: 'tutor_id' });
  User.hasMany(Subject, { foreignKey: 'tutor_id' });
  // Resource belongs to a tutor (uploader) and a single subject
  Resource.belongsTo(User, { foreignKey: 'tutor_id' });
  User.hasMany(Resource, { foreignKey: 'tutor_id' });
  Resource.belongsTo(Subject, { foreignKey: 'subject_id' });
  Subject.hasMany(Resource, { foreignKey: 'subject_id' });

  // Use a simple sync in this minimal local environment to avoid complex
  // schema alteration logic that can fail on existing SQLite files.
  await sequelize.sync();
  const port = process.env.PORT || 3001;
  app.listen(port, () => console.log(`learnvibe-minimal backend listening on ${port}`));
}

if (require.main === module){
  start().catch(e => { console.error('Failed to start', e); process.exit(1); });
}

module.exports = app;
