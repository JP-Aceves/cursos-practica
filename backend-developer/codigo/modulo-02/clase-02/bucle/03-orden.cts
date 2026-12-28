setTimeout(() => console.log('setTimeout 0'), 0);
setImmediate(() => console.log('setImmediate'));
process.nextTick(() => console.log('nextTick'));
Promise.resolve().then(() => console.log('promesa'));
queueMicrotask(() => console.log('queueMicrotask'));
console.log('código síncrono');
