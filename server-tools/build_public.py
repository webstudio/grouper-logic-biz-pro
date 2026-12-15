s=open('/home/claude/biz/index.html').read()
FIELD_TOKEN = "(function(){try{if(new URLSearchParams(location.search).get('field')){var t=localStorage.getItem('bizteam_token');if(t&&localStorage.getItem('bizpro_token')!==t){localStorage.setItem('bizpro_token',t);localStorage.removeItem('bizpro_user');}}}catch(e){}})();\n"
sync=open('/home/claude/server/biz-pro-server/sync.js').read()+'\n'+open('/home/claude/server/biz-pro-server/support.js').read()+'\n'+open('/home/claude/server/biz-pro-server/subs.js').read()+'\n'+open('/home/claude/server/biz-pro-server/field.js').read()
assert '</script' not in sync
a="  window.__QP_DEMO = true;\n"
assert s.count(a)==1
# on your own server (top-level page, not inside claude.ai): no demo data, real downloads, real print and dialogs
s=s.replace(a,"  if (window.top === window.self && !window.claude) return;\n"+a)
i=s.rindex('</body>')
s=s[:i]+'<script>\n'+sync+'\n</script>\n'+s[i:]
open('/home/claude/server/biz-pro-server/public/index.html','w').write(s)
print('built',len(s))
