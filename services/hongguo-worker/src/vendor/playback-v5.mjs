// SPDX-License-Identifier: GPL-3.0-only
// v04.10.03 request and playback V5 signing adapted from:
// beilunyang/openhongguo v0.4.1 (commit cac5dbc0, 2026-11-24, Apache-2.0),
// internal/protocol/sign/{f13_v5,gorgon,helios,medusa_v5,medusa_device,playback_v5,playback_v5_aes,request}.go,
// combined in this isolated GPL-3.0-only backend service (see NOTICE.txt).
// Public wire constants only; no captured sessions, account tokens, or binary SDK.
import crypto from 'node:crypto';
import { Buffer } from 'node:buffer';
import { gunzipSync } from 'node:zlib';

const APP_ID = '8662';
export const PLAYBACK_V5_LICENSE = '646637794';
export const MEDUSA_V5_SDK_CODE = 0x040a0300;
export const MEDUSA_DEVICE_STATUS = 369;
export const MEDUSA_EMULATOR_STATUS = 377;
export const MEDUSA_EMULATOR_FLAGS = Buffer.from([0x08, 0, 0, 0, 0, 0, 0, 0]);
// Dec 2026 upstream rejects non-zero device risk bits (0x04 0x05) in x-medusa field 10 / x-gorgon bytes 4-5 with an empty 200 body; clean device flags are all zero.
export const MEDUSA_DEVICE_FLAGS = Buffer.from([0, 0, 0, 0, 0, 0, 0, 0]);

const PLAYBACK_V5_MAGIC = Buffer.from('2d4b4fca49750d433fb5ae2c226dcc56', 'hex');
const PLAYBACK_V5_SIGN_KEY = Buffer.from('b23c2a470a20d105dc3f8c4438f8272ed46d6c89ffdcdedd5108698d26e9489d', 'hex');
const PLAYBACK_V5_SBOX = Buffer.from(
  '53290fe9e51f316f90f74a7e034d367784ab49237cd0135cdc632c322fd3be0e2624a417ecd9151a7ff64f60730a87f9445ec6ada2f865d22b696c4188f24c0d' +
  'f37b75510b939f6bc2fe6883e68bc8c722181ba0bdb08c9871b50c9a16b46eea8eed20ba4b8a14e0fcf1468dbbef05a93e5a9d7dcf06898635c1fd99f5de287a' +
  '80c594daaab19b6279fbd75070cb52eb2555c456e39e7839853874e2f0013ac0b64742d8ca10e4b79c955de8b843ce4ed464a6a72ed508091c92e7b3eedd1e1d' +
  'd12afac321618fa3d65f9167c982f43d66a53c6a1997585b346dbf9672ff37cdbc073b2dae11453304df00815476b2a13fccdb30b957a8acafe1274002485912' +
  '38922563e36406d37a24100b7902a028044e218453c2a399199c9d13dc40c55ba67e502273850ebdc1a2e2188b8f2d9e3cb909b8c46a2a9f4a6dd93007eafa65' +
  'b7b3a881aa908cc74f0ad76bbbb58617c37012ca05a469fd44e62eecf1e4272ce860c0ae5eadf99b20d8f0234174006f3f110d7657d01645d4eff8f71471cbfe' +
  '1cb2f52648727bf3c9de55153e031b4d61757db63dbf7782eeafe9018a8891362fb14759ac32bab03b349aeb5a377c5156be4c8dfbe13a684bda39cf836697c8' +
  '94545fe0f2491acea9fc6252f4ff1e0fe72bd2df6e67a7f635e5bcc6d1a5dd951d89960887a18eb40c785cdb1f80ed42299333ab98cdd67f316cd54346585dcc' +
  'd759fb722789b08807cc0fda293f7e5e1819bb0353517020b31d3d00374952bea2c421e862040a9ec892a05b266b7a0d0cc316f483b81af39715657ffe32ad8d' +
  'e0c13077646035236ee5363e5f900e9a7cf850a81cd9960b6df73317226f99eaa6fff15cec34acb98246639b918ab2851466a7cdfc4ad1b52c2ae95a58d3734e' +
  '47ddd5b7560193f644ef9c408b7dee39b4d6aabf4de761e3252d4c7ba3843187745d55e6a5db05d42b45caed43c0c5d0b64bfa9d94a4a9d8f2f0e1a108dcfd28' +
  '8fd2bc1fc7bd675412138169cb09249875ba3b68cfb11180afae104fc9789571c6dfce02413886796ae21e3c488cc21b9f423a066c2eabf98e2fdeeb5776e4f5' +
  'd09a515ba58cbbab3e37b09fd4f6d9244df80512e84cd7956be301cf64f1429d58577cc241f3a2c655144f81aaf95a4e108da894b38970561ae9002619fbbac9' +
  '1fa922ed202bfc62cb08e0de2a7f3631435f8b47c8a3c563b4db4071ce74c46da6fa696a9e282d1e825d663b93bfd56c48dce1884bb10fccea063929f746443f' +
  'd830a4232e53da21a1f2d1bdfebc3a02c10a1b8ad31d04fd616590d272ac737e98eb33af60528716bee78ec0ee8699031177277d9cff32542c67caf5f4459168' +
  '1335ae0e178f3409a7803db83892dde5b9b7f0c750e24aef077badd678a09b850b84ec1597e4963cb5e675df1c0d6fb618496ecd76c35c798325590c2fb27a5e',
  'hex'
);

