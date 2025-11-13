'use strict';

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('express').json;
const { sequelize } = require('./models');
// Sentry optional init
if (process.env.SENTRY_DSN){
	try{
		const Sentry = require('@sentry/node');
		Sentry.init({ dsn: process.env.SENTRY_DSN });
		// Sentry initialized (log removed for tests)
	}catch(e){ console.warn('Sentry not configured or missing package') }
}

const app = express();
// Apply JSON body parser to API routes but skip raw file upload endpoints
app.use((req, res, next) => {
	// Skip JSON parser for upload and content raw endpoints which expect streamed bytes
	if (req.path.startsWith('/uploads') || req.path.startsWith('/content') || req.path.startsWith('/download')) return next();
	return bodyParser()(req, res, next);
});

// Security headers (helmet) - optional if package is installed
try{
	const helmet = require('helmet');
	app.use(helmet());
}catch(e){ console.warn('helmet not installed - skip security headers') }

// Configure CORS origins via CORS_ORIGIN (comma separated) or allow all in development
const corsOrigins = process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map(s=>s.trim()) : ['*'];
app.use(cors({ origin: (origin, cb) => {
	if (!origin && process.env.NODE_ENV === 'test') return cb(null, true);
	if (corsOrigins.includes('*')) return cb(null, true);
	return cb(null, corsOrigins.includes(origin));
}}));

// IP blocklist support via env var BLOCKED_IPS (comma separated)
const blocked = process.env.BLOCKED_IPS ? process.env.BLOCKED_IPS.split(',').map(s=>s.trim()) : [];
app.use((req, res, next) => {
	const ip = req.ip || req.connection && req.connection.remoteAddress;
	if (blocked.includes(ip)) return res.status(403).json({ error: 'Forbidden' });
	next();
});

// Rate limiting (express-rate-limit) - fallback to noop if not installed
try{
	const rateLimit = require('express-rate-limit');
	const apiLimiter = rateLimit({ windowMs: 15*60*1000, max: parseInt(process.env.RATE_LIMIT_MAX || '100'), standardHeaders: true, legacyHeaders: false });
	app.use('/api/', apiLimiter);
}catch(e){ console.warn('express-rate-limit not installed - skip rate limiting') }

// Ensure API routes return JSON by default (except content downloads/views)
app.use((req, res, next) => {
	if (req.path.startsWith('/api/v1') && !(req.path.match(/\/content\/(.*)\/view/) || req.path.match(/\/content\/(.*)\/download/))) {
		res.type('application/json');
	}
	next();
});

// parse urlencoded for admin form posts
app.use(express.urlencoded({ extended: false }));

// session accessor for logging (x-session-id or cookie fallback)
try{ const accessSession = require('./middleware/accessSession'); app.use(accessSession); }catch(e){ console.warn('accessSession middleware failed to load', e.message || e); }

// mount REST routes under /api/v1 for easy front-end integration
const apiPrefix = '/api/v1';
const authRoutes = require('./routes/auth');
app.use(`${apiPrefix}/auth`, authRoutes);
// also mount at root for tests and backward compatibility
app.use('/auth', authRoutes);
const usersRoutes = require('./routes/users');
app.use(`${apiPrefix}/users`, usersRoutes);
app.use('/users', usersRoutes);
const rolesRoutes = require('./routes/roles');
app.use(`${apiPrefix}/roles`, rolesRoutes);
app.use('/roles', rolesRoutes);
const schoolRoutes = require('./routes/schools');
app.use(`${apiPrefix}/schools`, schoolRoutes);
app.use('/schools', schoolRoutes);
const subjectRoutes = require('./routes/subjects');
app.use(`${apiPrefix}/subjects`, subjectRoutes);
app.use('/subjects', subjectRoutes);
const contentRoutes = require('./routes/content');
app.use(`${apiPrefix}/content`, contentRoutes);
app.use('/content', contentRoutes);
const uploadsRoutes = require('./routes/uploads');
app.use(`${apiPrefix}/uploads`, uploadsRoutes);
app.use('/uploads', uploadsRoutes);
// legacy/simple single-file upload endpoint
const simpleUpload = require('./routes/upload');
app.use(`${apiPrefix}`, simpleUpload);
app.use('/', simpleUpload);
const enrollmentsRoutes = require('./routes/enrollments');
app.use(`${apiPrefix}/enrollments`, enrollmentsRoutes);
app.use('/enrollments', enrollmentsRoutes);
const homeschoolRoutes = require('./routes/homeschool');
app.use(`${apiPrefix}/homeschool`, homeschoolRoutes);
app.use('/homeschool', homeschoolRoutes);
const adminRoutes = require('./routes/admin');
app.use(`${apiPrefix}/admin`, adminRoutes);
app.use('/admin', adminRoutes);
// flagged admin UI
try{ const adminFlagged = require('./routes/adminFlagged'); app.use('/', adminFlagged); }catch(e){ console.warn('adminFlagged route failed to mount', e.message || e) }
try{ app.use(`${apiPrefix}`, require('./routes/adminFlagged')); }catch(e){}
const tutorsRoutes = require('./routes/tutors');
app.use(`${apiPrefix}/tutors`, tutorsRoutes);
app.use('/tutors', tutorsRoutes);
const learnersRoutes = require('./routes/learners');
app.use(`${apiPrefix}/learners`, learnersRoutes);
app.use('/learners', learnersRoutes);
const paymentsRoutes = require('./routes/payments');
app.use(`${apiPrefix}/payments`, paymentsRoutes);
app.use('/payments', paymentsRoutes);

