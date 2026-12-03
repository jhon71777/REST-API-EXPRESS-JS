import express from 'express';
import cors from 'cors';
import apiRouter from './routes';
import { requestLogger } from './middlewares/logger.middleware';
import { globalErrorHandler } from './middlewares/errorHandler.middleware';

const app = express();

app.use(requestLogger);
app.use(cors());
app.use(express.json());

app.get('/api/v1/health', (_req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'ControlLabs API operando correctamente',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/v1', apiRouter);
app.use((_req, res) => {
  res.status(404).json({ success: false, code: 'NOT_FOUND', error: 'Ruta no encontrada.' });
});
app.use(globalErrorHandler);

export default app;
