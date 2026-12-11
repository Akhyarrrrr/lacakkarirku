// Applies a SQL migration file to DATABASE_URL in one transaction (psql is not installed on the dev laptop).
import { readFileSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';
import { config } from 'dotenv';

config({ path: '.env.local', quiet: true });
config({ quiet: true });

const file = process.argv[2];
if (!file || !process.env.DATABASE_URL) throw new Error('usage: tsx scripts/apply-sql.ts <file.sql> (needs DATABASE_URL)');

const statements = readFileSync(file, 'utf8')
  .replace(/^\s*--.*$/gm, '')
  .split(/;\s*$/m)
  .map((s) => s.trim())
  .filter(Boolean);

const sql = neon(process.env.DATABASE_URL);
sql
  .transaction(statements.map((s) => sql.query(s)))
  .then(() => console.log(`applied ${statements.length} statements from ${file}`));
