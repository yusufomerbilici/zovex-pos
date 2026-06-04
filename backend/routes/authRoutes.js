const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const verifyToken = require('../middleware/authMiddleware');

router.post('/register', authController.register);
router.post('/change-password', verifyToken, authController.changePassword);
router.post('/login', authController.login);
router.get('/staff', verifyToken, authController.getStaff);
router.post('/staff', verifyToken, authController.addStaff);
router.delete('/staff/:id', verifyToken, authController.deleteStaff);

module.exports = router;
