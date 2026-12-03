import { AuthenticatedUser } from '../auth/authenticated-user';
import { ICreateLoanRequestDTO } from '../dtos/loan.dto';
import { DomainError } from '../errors/domain.error';
import { Loan, LoanOwnership, LoanRepository, LoanSearch } from '../repositories/loan.repository';

export class LoanService {
  constructor(private readonly repository: LoanRepository) {}

  public async createLoan(input: ICreateLoanRequestDTO, guardId: string): Promise<Loan> {
    if (!Number.isInteger(input.numeroPc) || input.numeroPc < 1 || input.numeroPc > 2147483647) {
      throw new DomainError('VALIDATION_ERROR', 'El número de PCs debe ser un entero positivo válido.');
    }

    const roomId = input.roomId.toLowerCase();
    const instructorId = input.instructorId.toLowerCase();
    if (!(await this.repository.isActiveInstructor(instructorId))) {
      throw new DomainError('VALIDATION_ERROR', 'Selecciona un instructor activo.');
    }
    if (!(await this.repository.isOperationalRoom(roomId))) {
      throw new DomainError('VALIDATION_ERROR', 'Selecciona un ambiente operativo.');
    }

    return this.repository.create({ roomId, instructorId, guardaId: guardId, numeroPc: input.numeroPc });
  }

  public getLoans(filters: LoanSearch, actor: AuthenticatedUser): Promise<Loan[]> {
    return this.repository.findAll({ ...filters, ...this.ownership(actor) });
  }

  public async getLoanDetail(id: string, actor: AuthenticatedUser): Promise<Loan> {
    const loan = await this.repository.findById(id);
    if (!loan) throw new DomainError('NOT_FOUND', 'Préstamo no encontrado.');

    const { instructorId, guardaId } = this.ownership(actor);
    if ((instructorId && loan.instructorId !== instructorId) || (guardaId && loan.guardaId !== guardaId)) {
      throw new DomainError('FORBIDDEN', 'El préstamo no está asociado a tu cuenta.');
    }
    return loan;
  }

  public async acceptLoan(id: string, actor: AuthenticatedUser): Promise<Loan> {
    if (actor.rol !== 'INSTRUCTOR') {
      throw new DomainError('FORBIDDEN', 'Solo el instructor asignado puede aceptar el préstamo.');
    }
    await this.getLoanDetail(id, actor);
    const loan = await this.repository.updateStatus(id, 'PENDIENTE_APROBACION', 'APROBADO_Y_FIRMADO');
    if (!loan) throw new DomainError('CONFLICT', 'El préstamo ya fue aceptado.');
    return loan;
  }

  private ownership(actor: AuthenticatedUser): LoanOwnership {
    if (actor.rol === 'INSTRUCTOR') return { instructorId: actor.id };
    if (actor.rol === 'GUARDA') return { guardaId: actor.id };
    return {};
  }
}
