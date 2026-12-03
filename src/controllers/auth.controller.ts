import { Request, Response } from 'express';
import { authService } from '../auth-container';
import { LoginDTO } from '../dtos/auth.dto';
import { authenticatedUser } from '../middlewares/auth.middleware';

export class AuthController {
  public static async login(req: Request<Record<string, string>, unknown, LoginDTO>, res: Response): Promise<void> {
    const result = await authService.login(req.body.email, req.body.password);
    res.set('Cache-Control', 'no-store').status(200).json({ success: true, data: result });
  }

  public static me(req: Request, res: Response): void {
    res.status(200).json({ success: true, data: authenticatedUser(req) });
  }
}
