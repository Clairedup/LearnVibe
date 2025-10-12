const client = require('prom-client');
const collectDefaultMetrics = client.collectDefaultMetrics;
collectDefaultMetrics({ timeout: 5000 });

const uploadCounter = new client.Counter({ name: 'learnvibe_uploads_total', help: 'Total uploads' });
const downloadCounter = new client.Counter({ name: 'learnvibe_downloads_total', help: 'Total downloads' });
const flaggedCounter = new client.Counter({ name: 'learnvibe_flagged_total', help: 'Total flagged content' });
const contentProcessingHistogram = new client.Histogram({ name: 'learnvibe_content_processing_seconds', help: 'Content processing time seconds' });

module.exports = { client, uploadCounter, downloadCounter, flaggedCounter, contentProcessingHistogram };
