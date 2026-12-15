// Minimal in-memory stand-in for the MongoDB driver calls the server uses (tests only)
const clone = (o) => o == null ? o : JSON.parse(JSON.stringify(o, (k, v) => v), (k, v) => (typeof v === 'string' && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(v) ? new Date(v) : v));
function match(d, f) {
  return Object.entries(f || {}).every(([k, c]) => {
    const v = d[k];
    if (c && typeof c === 'object' && !Array.isArray(c) && !(c instanceof Date)) {
      if ('$gt' in c) return v > c.$gt;
      if ('$in' in c) return c.$in.includes(v);
      if ('$ne' in c) return v !== c.$ne;
    }
    return v === c;
  });
}
function setPath(d, k, v) { const ps = k.split('.'); let o = d; for (let i = 0; i < ps.length - 1; i++) { o[ps[i]] = o[ps[i]] || {}; o = o[ps[i]]; } o[ps[ps.length - 1]] = v; }
function applyUpd(d, u) {
  if (u.$set) for (const [k, v] of Object.entries(u.$set)) setPath(d, k, clone(v));
  if (u.$push) for (const [k, v] of Object.entries(u.$push)) { d[k] = d[k] || []; (v && v.$each ? v.$each : [v]).forEach(x => d[k].push(clone(x))); }
  if (u.$inc) for (const [k, n] of Object.entries(u.$inc)) d[k] = (d[k] || 0) + n;
}
class Coll {
  constructor() { this.m = new Map(); }
  async createIndex() { }
  async countDocuments(f) { return [...this.m.values()].filter(d => match(d, f)).length; }
  async findOne(f) { const d = [...this.m.values()].find(x => match(x, f)); return d ? clone(d) : null; }
  find(f, o) { const arr = [...this.m.values()].filter(d => match(d, f)).map(clone); return { toArray: async () => arr }; }
  async insertOne(d) { if (this.m.has(d._id)) throw new Error('dup'); if (d.email && [...this.m.values()].some(x => x.email === d.email)) throw new Error('dup email'); this.m.set(d._id, clone(d)); return { insertedId: d._id }; }
  async updateOne(f, u, o = {}) { let d = [...this.m.values()].find(x => match(x, f)); if (!d) { if (!o.upsert) return { matchedCount: 0 }; d = Object.assign({}, f); this.m.set(d._id, d); } applyUpd(d, u); return { matchedCount: 1 }; }
  async deleteOne(f) { const d = [...this.m.values()].find(x => match(x, f)); if (d) this.m.delete(d._id); return { deletedCount: d ? 1 : 0 }; }
  async bulkWrite(ops) { for (const op of ops) await this.updateOne(op.updateOne.filter, op.updateOne.update, { upsert: op.updateOne.upsert }); return {}; }
  async findOneAndUpdate(f, u, o) { await this.updateOne(f, u, o); return this.findOne(f); }
}
module.exports = () => { const cs = {}; return { collection: (n) => cs[n] || (cs[n] = new Coll()), _cs: cs }; };
