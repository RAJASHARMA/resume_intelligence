import 'dotenv/config';
import app from './app';

const port = Number(process.env.PORT ?? 5000);

const startServer = async (): Promise<void> => {
  try {
    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  } catch (error) {
    console.error(
      'Failed to start server:',
      error instanceof Error ? error.message : String(error),
    );
    process.exit(1);
  }
};

void startServer();
