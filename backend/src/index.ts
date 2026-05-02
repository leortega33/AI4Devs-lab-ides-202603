import { Request, Response, NextFunction } from 'express';
import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

import candidateRoutes from './routes/candidateRoutes';
import { errorHandler } from './middlewares/errorHandler';

dotenv.config();

const prisma = new PrismaClient();

export const app = express();
export default prisma;

const port = 3010;

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (_req: Request, res: Response) => {
  res.send('Hola LTI!');
});

app.use('/candidates', candidateRoutes);

app.use(errorHandler);

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
  });
}
