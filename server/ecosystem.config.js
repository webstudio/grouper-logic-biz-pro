// pm2 start ecosystem.config.js   – keeps Biz Pro running and restarts it after a reboot
module.exports = { apps: [{ name: 'bizpro', script: 'server.js', instances: 1, autorestart: true, max_memory_restart: '400M', env: { NODE_ENV: 'production' } }] };
