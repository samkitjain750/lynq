/** PM2 — run on server from /var/www/linkly/backend: pm2 start ecosystem.config.cjs */
module.exports = {
  apps: [
    {
      name: "linkly-api",
      cwd: "/var/www/linkly/backend",
      script: "dist/index.js",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "400M",
      env: {
        NODE_ENV: "production",
      },
    },
  ],
};
