import { log } from '../../buzon/lib/log.ts';

log('info', 'arranque', { instancias: 2 });
log('warn', 'lento', { token: 'abc123' });
log('error', 'fallo', { cliente: 'cus_2' });
