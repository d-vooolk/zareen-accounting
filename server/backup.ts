import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

// Копия базы без остановки приложения. Запускается по cron: node server/backup.ts <папка>
const KEEP = 60;
const dir = process.argv[2];
const source = process.env.DB_PATH;
if (!dir || !source) throw new Error('Нужны папка для копий и DB_PATH');

mkdirSync(dir, { recursive: true });
const file = join(dir, `zareen_${new Date().toISOString().replace(/[:.]/g, '-')}.db`);
const db = new DatabaseSync(source, { readOnly: true });
db.prepare('VACUUM INTO ?').run(file);
db.close();

const copy = new DatabaseSync(file, { readOnly: true });
const { n } = copy.prepare('SELECT count(*) AS n FROM orders').get() as { n: number };
copy.close();
console.log(`${file}: заказов ${n}`);

const old = readdirSync(dir).filter(f => /^zareen_.+\.db$/.test(f)).sort().slice(0, -KEEP);
for (const f of old) rmSync(join(dir, f));