const BRANCH0_TT = [
  0xebb64faf, 0x07aadcc2, 0xcf3187bf, 0xe01138ff, 0x6d0bfcff, 0x5a30a3be, 0xb41ad638, 0x34180eb8,
  0xf233eb6f, 0xb1a584cc, 0xccc30dc7, 0x47d1db51, 0xd55653de, 0x70a84fa1, 0x57473c12, 0xf76f0288,
  0x2c077f0a, 0xda0dcad0, 0xfbb86f6c, 0xfdc4cf00, 0x688a020d, 0xe676c6a6, 0x8cd6338b, 0x1a3c8d0e,
  0xcce8b06b, 0x6ad0ed0b, 0xa0522717, 0xdc71ac83, 0x2285db71, 0xd5b4dda6, 0x736f8650, 0x6560306c,
  0x617ce2a6, 0xe423417e, 0x0a40e143, 0x544e4032, 0x88dffb2a, 0x716c1ae0, 0x4c467a88, 0x05b23bb3,
  0xe1d0b866, 0xbaa3dcb8, 0xae3374d3, 0xc3381a50, 0x1702f75b, 0xfe6da368, 0xf0b4cf48, 0x4e0ffbb8,
  0x72aad10d, 0x26c53a3d, 0xf2bce0f6, 0xb4557581, 0x4a257fdd, 0x8c3182a2, 0xab0b3b86, 0x3d5dfb14,
  0x4f103634, 0xd37b52d7, 0x444eff16, 0xeb0a33d1, 0x6ca86f6e, 0x00284ba7, 0x08387cfa, 0x5fb37586,
];

const F13_V5_IV = [0x79e0f2fb, 0xc8b52570, 0xebc2f8cd, 0x7c104d93];
const F13_V5_FINAL = [0x19be4866, 0xe85986b4, 0xe19b326e, 0x71d1d7d4];
const F13_V5_PAD = [0x84, 0x96, 0x77, 0x9d, 0xd4, 0x15, 0x0b, 0xf8];
const F13_V5_K = [
  0xa7aefe20, 0x7149f1d6, 0x47e4ca07, 0xe9b58f67, 0x93b924de, 0xc614d0f5, 0x38afe0ef, 0xb2bbad73,
  0xe24444c3, 0x9d3aec9b, 0xdf7b37e4, 0xd8b16d40, 0xf8ac31b8, 0x76b9a90b, 0x31d833ee, 0x953fce64,
  0x6a6b2b48, 0x8c138276, 0x6d24a010, 0x18da124b, 0xbbeb82ee, 0x39f7ea56, 0x149f4fe1, 0x229946bc,
  0x0327f309, 0xf4f50e66, 0x62d569aa, 0x78419f92, 0x4db088a7, 0x7430a018, 0xf31d88f4, 0x2f4ed651,
  0x9b13fe59, 0x45c5910d, 0x374bf0ec, 0xd5a5b69e, 0xefaceb16, 0x714f4811, 0x4c98233b, 0xc9e6e7b1,
  0xd0623b3f, 0xdf5e4f6f, 0xccb31244, 0xaddab856, 0x6faf9c9e, 0x62804e10, 0x6fa7e29d, 0x7e429d51,
  0xcdb31e01, 0xb339e419, 0xe497a8a3, 0xebeca6bc, 0x1746cd57, 0xfbf4f54a, 0xd5ea2a8b, 0xb4f02ed2,
  0x0512b192, 0xefad4d29, 0xd59bec05, 0x2a1436e2, 0xfaea73c1, 0x1ebdbae8, 0x8ff257bd, 0x2d59351d,
];
const F13_V5_ORDER = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
  0, 10, 5, 14, 3, 4, 15, 13, 6, 1, 12, 8, 9, 7, 11, 2,
  8, 10, 3, 1, 14, 3, 7, 2, 5, 0, 13, 9, 11, 4, 15, 12,
  8, 9, 15, 10, 2, 6, 5, 13, 13, 1, 7, 3, 11, 14, 4, 12,
];
const F13_V5_SHIFT = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];

const UNRESERVED = new Set(
  [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_.!~*\'()'].map(ch => ch.charCodeAt(0))
);

const md5 = value => crypto.createHash('md5').update(value).digest();
const u32 = value => Number(value) >>> 0;
const rol32 = (value, count) => {
  const n = count & 31, x = u32(value);
  return n === 0 ? x : u32((x << n) | (x >>> (32 - n)));
};
const ror32 = (value, count) => {
  const n = count & 31, x = u32(value);
  return n === 0 ? x : u32((x >>> n) | (x << (32 - n)));
};
const ror8 = (value, count) => {
  const n = count & 7, x = value & 255;
  return n === 0 ? x : ((x >>> n) | (x << (8 - n))) & 255;
};
const u64 = value => BigInt.asUintN(64, value);
const ror64 = (value, count) => {
  const n = BigInt(count) & 63n, x = u64(BigInt(value));
  return n === 0n ? x : u64((x >> n) | (x << (64n - n)));
};
function le32(value) { const out = Buffer.alloc(4); out.writeUInt32LE(u32(value)); return out; }
function be32(value) { const out = Buffer.alloc(4); out.writeUInt32BE(u32(value)); return out; }
function reverseBits(value) {
  let result = 0;
  for (let i = 0; i < 8; i++) result = (result << 1) | ((value >> i) & 1);
  return result;
}

function getIV(initial, bytes) {
  let value = u32(initial);
  for (let i = 0; i < bytes.length; i++) {
    value = (i & 1) === 0
      ? u32((value >>> 4) ^ value ^ (value << 6) ^ bytes[i])
      : u32(~((value >>> 7) ^ value ^ (bytes[i] | (value << 12))));
  }
  return value;
}

