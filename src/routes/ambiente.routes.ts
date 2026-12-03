import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { AmbienteController } from '../controllers/ambiente.controller';

const router = Router();
router.use(authenticate);

router.get('/', AmbienteController.getAmbientes);
router.post('/', authorize('ADMIN'), AmbienteController.createAmbiente);
router.patch('/:id', authorize('ADMIN'), AmbienteController.updateAmbiente);

export default router;