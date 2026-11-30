import { config } from '../config';
import pool from '../database';
import { seedDemoData } from './seed/workspace';

seedDemoData()
  .then(({ accounts }) => {
    console.log('[seed] accounts (passwords from .env, or generated now and shown only once):');
    for (const account of accounts) {
      console.log(`  ${account.username.padEnd(10)} ${account.role.padEnd(8)} ${account.password}`);
    }
    if (config.demo.loginEnabled) {
      console.log(`[seed] guest entry signs visitors in as "${config.demo.username}" with no password`);
    }
  })
  .catch((err: Error) => {
    console.error(`[seed] ${err.stack ?? err.message}`);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
