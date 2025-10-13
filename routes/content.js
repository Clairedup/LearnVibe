const express = require('express');
const router = express.Router();
const multer = require('multer');
const upload = multer({ dest: 'uploads/' });
const content = require('../controllers/contentController');
const auth = require('../middleware/auth');

// Upload content (requires auth and tutor/admin role)
const roles = require('../middleware/roles');
// Allow teachers, tutors and admins to upload (tests create 'teacher' accounts)
router.post('/upload', auth.required, roles.allowRoles(['teacher','tutor','admin']), upload.single('file'), content.upload);

// Get content metadata
router.get('/:id', content.get);
// Download and view endpoints for binary content
router.get('/:id/download', content.downloadContent);
router.get('/:id/view', content.viewContent);

// Signed download
router.get('/download-signed/:token', content.downloadSigned);

module.exports = router;
