import { Router } from 'express';
import { googleAuthService, googleOAuthConfig, googleProvider } from '../auth-container';
import { AuthController } from '../controllers/auth.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validateLoginPayload } from '../middlewares/validateAuth.middleware';
import { createGoogleAuthRouter } from './google-auth.routes';

const router = Router();

router.post('/login', validateLoginPayload, AuthController.login);
router.get('/me', authenticate, AuthController.me);
router.use('/google', createGoogleAuthRouter(googleOAuthConfig, googleProvider, googleAuthService));

export default router;
