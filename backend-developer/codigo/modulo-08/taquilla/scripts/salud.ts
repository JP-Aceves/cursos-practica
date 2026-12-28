// Comprobador del healthcheck: sale con 0 si /health responde 2xx y con 1 si no.
const r = await fetch('http://127.0.0.1:3000/health');
process.exit(r.ok ? 0 : 1);
