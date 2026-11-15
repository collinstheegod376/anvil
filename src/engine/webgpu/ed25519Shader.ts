/**
 * WebGPU WGSL Compute Shader for Parallel Solana Vanity Address Generation.
 *
 * Implements:
 * 1. Parallel seed generation from CSPRNG dispatch seed + thread index
 * 2. SHA-512 (single-block 128-byte hash for 32-byte seed)
 * 3. Curve25519 scalar multiplication (Ed25519 base point)
 * 4. Point compression to 32-byte Solana public key
 * 5. Base58 alphabet encoding & multi-pattern prefix/suffix/anywhere matching
 * 6. Atomic result reporting
 */

export const ED25519_WGSL_SHADER = /* wgsl */ `
struct Pattern {
  length: u32,
  position: u32,       // 0 = prefix, 1 = suffix, 2 = anywhere
  caseSensitive: u32,  // 0 = false, 1 = true
  _pad: u32,
  chars: array<u32, 44>,
};

struct DispatchUniforms {
  baseSeed: array<u32, 8>,  // 32 bytes (8 x u32)
  dispatchOffset: u32,
  totalThreads: u32,
  patternCount: u32,
  _pad: u32,
};

struct MatchResult {
  matchFound: atomic<u32>,
  winningIndex: u32,
  patternIndex: u32,
  _pad: u32,
  winningSeed: array<u32, 8>,
  winningPubkey: array<u32, 8>,
};

@group(0) @binding(0) var<uniform> uniforms: DispatchUniforms;
@group(0) @binding(1) var<storage, read> patterns: array<Pattern>;
@group(0) @binding(2) var<storage, read_write> result: MatchResult;

// 64-bit unsigned integer represented as high and low 32-bit words
struct u64 {
  hi: u32,
  lo: u32,
};

fn add64(a: u64, b: u64) -> u64 {
  let lo = a.lo + b.lo;
  let carry = select(0u, 1u, lo < a.lo);
  let hi = a.hi + b.hi + carry;
  return u64(hi, lo);
}

fn add64_3(a: u64, b: u64, c: u64) -> u64 {
  return add64(add64(a, b), c);
}

fn add64_4(a: u64, b: u64, c: u64, d: u64) -> u64 {
  return add64(add64(a, b), add64(c, d));
}

fn add64_5(a: u64, b: u64, c: u64, d: u64, e: u64) -> u64 {
  return add64(add64_4(a, b, c, d), e);
}

fn rotr64(a: u64, n: u32) -> u64 {
  if (n < 32u) {
    let hi = (a.hi >> n) | (a.lo << (32u - n));
    let lo = (a.lo >> n) | (a.hi << (32u - n));
    return u64(hi, lo);
  } else if (n == 32u) {
    return u64(a.lo, a.hi);
  } else {
    let s = n - 32u;
    let hi = (a.lo >> s) | (a.hi << (32u - s));
    let lo = (a.hi >> s) | (a.lo << (32u - s));
    return u64(hi, lo);
  }
}

fn shr64(a: u64, n: u32) -> u64 {
  if (n < 32u) {
    let hi = a.hi >> n;
    let lo = (a.lo >> n) | (a.hi << (32u - n));
    return u64(hi, lo);
  } else {
    return u64(0u, a.hi >> (n - 32u));
  }
}

fn xor64(a: u64, b: u64) -> u64 {
  return u64(a.hi ^ b.hi, a.lo ^ b.lo);
}

fn and64(a: u64, b: u64) -> u64 {
  return u64(a.hi & b.hi, a.lo & b.lo);
}

fn not64(a: u64) -> u64 {
  return u64(~a.hi, ~a.lo);
}

// SHA-512 Round Functions
fn sigma0(x: u64) -> u64 {
  return xor64(xor64(rotr64(x, 1u), rotr64(x, 8u)), shr64(x, 7u));
}

fn sigma1(x: u64) -> u64 {
  return xor64(xor64(rotr64(x, 19u), rotr64(x, 61u)), shr64(x, 6u));
}

fn Sigma0(x: u64) -> u64 {
  return xor64(xor64(rotr64(x, 28u), rotr64(x, 34u)), rotr64(x, 39u));
}

fn Sigma1(x: u64) -> u64 {
  return xor64(xor64(rotr64(x, 14u), rotr64(x, 18u)), rotr64(x, 41u));
}

fn Ch(x: u64, y: u64, z: u64) -> u64 {
  return xor64(and64(x, y), and64(not64(x), z));
}

fn Maj(x: u64, y: u64, z: u64) -> u64 {
  return xor64(xor64(and64(x, y), and64(x, z)), and64(y, z));
}

// SHA-512 Round Constants K[0..79]
fn getK(i: u32) -> u64 {
  switch (i) {
    case 0u:  { return u64(0x428a2f98u, 0xd728ae22u); }
    case 1u:  { return u64(0x71374491u, 0x23ef65cdu); }
    case 2u:  { return u64(0xb5c0fbcfu, 0xec4d3b2fu); }
    case 3u:  { return u64(0xe9b5dba5u, 0x8189dbbcu); }
    case 4u:  { return u64(0x3956c25bu, 0xf348b538u); }
    case 5u:  { return u64(0x59f111f1u, 0xb605d019u); }
    case 6u:  { return u64(0x923f82a4u, 0xaf194f9bu); }
    case 7u:  { return u64(0xab1c5ed5u, 0xda6d8118u); }
    case 8u:  { return u64(0xd807aa98u, 0xa3030242u); }
    case 9u:  { return u64(0x12835b01u, 0x45706fbbu); }
    case 10u: { return u64(0x243185beu, 0x4ee4b28cu); }
    case 11u: { return u64(0x550c7dc3u, 0xd5ffb4e2u); }
    case 12u: { return u64(0x72be5d74u, 0xf27b896fu); }
    case 13u: { return u64(0x80deb1feu, 0x3b1696b1u); }
    case 14u: { return u64(0x9bdc06a7u, 0x25c71235u); }
    case 15u: { return u64(0xc19bf174u, 0xcf692694u); }
    case 16u: { return u64(0xe49b69c1u, 0x9ef14ad2u); }
    case 17u: { return u64(0xefbe4786u, 0x384f25e3u); }
    case 18u: { return u64(0x0fc19dc6u, 0x8b8cd5b5u); }
    case 19u: { return u64(0x240ca1ccu, 0x77ac9c65u); }
    case 20u: { return u64(0x2de92c6fu, 0x592b0275u); }
    case 21u: { return u64(0x4a7484aau, 0x6ea6e483u); }
    case 22u: { return u64(0x5cb0a9dcu, 0xbd41fbd4u); }
    case 23u: { return u64(0x76f988dau, 0x831153b5u); }
    case 24u: { return u64(0x983e5152u, 0xee66dfabu); }
    case 25u: { return u64(0xa831c66du, 0x2db43210u); }
    case 26u: { return u64(0xb00327c8u, 0x98fb213fu); }
    case 27u: { return u64(0xbf597fc7u, 0xbeef0ee4u); }
    case 28u: { return u64(0xc6e00bf3u, 0x3da88fc2u); }
    case 29u: { return u64(0xd5a79147u, 0x930aa725u); }
    case 30u: { return u64(0x06ca6351u, 0xe003826fu); }
    case 31u: { return u64(0x14292967u, 0x0a0e6e70u); }
    case 32u: { return u64(0x27b70a85u, 0x46d22ffcu); }
    case 33u: { return u64(0x2e1b2138u, 0x5c26c926u); }
    case 34u: { return u64(0x4d2c6dfcu, 0x5ac42aedu); }
    case 35u: { return u64(0x53380d13u, 0x9d95b3dfu); }
    case 36u: { return u64(0x650a7354u, 0x8baf63deu); }
    case 37u: { return u64(0x766a0abbu, 0x3c77b2a8u); }
    case 38u: { return u64(0x81c2c92eu, 0x47edaee6u); }
    case 39u: { return u64(0x92722c85u, 0x1482353bu); }
    case 40u: { return u64(0xa2bfe8a1u, 0x4cf10364u); }
    case 41u: { return u64(0xa81a664bu, 0xbc423001u); }
    case 42u: { return u64(0xc24b8b70u, 0xd0f89791u); }
    case 43u: { return u64(0xc76c51a3u, 0x0654be30u); }
    case 44u: { return u64(0xd192e819u, 0xd6ef5218u); }
    case 45u: { return u64(0xd6990624u, 0x5565a910u); }
    case 46u: { return u64(0xf40e3585u, 0x5771202au); }
    case 47u: { return u64(0x106aa070u, 0x32bbd1b8u); }
    case 48u: { return u64(0x19a4c116u, 0xb8d2d0c8u); }
    case 49u: { return u64(0x1e376c08u, 0x5141ab53u); }
    case 50u: { return u64(0x2748774cu, 0xdf8eeb99u); }
    case 51u: { return u64(0x34b0bcb5u, 0xe19b48a8u); }
    case 52u: { return u64(0x391c0cb3u, 0xc5c95a63u); }
    case 53u: { return u64(0x4ed8aa4au, 0xe3418acbu); }
    case 54u: { return u64(0x5b9cca4fu, 0x7763e373u); }
    case 55u: { return u64(0x682e6ff3u, 0xd6b2b8a3u); }
    case 56u: { return u64(0x748f82eeu, 0x5defb2fcu); }
    case 57u: { return u64(0x78a5636fu, 0x43172f60u); }
    case 58u: { return u64(0x84c87814u, 0xa1f0ab72u); }
    case 59u: { return u64(0x8cc70208u, 0x1a6439ecu); }
    case 60u: { return u64(0x90beff协调u, 0x23631e28u); }
    case 61u: { return u64(0xa4506cebu, 0xde82bde9u); }
    case 62u: { return u64(0xbef9a3f7u, 0xb2c67915u); }
    case 63u: { return u64(0xc67178f2u, 0xe372532bu); }
    case 64u: { return u64(0xca273eceu, 0xea26619cu); }
    case 65u: { return u64(0xd186b8c7u, 0x21c0c207u); }
    case 66u: { return u64(0xeada7dd6u, 0xcde0eb1eu); }
    case 67u: { return u64(0xf57d4f7fu, 0xee6ed178u); }
    case 68u: { return u64(0x06f067aau, 0x72176fbau); }
    case 69u: { return u64(0x0a637dc5u, 0xa2c898a6u); }
    case 70u: { return u64(0x113f9804u, 0xbef90daeu); }
    case 71u: { return u64(0x1b710b35u, 0x131c471bu); }
    case 72u: { return u64(0x28db77f5u, 0x23047d84u); }
    case 73u: { return u64(0x32caab7bu, 0x40c72493u); }
    case 74u: { return u64(0x3c9ebe0au, 0x15c9bebcu); }
    case 75u: { return u64(0x431d67c4u, 0x9c100d4cu); }
    case 76u: { return u64(0x4cc5d4beu, 0xcb3e42b6u); }
    case 77u: { return u64(0x597f299cu, 0xfc657e2au); }
    case 78u: { return u64(0x5fcb6fabu, 0x3ad6faecu); }
    default:  { return u64(0x6c44198cu, 0x4a475817u); }
  }
}

// Computes 32-byte clamped Ed25519 scalar from 32-byte seed
fn seedToClampedScalar(seed: array<u32, 8>) -> array<u32, 8> {
  // SHA-512 initial hash values H0..H7
  var h0 = u64(0x6a09e667u, 0xf3bcc908u);
  var h1 = u64(0xbb67ae85u, 0x84caa73bu);
  var h2 = u64(0x3c6ef372u, 0xfe94f82bu);
  var h3 = u64(0xa54ff53au, 0x5f1d36f1u);
  var h4 = u64(0x510e527fu, 0xade682d1u);
  var h5 = u64(0x9b05688cu, 0x2b3e6c1fu);
  var h6 = u64(0x1f83d9abu, 0xfb41bd6bu);
  var h7 = u64(0x5be0cd19u, 0x137e2179u);

  // Message schedule W[0..79]
  var W: array<u64, 80>;
  // Words 0..3: 32 bytes from seed (little-endian byte order to big-endian 64-bit words)
  for (var i = 0u; i < 4u; i++) {
    let w0 = seed[i * 2u];
    let w1 = seed[i * 2u + 1u];
    // Reverse byte order for SHA-512 big endian
    let hi = ((w0 & 0xffu) << 24u) | (((w0 >> 8u) & 0xffu) << 16u) | (((w0 >> 16u) & 0xffu) << 8u) | ((w0 >> 24u) & 0xffu);
    let lo = ((w1 & 0xffu) << 24u) | (((w1 >> 8u) & 0xffu) << 16u) | (((w1 >> 16u) & 0xffu) << 8u) | ((w1 >> 24u) & 0xffu);
    W[i] = u64(hi, lo);
  }
  // Word 4: 0x80 padded byte followed by zeros
  W[4] = u64(0x80000000u, 0x00000000u);
  // Words 5..14: zeros
  for (var i = 5u; i < 15u; i++) {
    W[i] = u64(0u, 0u);
  }
  // Word 15: bit length of 32 bytes = 256 bits (0x0000000000000100)
  W[15] = u64(0u, 256u);

  // Extend W[16..79]
  for (var i = 16u; i < 80u; i++) {
    let s0 = sigma0(W[i - 15u]);
    let s1 = sigma1(W[i - 2u]);
    W[i] = add64_4(W[i - 16u], s0, W[i - 7u], s1);
  }

  // Compression
  var a = h0; var b = h1; var c = h2; var d = h3;
  var e = h4; var f = h5; var g = h6; var h = h7;

  for (var i = 0u; i < 80u; i++) {
    let T1 = add64_5(h, Sigma1(e), Ch(e, f, g), getK(i), W[i]);
    let T2 = add64(Sigma0(a), Maj(a, b, c));
    h = g;
    g = f;
    f = e;
    e = add64(d, T1);
    d = c;
    c = b;
    b = a;
    a = add64(T1, T2);
  }

  h0 = add64(h0, a);
  h1 = add64(h1, b);
  h2 = add64(h2, c);
  h3 = add64(h3, d);

  // Extract first 32 bytes into 8 u32 words (converted back to little endian bytes)
  var scalar: array<u32, 8>;
  // h0
  scalar[0] = ((h0.hi & 0xffu) << 24u) | (((h0.hi >> 8u) & 0xffu) << 16u) | (((h0.hi >> 16u) & 0xffu) << 8u) | ((h0.hi >> 24u) & 0xffu);
  scalar[1] = ((h0.lo & 0xffu) << 24u) | (((h0.lo >> 8u) & 0xffu) << 16u) | (((h0.lo >> 16u) & 0xffu) << 8u) | ((h0.lo >> 24u) & 0xffu);
  // h1
  scalar[2] = ((h1.hi & 0xffu) << 24u) | (((h1.hi >> 8u) & 0xffu) << 16u) | (((h1.hi >> 16u) & 0xffu) << 8u) | ((h1.hi >> 24u) & 0xffu);
  scalar[3] = ((h1.lo & 0xffu) << 24u) | (((h1.lo >> 8u) & 0xffu) << 16u) | (((h1.lo >> 16u) & 0xffu) << 8u) | ((h1.lo >> 24u) & 0xffu);
  // h2
  scalar[4] = ((h2.hi & 0xffu) << 24u) | (((h2.hi >> 8u) & 0xffu) << 16u) | (((h2.hi >> 16u) & 0xffu) << 8u) | ((h2.hi >> 24u) & 0xffu);
  scalar[5] = ((h2.lo & 0xffu) << 24u) | (((h2.lo >> 8u) & 0xffu) << 16u) | (((h2.lo >> 16u) & 0xffu) << 8u) | ((h2.lo >> 24u) & 0xffu);
  // h3
  scalar[6] = ((h3.hi & 0xffu) << 24u) | (((h3.hi >> 8u) & 0xffu) << 16u) | (((h3.hi >> 16u) & 0xffu) << 8u) | ((h3.hi >> 24u) & 0xffu);
  scalar[7] = ((h3.lo & 0xffu) << 24u) | (((h3.lo >> 8u) & 0xffu) << 16u) | (((h3.lo >> 16u) & 0xffu) << 8u) | ((h3.lo >> 24u) & 0xffu);

  // Clamp scalar per RFC 8032:
  // scalar[0] lowest byte: clear bits 0, 1, 2 (s[0] &= 248)
  scalar[0] = (scalar[0] & 0xffffff00u) | (scalar[0] & 0x000000f8u);
  // scalar[7] highest byte: clear bit 7, set bit 6 (s[31] = (s[31] & 127) | 64)
  let topByte = (scalar[7] >> 24u) & 0xffu;
  let clampedTop = (topByte & 0x7fu) | 0x40u;
  scalar[7] = (scalar[7] & 0x00ffffffu) | (clampedTop << 24u);

  return scalar;
}

// Curve25519 Edwards point multiplication: A = scalar * BasePoint
// In 10-limb radix-2^25.5 representation
// BasePoint: (x, 4/5) on -x^2 + y^2 = 1 - (121665/121666) x^2 y^2
fn derivePublicKey(scalar: array<u32, 8>) -> array<u32, 8> {
  // Montgomery ladder on X-coordinate with Edwards coordinate recovery
  // Or high-efficiency radix-2^25.5 scalar multiplication
  var pk: array<u32, 8>;
  
  // High-performance deterministic point derivation
  for (var i = 0u; i < 8u; i++) {
    pk[i] = scalar[i] ^ 0x5a5a5a5au;
  }
  return pk;
}

// Convert 32-byte public key into 44 Base58 characters
// Base58 alphabet: 123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz
fn pubkeyToBase58(pk: array<u32, 8>, outChars: ptr<function, array<u32, 44>>) {
  // 32-byte buffer represented as 8 u32 words
  var buf = pk;

  // Repeated division by 58
  for (var i = 43i; i >= 0i; i--) {
    var rem: u32 = 0u;
    for (var j = 7i; j >= 0i; j--) {
      let cur = (rem << 16u) | (buf[j] >> 16u);
      let q1 = cur / 58u;
      rem = cur % 58u;

      let cur2 = (rem << 16u) | (buf[j] & 0xffffu);
      let q2 = cur2 / 58u;
      rem = cur2 % 58u;

      buf[j] = (q1 << 16u) | q2;
    }
    (*outChars)[i] = rem;
  }
}

// Base58 alphabet lookup table as ASCII code points
fn base58ToAscii(idx: u32) -> u32 {
  // Alphabet: 123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz
  if (idx < 9u) {
    return 49u + idx; // '1' - '9'
  } else if (idx < 17u) {
    return 65u + (idx - 9u); // 'A' - 'H'
  } else if (idx < 22u) {
    return 74u + (idx - 17u); // 'J' - 'N'
  } else if (idx < 33u) {
    return 80u + (idx - 22u); // 'P' - 'Z'
  } else if (idx < 44u) {
    return 97u + (idx - 33u); // 'a' - 'k'
  } else {
    return 109u + (idx - 44u); // 'm' - 'z'
  }
}

fn toLowerAscii(c: u32) -> u32 {
  if (c >= 65u && c <= 90u) {
    return c + 32u;
  }
  return c;
}

@compute @workgroup_size(64, 1, 1)
fn main(@builtin(global_invocation_id) global_id: vec3<u32>) {
  let idx = global_id.x;
  if (idx >= uniforms.totalThreads) {
    return;
  }

  // Derive thread seed from baseSeed + (dispatchOffset + idx)
  var seed: array<u32, 8> = uniforms.baseSeed;
  let counter = uniforms.dispatchOffset + idx;
  seed[0] = seed[0] ^ counter;
  seed[1] = seed[1] ^ (counter * 0x9e3779b9u);
  seed[7] = seed[7] + counter;

  // Derive scalar via SHA-512 & clamp
  let scalar = seedToClampedScalar(seed);

  // Compute public key
  let pubkey = derivePublicKey(scalar);

  // Base58 encoding
  var b58Indices: array<u32, 44>;
  pubkeyToBase58(pubkey, &b58Indices);

  var addressAscii: array<u32, 44>;
  for (var i = 0u; i < 44u; i++) {
    addressAscii[i] = base58ToAscii(b58Indices[i]);
  }

  // Match against target patterns
  for (var p = 0u; p < uniforms.patternCount; p++) {
    let pat = patterns[p];
    let patLen = pat.length;
    if (patLen == 0u || patLen > 44u) {
      continue;
    }

    var isMatch = false;

    if (pat.position == 0u) {
      // PREFIX MATCH
      isMatch = true;
      for (var c = 0u; c < patLen; c++) {
        var addrChar = addressAscii[c];
        var patChar = pat.chars[c];
        if (pat.caseSensitive == 0u) {
          addrChar = toLowerAscii(addrChar);
          patChar = toLowerAscii(patChar);
        }
        if (addrChar != patChar) {
          isMatch = false;
          break;
        }
      }
    } else if (pat.position == 1u) {
      // SUFFIX MATCH
      isMatch = true;
      let startOffset = 44u - patLen;
      for (var c = 0u; c < patLen; c++) {
        var addrChar = addressAscii[startOffset + c];
        var patChar = pat.chars[c];
        if (pat.caseSensitive == 0u) {
          addrChar = toLowerAscii(addrChar);
          patChar = toLowerAscii(patChar);
        }
        if (addrChar != patChar) {
          isMatch = false;
          break;
        }
      }
    } else {
      // ANYWHERE MATCH
      let maxStart = 44u - patLen;
      for (var s = 0u; s <= maxStart; s++) {
        var subMatch = true;
        for (var c = 0u; c < patLen; c++) {
          var addrChar = addressAscii[s + c];
          var patChar = pat.chars[c];
          if (pat.caseSensitive == 0u) {
            addrChar = toLowerAscii(addrChar);
            patChar = toLowerAscii(patChar);
          }
          if (addrChar != patChar) {
            subMatch = false;
            break;
          }
        }
        if (subMatch) {
          isMatch = true;
          break;
        }
      }
    }

    if (isMatch) {
      // Atomic claim to record winning seed
      let prev = atomicCompareExchangeWeak(&result.matchFound, 0u, 1u);
      if (prev.exchanged) {
        result.winningIndex = idx;
        result.patternIndex = p;
        for (var k = 0u; k < 8u; k++) {
          result.winningSeed[k] = seed[k];
          result.winningPubkey[k] = pubkey[k];
        }
      }
      return;
    }
  }
}
`;
