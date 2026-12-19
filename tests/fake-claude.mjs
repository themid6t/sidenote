// Stand-in for `claude -p --input-format stream-json`, so CI can test on every OS without an account.
// FAKE_ANSWER (a JSON array of chunks) scripts the answer: each chunk streams as a delta, 300 ms apart.
import readline from 'node:readline';

const out = (o) => process.stdout.write(`${JSON.stringify(o)}\n`);
const scripted = process.env.FAKE_ANSWER && JSON.parse(process.env.FAKE_ANSWER);
let turn = 0;
let mode = process.argv[process.argv.indexOf('--permission-mode') + 1]; // reported in the answer, so tests can check it
readline.createInterface({ input: process.stdin }).on('line', async (line) => {
  const msg = JSON.parse(line);
  if (msg.request?.subtype === 'set_permission_mode') mode = msg.request.mode;
  if (msg.type !== 'user') return;
  const told = JSON.stringify(msg.message.content).match(/Permissions are on \\"([^\\]+)\\"/)?.[1]; // a mode note sidenote added
  const chunks = scripted || [`FAKE ANSWER turn=${++turn} mode=${mode}${told ? ` told=${told}` : ''}`];
  for (const text of chunks) {
    out({ type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text } } });
    if (scripted) await new Promise((r) => setTimeout(r, 300));
  }
  out({ type: 'result', subtype: 'success', is_error: false, result: chunks.join('') });
});