export function f13V5Variant(querySM3, bodyMD5, ts) {
  return getIV(getIV(getIV(0x20230928, querySM3), bodyMD5), le32(ts)) & 15;
}

export function f13V5Tail(head) {
  let h = 0x20220420;
  for (let i = 0; i < 8; i++) {
    const cb = head[i];
    if ((i & 1) === 0) h = u32((h << 7) ^ cb ^ (h >>> 3) ^ h);
    else h = u32(~(((h << 11) | cb) ^ (h >>> 5) ^ h));
  }
  const out = le32(h);
  out[0] &= 0xdb;
  out[3] ^= 1;
  return out;
}

export function f13V5HeadMD5(querySM3, bodyMD5, ts) {
  const input = Buffer.concat([querySM3, bodyMD5, le32(ts)]);
  const w = at => input.readUInt32LE(at);
  const pad = Buffer.from(F13_V5_PAD.map(b => ror8(b, u32(ts - 1) & 7)));
  const m = [
    w(36), w(32), pad.readUInt32LE(0), w(24),
    w(40), w(28), pad.readUInt32LE(4), w(44),
    w(0), w(4), w(8), 0x1a0,
    w(48), w(16), w(20), w(12),
  ];
  const iv = F13_V5_IV.map(v => ror32(v, u32(ts + 2) & 31));
  let [a, b, c, d] = iv;
  for (let i = 0; i < 64; i++) {
    const round = i >> 4;
    let f;
    if (round === 0) f = u32(d ^ (b & (c ^ d)));
    else if (round === 1) f = u32(c ^ (d & (b ^ c)));
    else if (round === 2) f = u32(b ^ c ^ d);
    else f = u32(c ^ (b | (~d)));
    const k = ror32(F13_V5_K[i], u32(ts + 3 + round) & 31);
    const x = u32(a + f + m[F13_V5_ORDER[i]] + k);
    const nextB = u32(b + rol32(x, F13_V5_SHIFT[i]));
    a = d; d = c; c = b; b = nextB;
  }
  const state = [a, b, c, d];
  const out = Buffer.alloc(16);
  for (let i = 0; i < 4; i++) {
    out.writeUInt32LE(u32((iv[i] + state[i]) ^ ror32(F13_V5_FINAL[i], u32(ts + 8) & 31)), i * 4);
  }
  return out;
}

export function f13V5HeadSHA(querySM3, bodyMD5, ts) {
  const seed = 0x9d4a97c2, count = u32(seed + ts);
  const table = BRANCH0_TT.map(v => ror32(v, u32(count + 1)));
  const shift = u32(count + 2) & 7;
  const pad = Buffer.from([0xfa, 0x45, 0x61, 0xd7].map(v => ((v | (v << 8)) >>> shift) & 255));
  const data = Buffer.concat([querySM3, bodyMD5, le32(ts), pad, Buffer.from('00000000000001a0', 'hex')]);
  const words = [];
  for (let i = 0; i < data.length; i += 4) words.push(data.readUInt32BE(i));
  for (let i = 0; i < 112; i++) {
    const x = words[i + 1], y = words[i + 14];
    words.push(u32(words[i] + words[i + 9]
      + (rol32(x, 14) ^ rol32(x, 25) ^ (x >>> 3))
      + (rol32(y, 13) ^ rol32(y, 15) ^ (y >>> 10))));
  }
  const initial = [0x7aba4fc8, 0x67166507, 0x6403fa00, 0x340f512f, 984304912, 3005047866, 2874125293, 2152413264]
    .map(v => ror32(v, count));
  const state = initial.slice();
  for (let i = 0; i < 96; i++) {
    const base = u32(seed + i);
    const n1 = u32(((state[4] ^ state[0]) & state[1]) ^ state[4]);
    const n2 = u32(rol32(state[1], 26) ^ rol32(state[1], 21) ^ rol32(state[1], 7));
    const n4 = u32(words[base & 127] + n1 + n2 + table[base & 63] + state[6]);
    const n5 = u32(rol32(state[3], 30) ^ rol32(state[3], 19) ^ rol32(state[3], 10));
    const n6 = u32((state[3] & state[5]) | ((state[3] | state[5]) & state[2]));
    const old = state[7];
    state.unshift(state.pop());
    state[7] = u32(n5 + n6 + n4);
    state[0] = u32(old + n4);
  }
  const output = Buffer.alloc(32);
  for (let i = 0; i < 8; i++) output.writeUInt32BE(u32(state[i] + initial[i]), i * 4);
  const folded = Buffer.alloc(16);
  for (let i = 0; i < 16; i++) folded[i] = output[i] ^ output[i + 16];
  return folded;
}

export function f13V5(querySM3, bodyMD5, ts) {
  const variant = f13V5Variant(querySM3, bodyMD5, ts);
  let head;
  if (variant === 5) head = f13V5HeadMD5(querySM3, bodyMD5, ts);
  else if (variant === 12) head = f13V5HeadSHA(querySM3, bodyMD5, ts);
  else return null;
  return Buffer.concat([head, f13V5Tail(head)]);
}

function rc4Gorgon(data, key) {
  const s = new Uint8Array(256);
  for (let i = 0; i < 256; i++) s[i] = i;
  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + s[i] + key[i % key.length]) & 255;
    s[i] = s[j];
  }
  const out = Buffer.alloc(data.length);
  let i = 0;
  j = 0;
  for (let idx = 0; idx < data.length; idx++) {
    i = (i + 1) & 255;
    const x = s[i];
    j = (j + x) & 255;
    const y = s[j];
    s[i] = y;
    out[idx] = data[idx] ^ s[(y + y) & 255];
  }
  return out;
}

