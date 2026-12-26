const { loadEnvConfig } = require("@next/env");

loadEnvConfig(__dirname);

require("./.next/standalone/server.js");
