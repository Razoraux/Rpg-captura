// Gerador aleatório com semente (mulberry32). Permite testes reproduzíveis.
export class RNG {
  constructor(seed = (Math.random() * 2 ** 32) >>> 0) { this.s = seed >>> 0; }
  next() {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(a, b) { return a + Math.floor(this.next() * (b - a + 1)); }
  chance(p) { return this.next() < p; }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
}

// Sequência fixa para testes: devolve os valores da lista em ordem.
export class FixedRNG extends RNG {
  constructor(values) { super(1); this.values = values; this.i = 0; }
  next() { const v = this.values[this.i % this.values.length]; this.i++; return v; }
}