// scheduler can be started by running node jobs/scheduler.js in production
// Mount similarity review admin routes (lightweight skeleton)
try{
	const adminSimilarity = require('./routes/adminSimilarity');
	app.use(`${apiPrefix}/admin/similarities`, adminSimilarity);
	app.use('/admin/similarities', adminSimilarity);
}catch(e){ console.warn('adminSimilarity route failed to mount', e.message || e) }
const referralsRoutes = require('./routes/referrals');
app.use(`${apiPrefix}/referrals`, referralsRoutes);
app.use('/referrals', referralsRoutes);
const analyticsRoutes = require('./routes/analytics');
app.use(`${apiPrefix}/analytics`, analyticsRoutes);
app.use('/analytics', analyticsRoutes);
const chatRoutes = require('./routes/chat');
app.use(`${apiPrefix}/chat`, chatRoutes);
app.use('/chat', chatRoutes);
const notifRoutes = require('./routes/notifications');
app.use(`${apiPrefix}/notifications`, notifRoutes);
app.use('/notifications', notifRoutes);
const legalRoutes = require('./routes/legal');
app.use('/legal', legalRoutes);
app.use(`${apiPrefix}/legal`, legalRoutes);
const supportRoutes = require('./routes/support');
app.use('/support', supportRoutes);
app.use(`${apiPrefix}/support`, supportRoutes);

// disk usage health endpoint (ops)
app.get('/health/disk', (req, res) => {
	try{
		const { total, free } = require('os').freemem ? require('os') : { total: 0, free: 0 };
		// quick check: presence of uploads dir and size
		const uploads = require('path').join(__dirname, 'uploads');
		const size = (() => { try{ const s = require('fs').readdirSync(uploads).reduce((acc,f)=> acc + require('fs').statSync(require('path').join(uploads,f)).size, 0); return s }catch(e){ return 0 } })();
		return res.json({ ok: true, uploadsBytes: size });
	}catch(e){ return res.status(500).json({ ok: false }) }
});

// serve uploaded files
// if using local storage, serve uploads; otherwise rely on signed URLs / CDN
try{
	const storage = require('./services/storage');
	if (!storage.s3Enabled) app.use('/uploads', express.static(require('path').join(__dirname, 'uploads')));
}catch(e){ app.use('/uploads', express.static(require('path').join(__dirname, 'uploads'))); }

// metrics endpoint (Prometheus) if available
try{
	const metrics = require('./services/metrics');
	app.get('/metrics', async (req, res) => {
		res.set('Content-Type', metrics.client.register.contentType);
		res.end(await metrics.client.register.metrics());
	});
}catch(e){ /* metrics not installed */ }

app.get('/', (req, res) => res.json({ ok: true, env: process.env.NODE_ENV || 'development' }));

// Signed download route for watermarked files
app.get('/download/:fileId', async (req, res) => {
	try{
		const { File } = require('./models');
		const crypto = require('crypto');
		const key = process.env.DATA_ENCRYPTION_KEY || process.env.JWT_SECRET;
		const f = await File.findByPk(req.params.fileId);
		if (!f) return res.status(404).json({ error: 'not_found' });

		// Verify signature when in production
		if (process.env.NODE_ENV === 'production'){
		  const sig = req.query.sig || '';
		  const expires = parseInt(req.query.expires || '0');
		  if (!sig || !expires) return res.status(403).json({ error: 'missing_signature' });
		  if (Date.now() > expires) return res.status(403).json({ error: 'expired' });
		  const hmac = crypto.createHmac('sha256', key || 'fallback_key');
		  hmac.update(String(req.params.fileId) + '|' + String(expires));
		  const expected = hmac.digest('hex');
		  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return res.status(403).json({ error: 'invalid_signature' });
		}

		// serve watermarked copy if exists in storage/watermarked/<id>-<filename>
		const wmPath = require('path').join(__dirname, 'storage', 'watermarked', `${f.id}-${f.filename}`);
		if (require('fs').existsSync(wmPath)) return res.sendFile(wmPath);
		// fallback to original file
		const orig = require('path').join(__dirname, f.file_path.replace(/^\//,''));
		if (require('fs').existsSync(orig)) return res.sendFile(orig);
		return res.status(404).json({ error: 'file_missing' });
	}catch(e){ console.error(e); return res.status(500).json({ error: 'server_error' }); }
});

// health endpoint for uptime monitors
app.get('/health', async (req, res) => {
	try{
		await sequelize.authenticate();
		return res.json({ ok: true, db: 'connected' });
	}catch(e){ return res.status(500).json({ ok: false, db: 'error' }) }
});

// Global error handler to ensure JSON responses
app.use((err, req, res, next) => {
	console.error(err);
	if (res.headersSent) return next(err);
	res.status(err.status || 500).json({ error: err.message || 'Internal error' });
});

module.exports = app;
