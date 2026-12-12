import { createApp } from './app';
import { env } from './config/env';
import { initializeDatabase, prisma } from './config/prisma';

async function startServer(): Promise<void> {
  await initializeDatabase();
  const app = createApp();

  const server = app.listen(env.PORT, () => {
    console.log(`Server running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async () => {
    server.closeAllConnections();
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
