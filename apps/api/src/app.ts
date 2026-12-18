import cors from 'cors';
import express, { type Request, type Response } from 'express';

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (_request: Request, response: Response) => {
  response.json({
    message: 'Resume Intelligence API Running!',
  });
});

export default app;
