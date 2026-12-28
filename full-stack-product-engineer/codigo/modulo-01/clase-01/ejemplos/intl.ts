const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
console.log(JSON.stringify(euros.format(19.99)));
console.log(euros.format(1234.5));
console.log(euros.format(12345.6));
console.log(euros.format(0.1 + 0.2));
console.log(new Intl.NumberFormat('en-US', { style: 'currency', currency: 'EUR' }).format(12345.6));