export function xGorgonFlags(query, body, hasBody, khronos, random, flags = MEDUSA_EMULATOR_FLAGS) {
  const queryMD5 = md5(Buffer.from(query));
  const bodyMD5 = hasBody && body ? md5(body) : Buffer.alloc(16);
  const input = Buffer.concat([
    queryMD5.subarray(0, 4),
    bodyMD5.subarray(0, 4),
    Buffer.alloc(4),
    le32(MEDUSA_V5_SDK_CODE),
    be32(khronos),
  ]);
  const key = [0x4a, flags[0], 0x16, (random >>> 8) & 255, 0x47, 0x6c, flags[1], random & 255];
  const out = rc4Gorgon(input, key);
  for (let i = 0; i < out.length; i++) {
    const swapped = ((out[i] >>> 4) | (out[i] << 4)) & 255;
    const next = i + 1 < out.length ? out[i + 1] : out[0];
    out[i] = (~(reverseBits((next ^ swapped) & 255) ^ 20)) & 255;
  }
  return Buffer.concat([Buffer.from([0x84, 0x04, random & 255, (random >>> 8) & 255, flags[0], flags[1]]), out]).toString('hex');
}

export function heliosV5(ts, random) {
  const nonce = le32(random);
  const ascii = Buffer.from(md5(Buffer.concat([nonce, Buffer.from(APP_ID)])).toString('hex'));
  const words = Array.from({ length: 4 }, (_, i) => ascii.readBigUInt64LE(i * 8));
  const table = [words[0]];
  let b0 = words[0], b8 = words[1];
  const queue = words.slice(2);
  for (let i = 0; i < 34; i++) {
    let value = u64(ror64(b8, 8) + b0) ^ BigInt(i);
    queue.push(value);
    value = u64(value ^ ror64(b0, 61));
    table.push(value);
    b0 = value;
    b8 = queue.shift();
  }
  const text = Buffer.from(`${ts}-${PLAYBACK_V5_LICENSE}-${APP_ID}`);
  const padding = 16 - (text.length % 16);
  const data = Buffer.concat([text, Buffer.alloc(padding, padding)]);
  const output = Buffer.alloc(4 + data.length);
  nonce.copy(output, 0);
  for (let at = 0; at < data.length; at += 16) {
    let a = data.readBigUInt64LE(at), b = data.readBigUInt64LE(at + 8);
    for (let i = 0; i < 34; i++) {
      b = u64(table[i] ^ u64(a + ror64(b, 8)));
      a = u64(b ^ ror64(a, 61));
    }
    output.writeBigUInt64LE(a, 4 + at);
    output.writeBigUInt64LE(b, 4 + at + 8);
  }
  return output.toString('base64');
}

function varint(value) {
  let n = BigInt(value);
  const out = [];
  while (n > 127n) { out.push(Number(n & 127n) | 128); n >>= 7n; }
  out.push(Number(n));
  return Buffer.from(out);
}
function zigzag(value) {
  const n = BigInt(value);
  return n < 0n ? (-n * 2n - 1n) : (n * 2n);
}
function protoSInt(tag, value) {
  return Buffer.concat([varint((BigInt(tag) << 3n) | 0n), varint(zigzag(value))]);
}
function protoBytes(tag, body) {
  const bytes = Buffer.from(body);
  if (!bytes.length) return Buffer.alloc(0);
  return Buffer.concat([varint((BigInt(tag) << 3n) | 2n), varint(bytes.length), bytes]);
}
function protoString(tag, value) {
  return value ? protoBytes(tag, Buffer.from(String(value), 'utf8')) : Buffer.alloc(0);
}
function protoEmpty(tag) {
  return Buffer.concat([varint((BigInt(tag) << 3n) | 2n), Buffer.from([0])]);
}
function protoFloat(tag, value) {
  const bytes = Buffer.alloc(4);
  bytes.writeFloatLE(Math.fround(value), 0);
  return Buffer.concat([varint((BigInt(tag) << 3n) | 5n), bytes]);
}

