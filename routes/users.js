const express = require('express');
const router = express.Router();
const users = require('../controllers/usersController');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

router.use(auth.authenticate);

// User accepts Terms of Service
router.post('/accept-tos', async (req, res) => {
	try{ const users = require('../controllers/usersController'); return users.acceptTos(req, res); }catch(e){ console.error(e); res.status(500).json({ error: 'internal_error' }); }
});

router.post('/', roles.requireRole('admin'), users.create);
router.get('/', roles.requireRole('admin'), users.list);
router.get('/:id', roles.allowRoles(['admin','tutor','learner']), users.get);
router.put('/:id', roles.requireRole('admin'), users.update);
router.delete('/:id', roles.requireRole('admin'), users.delete);

module.exports = router;
