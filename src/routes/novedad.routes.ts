import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { NovedadController } from '../controllers/novedad.controller';

const router = Router();
router.use(authenticate);

router.get('/', NovedadController.getNovedades);
router.post('/', NovedadController.createNovedad);
router.patch('/:id', authorize('ADMIN'), NovedadController.updateEstadoNovedad);

export default router;