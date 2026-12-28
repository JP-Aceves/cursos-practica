const dia = new Date('2026-11-22');
const enMadrid = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'Europe/Madrid' });
const enLosAngeles = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'America/Los_Angeles' });
console.log('ISO:        ', dia.toISOString());
console.log('Madrid:     ', enMadrid.format(dia));
console.log('Los Angeles:', enLosAngeles.format(dia));
console.log('Sin zona:   ', dia.toLocaleDateString('es-ES', { dateStyle: 'long' }));
console.log('Temporal:   ', typeof Temporal);
