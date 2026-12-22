/** PM2 on CloudPanel (lynq-backend user). Deploy script runs startOrReload. */
const os = require("os");
const path = require("path");

const siteRoot = path.join(os.homedir(), "htdocs/api.ly-nq.it");

module.exports = {
  apps: [
    {
      name: "lynq-api",
      cwd: siteRoot,
      script: "index.js",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "512M",
      exp_backoff_restart_delay: 200,
      env: {
        NODE_ENV: "production",
      },
    },
  ],
};
