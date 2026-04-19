const http = require('http');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const host = () => process.env.COMFY_HOST;

function httpRequest(options, body) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

async function uploadImageToComfy(filePath) {
  return new Promise((resolve, reject) => {
    const filename = path.basename(filePath);
    const fileBuffer = fs.readFileSync(filePath);
    const boundary = `----FormBoundary${uuidv4().replace(/-/g, '')}`;

    const header =
      `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="image"; filename="${filename}"\r\n` +
      `Content-Type: image/png\r\n\r\n`;
    const footer = `\r\n--${boundary}\r\n` +
      `Content-Disposition: form-data; name="type"\r\n\r\ninput\r\n` +
      `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="overwrite"\r\n\r\ntrue\r\n` +
      `--${boundary}--\r\n`;

    const body = Buffer.concat([
      Buffer.from(header),
      fileBuffer,
      Buffer.from(footer),
    ]);

    const [hostname, port] = host().split(':');
    const options = {
      hostname,
      port: port || 8188,
      path: '/upload/image',
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Content-Length': body.length,
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch {
          reject(new Error(`ComfyUI upload failed: ${data}`));
        }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

async function submitPrompt(workflow) {
  const clientId = uuidv4();
  const [hostname, port] = host().split(':');

  const payload = JSON.stringify({
    client_id: clientId,
    prompt: workflow,
    extra_data: { extra_pnginfo: { workflow } },
  });

  const result = await httpRequest(
    {
      hostname,
      port: port || 8188,
      path: '/prompt',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) },
    },
    payload
  );

  if (!result.body?.prompt_id) {
    throw new Error(`ComfyUI rejected prompt: ${JSON.stringify(result.body)}`);
  }

  return { promptId: result.body.prompt_id, clientId };
}

async function getHistory(promptId) {
  const [hostname, port] = host().split(':');
  const result = await httpRequest({ hostname, port: port || 8188, path: `/history/${promptId}`, method: 'GET' });
  return result.body;
}

module.exports = { uploadImageToComfy, submitPrompt, getHistory };
