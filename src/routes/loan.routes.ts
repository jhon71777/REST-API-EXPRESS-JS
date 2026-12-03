import { Router } from 'express';
import { LoanController } from '../controllers/loan.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { validateLoanIdParameter, validateLoanPayload } from '../middlewares/validateLoan.middleware';

const router = Router();

router.use(authenticate);
router.get(['/', '/search', '/history'], LoanController.getLoansByFilter);
router.post('/', authorize('GUARDA'), validateLoanPayload, LoanController.createLoan);
router.get('/:id', validateLoanIdParameter, LoanController.getLoanById);
router.put('/:id/accept', authorize('INSTRUCTOR'), validateLoanIdParameter, LoanController.acceptLoanInventory);

export default router;
