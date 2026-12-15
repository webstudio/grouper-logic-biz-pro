const path=require('path');const {createApp}=require('../biz-pro-server/app');const db=require('./fakedb')();
createApp(db,{jwtSecret:'y'.repeat(40),publicDir:path.join(__dirname,'../biz-pro-server/public')}).listen(4556,()=>console.log('ok'));
