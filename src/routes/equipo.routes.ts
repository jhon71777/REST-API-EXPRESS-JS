import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { EquipoController } from '../controllers/equipo.controller';

const router = Router();
router.use(authenticate);

router.get('/', EquipoController.getEquipos);
router.post('/', authorize('ADMIN'), EquipoController.createEquipo);
router.patch('/:id', authorize('ADMIN'), EquipoController.updateEquipo);

export default router;
