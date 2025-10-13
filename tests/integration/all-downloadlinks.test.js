'use strict';
// Entrypoint to run the signed-download and video-worker dry-run integration tests together.
// This file simply requires the other integration test files so Jest will execute them
// when you run: npx jest tests/integration/all-downloadlinks.test.js --runInBand

require('./downloadlinks.test.js');
require('./run-video-worker.test.js');