function encryptPlaybackV5(data, key, iv, ts) {
  const word = ts & 3;
  const box = PLAYBACK_V5_SBOX.subarray(word * 256, (word + 1) * 256);
  const con2 = [[2, 0, 3, 1], [1, 3, 2, 0], [3, 2, 1, 0], [2, 3, 1, 0]][word];
  const order = [
    [0, 9, 14, 15, 4, 13, 2, 7, 8, 1, 6, 3, 12, 5, 10, 11],
    [0, 9, 14, 11, 4, 13, 2, 3, 8, 1, 6, 15, 12, 5, 10, 7],
    [0, 9, 14, 3, 4, 13, 2, 15, 8, 1, 6, 11, 12, 5, 10, 7],
    [0, 9, 14, 15, 4, 13, 2, 3, 8, 1, 6, 11, 12, 5, 10, 7],
  ][word];
  const init = [0xbbb5de72, 0xd4638d5b, 0x92a5f73b, 0x89f8a1c9][word];
  const initial = Buffer.concat([le32(init), le32(init), le32(init), le32(init)]);
  const expanded = Buffer.alloc(48);
  for (let i = 0; i < 16; i++) expanded[i] = initial[i] ^ key[i % key.length];
  let rounds = 8;
  for (let i = 4; i < 12; i++) {
    const at = 4 * (i - 1);
    let a = expanded[at], b = expanded[at + 1], c = expanded[at + 2], d = expanded[at + 3];
    if ((i & 3) === 0) {
      const temp = ((init >>> (rounds & 24)) ^ box[b]) & 255;
      b = box[c]; c = box[d]; d = box[a]; a = temp;
    }
    rounds += 2;
    expanded[at + 4] = a ^ expanded[at - 12];
    expanded[at + 5] = b ^ expanded[at - 11];
    expanded[at + 6] = c ^ expanded[at - 10];
    expanded[at + 7] = d ^ expanded[at - 9];
  }
  const keys = Array.from({ length: 12 }, (_, i) => expanded.subarray(i * 4, i * 4 + 4));
  const block = value => {
    let rows = Array.from({ length: 4 }, (_, i) => Array.from(value.subarray(i * 4, i * 4 + 4)));
    const addCon = ks => { for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) rows[r][c] ^= ks[r][con2[c]]; };
    addCon(keys.slice(0, 4));
    for (let step = 1; step < 3; step++) {
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) rows[r][c] = box[rows[r][c]];
      let old = rows.map(r => r.slice());
      for (let r = 0; r < 4; r++) rows[r] = old[con2[r]];
      const flat = rows.flat();
      for (let idx = 0; idx < 16; idx++) rows[idx >> 2][idx & 3] = flat[order[idx]];
      if (step === 1) {
        old = rows.map(r => r.slice());
        for (let r = 0; r < 4; r++) rows[r] = con2.map(c => old[r][c]);
        const xt = x => ((x << 1) ^ ((x & 128) ? 0x1b : 0)) & 255;
        for (let c = 0; c < 4; c++) {
          const t = rows[0][c] ^ rows[1][c] ^ rows[2][c] ^ rows[3][c];
          const u = rows[0][c];
          rows[0][c] ^= t ^ xt(rows[0][c] ^ rows[1][c]);
          rows[1][c] ^= t ^ xt(rows[1][c] ^ rows[2][c]);
          rows[2][c] ^= t ^ xt(rows[2][c] ^ rows[3][c]);
          rows[3][c] ^= t ^ xt(rows[3][c] ^ u);
        }
      }
      addCon(keys.slice(step * 4, step * 4 + 4));
    }
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) rows[r][c] ^= keys[4 + r][c];
    return Buffer.from(rows.flat());
  };
  const wire = [6, 5, 3, 4, 2, 7, 1, 0];
  const compact = [1, 7, 3, 6, 2, 0, 4, 5];
  const plain = Buffer.alloc(32);
  for (let i = 0; i < 31; i++) {
    for (let j = 0; j < 8; j++) {
      const at = i * 8 + j;
      if (at < data.length) plain[i] |= ((data[at] >>> wire[j]) & 1) << compact[j];
    }
  }
  plain[31] = 1;
  const xor = (a, b) => Buffer.from(a.map((v, i) => v ^ b[i]));
  const first = block(xor(plain.subarray(0, 16), iv));
  const bits = Buffer.concat([first, block(xor(plain.subarray(16, 32), first))]);
  const out = Buffer.from(data);
  for (let i = 0; i < 31; i++) {
    for (let j = 0; j < 8; j++) {
      const at = i * 8 + j;
      if (at < out.length) {
        out[at] = (out[at] & ~(1 << wire[j])) | (((bits[i] >>> compact[j]) & 1) << wire[j]);
      }
    }
  }
  return Buffer.concat([Buffer.from([bits[31]]), out]);
}

function xmxor(data, key) {
  const encoded = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i++) {
    const at = (i * 4) & 28, d0 = key[at], d1 = key[at + 1];
    let value = (~((((data[i] << 4) | (data[i] >>> 4)) & 255) + d0)) ^ d1;
    value = (((value & 255) << 3) | ((value & 255) >>> 5)) & 255;
    encoded[data.length - i - 1] = ~(((value + d1) & 255) ^ d0) & 255;
  }
  const last = encoded.at(-1) ^ encoded.at(-2), first = encoded[0];
  encoded[0] = (~last + first) & 255;
  encoded[1] = ((encoded[0] ^ encoded.at(-1) ^ 254) + encoded[1]) & 255;
  encoded[2] = (encoded[2] + ((last - first) ^ (((encoded[1] << 3) | (encoded[1] >>> 5)) & 255) ^ 2)) & 255;
  for (let i = 0; i < encoded.length - 4; i++) {
    const temp = (((encoded[i + 2] << 3) | (encoded[i + 2] >>> 5)) & 255) ^ encoded[i + 1] ^ (i + 3);
    encoded[i + 3] = (~temp + encoded[i + 3]) & 255;
  }
  encoded[encoded.length - 1] ^= encoded.at(-2);
  let sum = 0;
  for (let i = 1; i < encoded.length; i++) sum += encoded[i];
  encoded[0] = ((encoded[0] ^ encoded[1]) + sum) & 255;
  return encoded;
}

function keyHash(signKey, random, sm3) {
  const hash = sm3(Buffer.concat([signKey, le32(random), signKey]));
  const d1 = (random >>> 16) & 255;
  const d2 = (~(((d1 << 11) | (random >>> 24)) ^ (d1 >>> 5) ^ d1)) >>> 0;
  return [hash, le32(d2)];
}

