import json, os
D='/home/claude/server/demo'; S='/home/claude/server/biz-pro-server'
os.makedirs(D+'/out', exist_ok=True)
INJ="<script>try{Object.defineProperty(navigator,'serviceWorker',{value:{register:function(){return Promise.resolve()}}})}catch(e){};window.fetch=function(u,o){return parent.FAKE.fetch(u,o)};window.confirm=function(){return true};window.claude={use:function(n){return new Promise(function(res){var k=0;(function w(){try{if(parent.claude){res(parent.claude.use(n));return}}catch(e){}if(++k>40)res(null);else setTimeout(w,250)})()})}};window.alert=function(m){console.log(m)};</script>"
def inject(h):
    i=h.index('<head>')+len('<head>'); assert i<3000, i
    return h[:i]+INJ+h[i:]
off=inject(open(S+'/public/index.html').read())
_a="FT = FIELD && localStorage.getItem('bizteam_token') ? 'bizteam_token' :"; assert off.count(_a)==1; off=off.replace(_a,"FT = FIELD && localStorage.getItem('bizteam_token_T') ? 'bizteam_token_T' :")
_a="const teamUrl = '/team/' +"; assert off.count(_a)==1; off=off.replace(_a,"const teamUrl = 'team.html' +")
open(D+'/out/office.html','w').write(off)
team=open(S+'/public/team/index.html').read()
for tag,name in (('T','team.html'),('C','customer.html'),('O','owner.html')):
    t=team.replace("localStorage.getItem('bizteam_token') || localStorage.getItem('bizpro_token') || ''","localStorage.getItem('bizteam_token_%s') || ''"%tag)
    t=t.replace("'bizteam_token'","'bizteam_token_%s'"%tag).replace("'bizpro_team'","'bizpro_team_%s'"%tag)
    t=t.replace('<link rel="manifest" href="/team/manifest.webmanifest">','').replace('href="/team/icon-192.png"','href="icon-192.png"')
    assert "'bizteam_token'" not in t
    _a="const fieldUrl = (act, t, o) => '/?field=1"; assert t.count(_a)==1; t=t.replace(_a,"const fieldUrl = (act, t, o) => 'office.html?field=1")
    open(D+'/out/'+name,'w').write(inject(t))
import shutil; shutil.copy(S+'/public/team/icon-192.png', D+'/out/icon-192.png')
import base64
LG='data:image/png;base64,'+base64.b64encode(open('/home/claude/logo/logo-256.png','rb').read()).decode()
def wrapmod(src): return 'function (require, module, exports) {\nconst __dirname = "";\n'+src+'\n}'
fake=open('/home/claude/server/test/fakedb.js').read(); app=open(S+'/app.js').read()
body=open(D+'/shell_head.html').read()+'<script>\n{\n'+open(D+'/shim.js').read()+'\nconst FAKEDB_SRC = '+wrapmod(fake)+';\nconst APPJS_SRC = '+wrapmod(app)+';\n'+'window.__ALARFA_LOGO = '+json.dumps(LG)+';\n'+open(D+'/boot.js').read()+'\n}\n</script>\n</body>\n</html>\n'
assert body.count('</script>')==1
open(D+'/out/index.html','w').write(body)
print({f:os.path.getsize(D+'/out/'+f) for f in os.listdir(D+'/out')})
