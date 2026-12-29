import cors from 'cors';
import express, { type Request, type Response } from 'express';
import swaggerUi from 'swagger-ui-express';

import { openApiDocument } from './openapi';
import authRouter from './routes/auth.Routes';
import resumeRouter from './routes/resume.Routes';
import { authenticate } from './middleware/authenticate';

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/openapi.json', (_request, response) => {
  response.json(openApiDocument);
});
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));
app.use('/api/auth', authRouter);
app.use('/api/resumes', authenticate, resumeRouter);

app.get('/health', (_request: Request, response: Response) => {
  response.json({ status: 'ok' });
});

export default app;
