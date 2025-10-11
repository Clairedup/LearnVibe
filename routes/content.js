'use strict';

const express = require('express');
const router = express.Router();
const contentController = require('../controllers/contentController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// Teachers upload content
router.post('/upload', authorize('teacher'), contentController.uploadContent);

// list all content (for frontend quick checks) - authenticated users can view basic list
router.get('/', contentController.listAll);

// Assign content to subject/grade/school/user (teacher or admin)
router.post('/:id/assign', authorize(['teacher','admin']), contentController.assignContent);

// Students (or any authenticated user) list their assigned content
router.get('/my', contentController.listAssignedForUser);

// content metadata
router.get('/:id/meta', contentController.getMeta);

// similarity search
router.post('/search-similar', contentController.searchSimilar);

// Serve file downloads (ensure proper auth checks in controller)
router.get('/:id/download', contentController.downloadContent);

// View (watermarked for PDFs) or stream content for viewing
router.get('/:id/view', contentController.viewContent);

module.exports = router;
