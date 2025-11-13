const express = require('express');
const path = require('path');
const app = express();
const defaultPort = Number(process.env.PORT || 3002);
const fallbackPort = Number(process.env.FALLBACK_PORT || 30020);
const bindHosts = [process.env.HOST || '127.0.0.1', '0.0.0.0'];

app.use(express.static(path.join(__dirname)));

console.log('frontend: pid=', process.pid);
console.log('frontend: network interfaces=', require('os').networkInterfaces());

async function tryListen(port) {
	for (const host of bindHosts) {
		try {
			await new Promise((resolve, reject) => {
				const s = app.listen(port, host, () => {
					try {
						const addr = s.address();
						console.log(`Minimal frontend static server listening on http://${addr.address}:${addr.port}`);
					} catch (e) {
						console.log(`Minimal frontend static server listening on port ${port}`);
					}
					// keep server running; resolve to indicate success
					resolve();
				});
				s.on('error', (err) => {
					reject(err);
				});
			});
			return { port, host, ok: true };
		} catch (err) {
			console.error(`frontend: failed to bind ${host}:${port} ->`, err && err.message);
			// try next host
		}
	}
	return { ok: false };
}

(async function start() {
	console.log(`frontend: attempting default port ${defaultPort}`);
	let r = await tryListen(defaultPort);
	if (!r.ok) {
		console.log(`frontend: default port ${defaultPort} failed; attempting fallback port ${fallbackPort}`);
		r = await tryListen(fallbackPort);
		if (!r.ok) {
			console.error('frontend: failed to bind on both ports. Exiting.');
			process.exit(1);
		}
	}
})();
