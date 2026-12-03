import { ICreateLoanDTO } from '../dtos/loan.dto';

export type LoanStatus = 'PENDIENTE_APROBACION' | 'APROBADO_Y_FIRMADO';

export interface Loan extends ICreateLoanDTO {
  id: string;
  estado: LoanStatus;
  createdAt: string;
  acceptedAt: string | null;
}

export interface LoanOwnership {
  guardaId?: string;
  instructorId?: string;
}

export interface LoanSearch {
  roomId?: string;
  roomName?: string;
  startDate?: Date;
  endDateExclusive?: Date;
}

export interface LoanFilters extends LoanOwnership, LoanSearch {}

export interface LoanRepository {
  create(input: ICreateLoanDTO): Promise<Loan>;
  findAll(filters: LoanFilters): Promise<Loan[]>;
  findById(id: string): Promise<Loan | null>;
  isActiveInstructor(id: string): Promise<boolean>;
  isOperationalRoom(id: string): Promise<boolean>;
  updateStatus(
    id: string,
    expectedStatus: LoanStatus,
    status: LoanStatus
  ): Promise<Loan | null>;
}
