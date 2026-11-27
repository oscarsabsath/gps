import 'dotenv/config';
import { buildApp } from './createApp';

const enableLiveRenfe = (process.env.ENABLE_LIVE_RENFE_GTFSRT ?? 'true') === 'true';

const app = buildApp({
  enableLiveRenfe,
  napApiKey: process.env.NAP_API_KEY,
});

if (!process.env.VERCEL && require.main === module) {
  const port = Number(process.env.PORT ?? 3001);
  const host = process.env.HOST ?? '0.0.0.0';

  app
    .listen({ port, host })
    .then((address) => {
      console.log(`🚆🚌 Transporte España API escuchando en ${address}`);
      console.log(`   Salud y conectores: http://localhost:${port}/api/health`);
    })
    .catch((err) => {
      console.error('Error al iniciar el servidor:', err);
      process.exit(1);
    });
}

export default app;
