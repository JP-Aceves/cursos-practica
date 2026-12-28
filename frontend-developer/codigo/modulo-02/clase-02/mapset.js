const m = new Map();
m.set(1, "número");
m.set("1", "texto");
console.log(m.size, m.get(1), m.get("1"));
m.set("a", 1).set("b", 2);
console.log(m.has("a"), m.delete("a"), m.size);
console.log(m);

const o = {};
o[1] = "número";
o["1"] = "texto";
console.log(Object.keys(o), o[1]);

const s = new Set([1, 2, 2, 3, 3, 3]);
console.log(s, s.size);
console.log([...new Set(["ficción", "programación", "ficción"])]);
s.add(4);
console.log(s.has(4), s.delete(1), s.size);

const dos = new Set([{ id: 1 }, { id: 1 }]);
console.log(dos.size);
const mismo = { id: 1 };
console.log(new Set([mismo, mismo]).size);
console.log(new Set([NaN, NaN]).size, [NaN].includes(NaN), [NaN].indexOf(NaN));

const a = new Set([1, 2, 3]);
const b = new Set([2, 3, 4]);
console.log(a.union(b), a.intersection(b), a.difference(b));