export function defaultMedusaEnv(launchMillis = Date.now()) {
  return {
    PID: 4321,
    PPID: 1234,
    LaunchMillis: launchMillis,
    Clock18: 766353820,
    Clock19: 16,
    Clock20: -1072050540,
    Channel: 'xiaomi_8662_64',
    UnH: 2398682137,
    Sts: 27,
    Fkd: 1963693275,
    Pd: 1442983616,
    Lp: '2|520830913092|521433182354|2078052786776|1081701896',
    Fl: '0|0|2523408538|2586339478|997724116|0|0|0|0|606600138',
    Status: MEDUSA_DEVICE_STATUS,
    Device: null,
  };
}

let processEnv = null;
let medusaCounter = null;
function nextMedusaCount() {
  if (medusaCounter === null) {
    medusaCounter = 20 + (crypto.randomBytes(2).readUInt16LE(0) % 100);
  }
  medusaCounter += 1;
  return medusaCounter;
}
function getProcessMedusaEnv(nowMillis = Date.now()) {
  if (!processEnv) {
    const jitter = crypto.randomBytes(4).readUInt32LE(0);
    processEnv = {
      ...defaultMedusaEnv(nowMillis),
      PID: 3000 + (jitter % 25000),
      PPID: 500 + (Math.trunc(jitter / 25000) % 700),
    };
  }
  return processEnv;
}

export function medusaDeviceOf(query, deviceID) {
  const params = new URLSearchParams(query);
  const model = params.get('device_type') || '';
  if (!model) return null;
  const h = crypto.createHash('sha256').update(`medusa-device\x00${deviceID}`).digest();
  const pick = (i, n) => h.readUInt32LE(i * 4) % n;
  const storage = Math.fround(
    Math.fround([106.83, 108.57, 229.36, 233.91, 487.62][pick(0, 5)]) + Math.fround(pick(1, 400) / 1000)
  );
  const memory = Math.fround(
    Math.fround([5.37, 7.42, 11.18, 15.07][pick(2, 4)]) + Math.fround(pick(3, 90) / 1000)
  );
  const day = 24 * 60 * 60 * 1000;
  const anchor = 1795440816000; // 2026-11-23T13:33:36Z capture anchor
  return {
    AppVersion: params.get('version_name') || '',
    Model: model,
    Brand: params.get('device_brand') || '',
    OSVersion: params.get('os_version') || '',
    InstallMillis: anchor - day - pick(4, 20 * day),
    StorageGB: storage,
    StorageFreeGB: Math.fround(storage * Math.fround(0.25 + pick(5, 500) / 1000)),
    MemoryGB: memory,
    MemoryFreeGB: Math.fround(0.35 + pick(6, 900) / 1000),
  };
}

function medusaV5Device(deviceID, env) {
  const parts = [protoSInt(1, 1), protoString(3, APP_ID), protoString(4, deviceID)];
  for (let tag = 5; tag <= 40; tag++) {
    if (tag === 5 || tag === 6 || (tag >= 11 && tag <= 13) || tag === 15 || tag === 22 || (tag >= 30 && tag <= 37)) {
      parts.push(protoString(tag, '!notset!'));
    } else if ((tag >= 7 && tag <= 10) || tag === 14 || (tag >= 23 && tag <= 25) || tag === 27 || tag === 29 || tag === 38) {
      parts.push(protoSInt(tag, -999999));
    } else if (tag >= 16 && tag <= 21) {
      parts.push(protoFloat(tag, -999999));
    } else if (tag === 26 || tag === 28 || tag === 40) {
      parts.push(protoSInt(tag, env.LaunchMillis));
    }
  }
  return Buffer.concat(parts);
}

function medusaV5DeviceBlock(deviceID, env, nowMillis) {
  const d = env.Device;
  const str = (tag, s) => protoString(tag, s || '!notset!');
  return Buffer.concat([
    protoSInt(1, 1),
    protoString(3, APP_ID),
    protoString(4, deviceID),
    protoString(5, '!notset!'),
    protoString(6, '!noperm!'),
    protoSInt(7, -888888),
    protoSInt(8, -888888),
    protoSInt(9, 2),
    protoSInt(10, -888888),
    protoString(11, '!notset!'),
    protoString(12, 'Asia/Shanghai,8'),
    protoString(13, 'zh_CN'),
    protoSInt(14, 8),
    protoFloat(16, d.StorageGB),
    protoFloat(17, d.StorageFreeGB),
    protoFloat(18, d.MemoryGB),
    protoFloat(19, d.MemoryFreeGB),
    protoFloat(20, d.StorageGB * 2),
    protoFloat(21, d.StorageFreeGB * 2),
    str(22, d.OSVersion),
    protoSInt(23, 60),
    protoSInt(24, 10),
    protoSInt(25, d.InstallMillis),
    protoSInt(26, env.LaunchMillis + 540),
    protoSInt(27, d.InstallMillis),
    protoSInt(28, nowMillis),
    protoSInt(29, 1),
    str(30, d.Model),
    str(31, d.Brand),
    protoString(32, '!notset!'),
    protoString(33, '!notset!'),
    protoString(34, '!notset!'),
    str(35, d.Brand),
    protoString(36, '!notset!'),
    protoSInt(38, 3),
    protoSInt(40, env.LaunchMillis),
  ]);
}

