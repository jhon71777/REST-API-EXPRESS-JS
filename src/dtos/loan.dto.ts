export interface ICreateLoanRequestDTO {
  roomId: string;
  instructorId: string;
  numeroPc: number;
}

export interface ICreateLoanDTO extends ICreateLoanRequestDTO {
  guardaId: string;
}
