// Деплой с рабочего компьютера: проверяет, что всё запушено, и запускает deploy.sh на сервере
import { execFileSync, spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';

const host = process.env.DEPLOY_HOST ?? 'root@93.125.12.160';
const key = process.env.DEPLOY_KEY ?? join(homedir(), '.ssh', 'vdf_deploy');
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

function stop(message) {
  console.error(message);
  process.exit(1);
}

if (git('status', '--porcelain')) stop('Есть незакоммиченные изменения. Сначала закоммитьте и запушьте их.');
git('fetch', '-q', 'origin', 'main');
if (git('rev-parse', 'HEAD') !== git('rev-parse', 'origin/main')) {
  stop('Текущая версия не совпадает с origin/main. Сначала запушьте изменения.');
}

const { status } = spawnSync(
  'ssh',
  ['-i', key, '-o', 'IdentitiesOnly=yes', '-o', 'BatchMode=yes', host, 'bash /var/www/zareen/deploy/deploy.sh'],
  { stdio: 'inherit' },
);
process.exit(status ?? 1);