function medusaV5Env(ts, deviceID, env, rnd) {
  if (env.Device) {
    const uptime = Math.max(1, ts - Math.trunc(env.LaunchMillis / 1000));
    const version = env.Device.AppVersion || '!notset!';
    return Buffer.concat([
      protoSInt(1, uptime),
      protoString(6, 'v04.10.03.04-bugfix'),
      protoSInt(7, env.PID),
      protoString(8, env.Channel),
      protoBytes(12, medusaV5DeviceBlock(deviceID, env, ts * 1000 + (rnd.Message % 1000))),
      protoEmpty(13),
      protoString(14, version),
      protoSInt(15, env.PPID),
      protoSInt(18, ts + env.Clock18),
      protoSInt(19, ts + env.Clock19),
      protoSInt(20, ts + env.Clock20),
    ]);
  }
  return Buffer.concat([
    protoString(6, 'v04.10.03.04-bugfix'),
    protoSInt(7, env.PID),
    protoString(8, env.Channel),
    protoBytes(12, medusaV5Device(deviceID, env)),
    protoEmpty(13),
    protoString(14, '!notset!'),
    protoSInt(15, env.PPID),
    protoSInt(18, ts + env.Clock18),
    protoSInt(19, ts + env.Clock19),
    protoSInt(20, ts + env.Clock20),
  ]);
}

function medusaV5JSON(env) {
  return `{"cmr":16777216,"cmr2":16777216,"un_h":${env.UnH},"vpn":0,"sts":${env.Sts},"kd":0,"fkd":${env.Fkd},"pd":${env.Pd},"lp":${JSON.stringify(env.Lp)},"fl":${JSON.stringify(env.Fl)},"dyn":"","do":0,"tk":true}`;
}

export function medusaV5Message(querySM3, digest, ts, deviceID, env, rnd) {
  const flags = env.Device ? MEDUSA_DEVICE_FLAGS : MEDUSA_EMULATOR_FLAGS;
  const unset = 694367;
  const counters = env.Device
    ? Buffer.concat([protoSInt(1, nextMedusaCount()), protoSInt(2, 5), protoSInt(3, unset), protoSInt(5, unset)])
    : Buffer.concat([protoSInt(1, unset), protoSInt(2, unset), protoSInt(3, unset), protoSInt(5, unset)]);
  const appVersion = env.Device ? protoString(7, env.Device.AppVersion) : Buffer.alloc(0);
  return Buffer.concat([
    protoBytes(1, PLAYBACK_V5_MAGIC),
    protoSInt(2, 5),
    protoSInt(3, rnd.Message),
    protoString(4, APP_ID),
    protoString(5, deviceID),
    protoString(6, PLAYBACK_V5_LICENSE),
    appVersion,
    protoString(8, 'v04.10.03-ml-android'),
    protoSInt(9, MEDUSA_V5_SDK_CODE),
    protoBytes(10, flags),
    protoSInt(12, ts),
    protoBytes(13, digest),
    protoBytes(14, querySM3.subarray(0, 6)),
    protoBytes(15, counters),
    protoSInt(17, ts),
    protoString(20, 'none'),
    protoSInt(21, env.Status),
    protoBytes(23, medusaV5Env(ts, deviceID, env, rnd)),
    protoString(24, medusaV5JSON(env)),
  ]);
}

export function assembleMedusaV5(querySM3, digest, ts, deviceID, env, rnd, sm3) {
  const flags = env.Device ? MEDUSA_DEVICE_FLAGS : MEDUSA_EMULATOR_FLAGS;
  const message = medusaV5Message(querySM3, digest, ts, deviceID, env, rnd);
  const [hash, seed] = keyHash(PLAYBACK_V5_SIGN_KEY, rnd.Key, sm3);
  const transformed = Buffer.concat([flags, xmxor(message, hash)]).reverse();
  for (let i = 0; i < transformed.length; i++) transformed[i] ^= seed[(~i) & 3];
  const check = (0x18000001 | ((querySM3[0] & 63) << 14) | ((digest[0] & 63) << 8)) >>> 0;
  const packed = Buffer.concat([
    Buffer.from([0xca]),
    le32(rnd.Packed),
    le32(check),
    transformed,
    Buffer.from([(rnd.Key >>> 16) & 255, (rnd.Key >>> 24) & 255]),
  ]);
  const encrypted = encryptPlaybackV5(
    packed,
    md5(PLAYBACK_V5_SIGN_KEY.subarray(0, 16)),
    md5(PLAYBACK_V5_SIGN_KEY.subarray(16)),
    ts
  );
  const prefix = Buffer.concat([le32(5), PLAYBACK_V5_MAGIC]);
  const time = le32(ts);
  for (let i = 0; i < prefix.length; i++) prefix[i] ^= time[i & 3];
  return Buffer.concat([prefix, Buffer.from([rnd.Key & 255, (rnd.Key >>> 8) & 255, 0, 1]), encrypted]).toString('base64');
}

export function encodeComponentV5(value) {
  const bytes = Buffer.from(String(value), 'utf8');
  let out = '';
  for (const b of bytes) {
    out += UNRESERVED.has(b) ? String.fromCharCode(b) : `%${b.toString(16).toUpperCase().padStart(2, '0')}`;
  }
  return out;
}

export function encodeQueryV5(pairs) {
  return pairs.map(([k, v]) => `${encodeComponentV5(k)}=${encodeComponentV5(v)}`).join('&');
}

function drawV5Entropy() {
  const b = crypto.randomBytes(16);
  return {
    messageRandom: b.readUInt32LE(0),
    random: b.readUInt32LE(4),
    packedRandom: b.readUInt32LE(8),
    gorgonRandom: b.readUInt16LE(12),
    heliosRandom: b.readUInt32LE(12),
  };
}

function medusaRandomOf(e) {
  return {
    Message: (e.messageRandom >>> 0) & 0x7fffffff,
    Key: (e.random >>> 0) & 0x7fffffff,
    Packed: (e.packedRandom >>> 0) & 0x7fffffff,
  };
}

