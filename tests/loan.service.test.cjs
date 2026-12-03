const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');
const { LoanService } = require('../dist/src/services/loan.service');

const makeFixture = () => {
  const guard = { id: randomUUID(), rol: 'GUARDA' };
  const instructor = { id: randomUUID(), rol: 'INSTRUCTOR' };
  const loan = {
    id: '9223372036854775806',
    roomId: randomUUID(),
    guardaId: guard.id,
    instructorId: instructor.id,
    estado: 'PENDIENTE_APROBACION',
    numeroPc: 5
  };

  const repository = {
    async findById() { return { ...loan }; },
    async updateStatus(_id, expectedStatus, status) {
      if (loan.estado !== expectedStatus) return null;
      loan.estado = status;
      return { ...loan };
    }
  };

  return { guard, instructor, loan, service: new LoanService(repository) };
};

test('la cantidad inválida se rechaza antes de consultar el repositorio', async () => {
  const { guard, loan, service } = makeFixture();
  await assert.rejects(service.createLoan({ ...loan, numeroPc: 0 }, guard.id), { code: 'VALIDATION_ERROR' });
});

test('un instructor ajeno no puede ver ni aceptar el préstamo', async () => {
  const { instructor, loan, service } = makeFixture();
  const otherInstructor = { ...instructor, id: randomUUID() };
  await assert.rejects(service.getLoanDetail(loan.id, otherInstructor), { code: 'FORBIDDEN' });
  await assert.rejects(service.acceptLoan(loan.id, otherInstructor), { code: 'FORBIDDEN' });
  assert.equal(loan.estado, 'PENDIENTE_APROBACION');
});

test('dos solicitudes de aceptación producen un éxito y un conflicto', async () => {
  const { instructor, loan, service } = makeFixture();
  const attempts = await Promise.allSettled([
    service.acceptLoan(loan.id, instructor), service.acceptLoan(loan.id, instructor)
  ]);
  const success = attempts.find((item) => item.status === 'fulfilled');
  const failure = attempts.find((item) => item.status === 'rejected');
  assert.equal(success?.value.estado, 'APROBADO_Y_FIRMADO');
  assert.equal(failure?.reason.code, 'CONFLICT');
});
