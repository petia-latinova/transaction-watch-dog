import 'dotenv/config';
import app from './app.js';
import { sequelize } from './config/database.js';
import { RuleService } from './services/RuleService.js';
import EthereumMonitor from './services/EthereumMonitor.js';

const PORT = process.env.PORT || 3000;

async function bootstrap() {
  await sequelize.authenticate();

  // Load rules into memory
  await RuleService.loadRules();

  // Start blockchain monitoring
  EthereumMonitor.start();

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

bootstrap();
