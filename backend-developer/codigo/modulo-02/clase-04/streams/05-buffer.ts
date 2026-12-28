const b = Buffer.from('Hola, ñandú');
console.log(b, b.length, 'Hola, ñandú'.length);
console.log(b.toString('hex'), b.toString('base64'), b.toString('base64url'));
console.log(Buffer.from([0xfb, 0xff]).toString('base64'), Buffer.from([0xfb, 0xff]).toString('base64url'));
console.log(Buffer.byteLength('½ + ¼ = ¾'), '½ + ¼ = ¾'.length);

// slice no copia: comparte memoria
const original = Buffer.from('abcdef');
const vista = original.slice(0, 3);
vista[0] = 0x5a; // la Z
console.log(original.toString(), vista.toString());
const copia = Buffer.from(original.subarray(0, 3));
copia[0] = 0x59; // la Y
console.log(original.toString(), copia.toString());

// alloc rellena con ceros
console.log(Buffer.alloc(4));

// Un carácter UTF-8 cortado por la mitad
const euro = Buffer.from('€uro');
console.log(euro, JSON.stringify(euro.subarray(0, 2).toString()), JSON.stringify(Buffer.concat([euro.subarray(0, 2), euro.subarray(2)]).toString()));
