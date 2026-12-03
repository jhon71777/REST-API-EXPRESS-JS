import { Request, Response } from 'express';
import { loanService } from '../container';
import { ICreateLoanRequestDTO } from '../dtos/loan.dto';
import { authenticatedUser } from '../middlewares/auth.middleware';
import { parseLoanSearch } from '../middlewares/validateLoan.middleware';

export class LoanController {
  public static async createLoan(req: Request<Record<string, string>, unknown, ICreateLoanRequestDTO>, res: Response): Promise<void> {
    const loan = await loanService.createLoan(req.body, authenticatedUser(req).id);
    res.status(201).json({ success: true, data: loan });
  }

  public static async getLoansByFilter(req: Request, res: Response): Promise<void> {
    const loans = await loanService.getLoans(parseLoanSearch(req.query), authenticatedUser(req));
    res.status(200).json({ success: true, data: loans });
  }

  public static async getLoanById(req: Request<{ id: string }>, res: Response): Promise<void> {
    const loan = await loanService.getLoanDetail(req.params.id, authenticatedUser(req));
    res.status(200).json({ success: true, data: loan });
  }

  public static async acceptLoanInventory(req: Request<{ id: string }>, res: Response): Promise<void> {
    const loan = await loanService.acceptLoan(req.params.id, authenticatedUser(req));
    res.status(200).json({ success: true, data: loan });
  }
}
