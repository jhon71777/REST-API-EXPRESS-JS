import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { DashboardController } from '../controllers/dashboard.controller';

const router = Router();
router.use(authenticate, authorize('ADMIN', 'INSTRUCTOR'));

router.get(['/resumen', '/summary', '/metrics'], DashboardController.getResumen);

export default router;
