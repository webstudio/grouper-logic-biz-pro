import * as ResEdit from 'resedit';
import * as PE from 'pe-library';
import fs from 'fs';
const exe = process.argv[2], ico = process.argv[3];
const data = fs.readFileSync(exe);
const exeObj = PE.NtExecutable.from(data, { ignoreCert: true });
const res = PE.NtExecutableResource.from(exeObj);
const iconFile = ResEdit.Data.IconFile.from(fs.readFileSync(ico));
const groups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
const gid = groups.length ? groups[0].id : 1, lang = groups.length ? groups[0].lang : 1033;
ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, gid, lang, iconFile.icons.map(i => i.data));
const vi = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0] || ResEdit.Resource.VersionInfo.createEmpty();
vi.setFileVersion(1, 0, 8, 0, 1033); vi.setProductVersion(1, 0, 8, 0, 1033);
vi.setStringValues({ lang: 1033, codepage: 1200 }, {
  FileDescription: 'Grouper Logic Biz Pro', ProductName: 'Grouper Logic Biz Pro', CompanyName: 'Grouper Logic',
  LegalCopyright: '© 2026 Grouper Logic – www.grouperlogic.com', OriginalFilename: 'Grouper Logic Biz Pro.exe', InternalName: 'Grouper Logic Biz Pro',
  FileVersion: '1.0.8', ProductVersion: '1.0.8' });
vi.outputToResourceEntries(res.entries);
res.outputResource(exeObj);
fs.writeFileSync(exe, Buffer.from(exeObj.generate()));
console.log('icon + version set');
