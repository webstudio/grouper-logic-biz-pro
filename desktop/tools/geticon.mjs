import * as ResEdit from 'resedit'; import * as PE from 'pe-library'; import fs from 'fs';
const exe = PE.NtExecutable.from(fs.readFileSync(process.argv[2]), { ignoreCert: true }); const res = PE.NtExecutableResource.from(exe);
const icons = res.entries.filter(e => e.type === 3); let best = null;
for (const e of icons) { const b = Buffer.from(e.bin); if (!best || b.length > best.length) best = b; }
fs.writeFileSync(process.argv[3], best); console.log('icons', icons.length, 'largest bytes', best.length, best.slice(1, 4).toString());