export function signRequestV5({ pairs, now = Date.now(), deviceId = '', body = null, entropy, sm3 }) {
  const hasBody = body !== null;
  const bodyMD5 = hasBody ? md5(body) : Buffer.alloc(16);
  const e = entropy || drawV5Entropy();
  const baseEnv = getProcessMedusaEnv(now);
  for (let offset = 0; offset < 256; offset++) {
    const ticket = now + offset;
    const khronos = Math.floor(ticket / 1000);
    const query = encodeQueryV5([...pairs, ['ts', String(khronos)], ['_rticket', String(ticket)]]);
    const querySM3 = sm3(Buffer.from(query));
    const digest = f13V5(querySM3, bodyMD5, khronos);
    if (!digest) continue;
    const resolvedDeviceId = deviceId || new URLSearchParams(query).get('device_id') || '';
    const device = medusaDeviceOf(query, resolvedDeviceId);
    const env = {
      ...baseEnv,
      Channel: new URLSearchParams(query).get('channel') || baseEnv.Channel,
      Device: device,
    };
    const flags = device ? MEDUSA_DEVICE_FLAGS : MEDUSA_EMULATOR_FLAGS;
    const headers = {
      Accept: 'application/json; charset=utf-8,application/x-protobuf',
      'x-xs-from-web': '0',
      'x-ss-req-ticket': String(ticket),
      'x-tt-request-tag': 't=0;n=0',
      'sdk-version': '2',
      'passport-sdk-version': '50561',
      'x-vc-bdturing-sdk-version': '3.7.2.cn',
      'x-khronos': String(khronos),
      'x-ladon': be32(khronos).toString('base64'),
      'x-argus': le32(khronos).toString('base64'),
      'x-gorgon': xGorgonFlags(query, body, hasBody, khronos, e.gorgonRandom >>> 0, flags),
      'x-helios': heliosV5(khronos, e.heliosRandom >>> 0),
      'x-medusa': assembleMedusaV5(querySM3, digest, khronos, resolvedDeviceId, env, medusaRandomOf(e), sm3),
      'x-tt-dt': '',
    };
    if (hasBody) {
      headers['Content-Type'] = 'application/json; charset=UTF-8';
      headers['x-ss-stub'] = bodyMD5.toString('hex').toUpperCase();
    }
    return { query, headers, ticket };
  }
  throw new Error('Unable to select V5 request signature branch within 256 tickets');
}

export function signPlaybackV5({ base, pairs, values, body, now = Date.now(), entropy, sm3 }) {
  const parsed = new URL(base);
  const hasBody = body !== null;
  if (hasBody && (body.length < 18 || body.length > 2 * 1024 * 1024 || body[0] !== 0x1f || body[1] !== 0x8b || body[2] !== 8)) {
    throw new TypeError('V5 body must be a bounded gzip Buffer');
  }
  if (hasBody) gunzipSync(body, { maxOutputLength: 2 * 1024 * 1024 });
  const ts = Math.floor(now / 1000);
  const bodyMD5 = hasBody ? md5(body) : Buffer.alloc(16);
  const orderedPairs = Array.isArray(pairs)
    ? pairs.map(([k, v]) => [String(k), String(v)])
    : Object.entries(values || {}).map(([k, v]) => [String(k), k === 'ts' ? String(ts) : String(v)]);
  let slot = orderedPairs.findIndex(([k]) => k === '_rticket');
  if (slot < 0) {
    orderedPairs.push(['_rticket', '']);
    slot = orderedPairs.length - 1;
  }
  const e = entropy || drawV5Entropy();
  const baseEnv = getProcessMedusaEnv(now);
  for (let offset = 0; offset < 1024; offset++) {
    const ticket = String(now + offset);
    orderedPairs[slot] = ['_rticket', ticket];
    const query = encodeQueryV5(orderedPairs);
    const querySM3 = sm3(Buffer.from(query));
    const digest = f13V5(querySM3, bodyMD5, ts);
    if (!digest) continue;
    const params = new URLSearchParams(query);
    const deviceId = params.get('device_id') || '';
    const device = medusaDeviceOf(query, deviceId);
    const env = {
      ...baseEnv,
      Channel: params.get('channel') || baseEnv.Channel,
      Device: device,
    };
    return {
      url: `${parsed.href}?${query}`,
      query,
      ticket,
      headers: {
        'x-khronos': String(ts),
        'x-helios': heliosV5(ts, e.heliosRandom >>> 0),
        'x-medusa': assembleMedusaV5(querySM3, digest, ts, deviceId, env, medusaRandomOf(e), sm3),
        ...(hasBody ? {
          'Content-Type': 'application/json; charset=utf-8',
          'x-ss-stub': bodyMD5.toString('hex').toUpperCase(),
        } : {}),
      },
    };
  }
  throw new Error('Unable to select V5 playback signature branch within 1024 tickets');
}

export const v5Vectors = Object.freeze({
  f13V5,
  f13V5Variant,
  f13V5HeadMD5,
  f13V5HeadSHA,
  f13V5Tail,
  xGorgonFlags,
  heliosV5,
  defaultMedusaEnv,
  medusaDeviceOf,
  medusaV5Message,
  assembleMedusaV5,
  MEDUSA_DEVICE_STATUS,
  MEDUSA_EMULATOR_STATUS,
  MEDUSA_DEVICE_FLAGS,
  MEDUSA_EMULATOR_FLAGS,
});
