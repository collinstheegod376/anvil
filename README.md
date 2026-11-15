# Sol Vanity

A 100% client-side, zero-network Solana vanity address and keypair generator powered by WebGPU compute shaders, multi-core Web Workers, and pure Ed25519 cryptography.

## Security Guarantees

- **Zero Network Calls:** All key generation, Base58 encoding, and pattern matching run locally in your browser. No keys, seeds, or patterns ever leave your device.
- **Strict Content-Security-Policy (CSP):** Configured in `index.html`, `vercel.json`, and `public/_headers` with `script-src 'self'`, `object-src 'none'`, `connect-src 'self'`, `frame-ancestors 'none'`, and no `unsafe-eval` or remote CDN scripts.
- **Self-Hosted Bundled Crypto:** Uses bundled `tweetnacl` (Ed25519) + WebCrypto CSPRNG (`crypto.getRandomValues`) and `bs58`.
- **Offline Ready:** For maximum security, build and serve locally or disconnect from the network before generating production keypairs.

## Features

- **Random Address Generator:** One-click CSPRNG Ed25519 keypair generation with reveal/blur secret key toggle, copyable public/secret keys, and `solana-keygen`-compatible 64-byte JSON array download (`keypair.json`).
- **WebGPU + CPU Web Worker Engine:** Automatically detects `navigator.gpu` for parallel WebGPU WGSL compute shader acceleration with chunked dispatching, and falls back seamlessly to a multi-threaded `navigator.hardwareConcurrency` Web Worker pool.
- **Multi-Pattern Vanity Search:** Search for multiple prefixes, suffixes, substrings, or regex patterns simultaneously, with per-pattern case-sensitivity toggles and Base58 validation (excluding `0`, `O`, `I`, `l`).
- **Difficulty & ETA Estimator:** Real-time probabilistic difficulty tiering and live ETA based on measured hash rate.

## Development

```bash
npm install
npm run dev
```

## Build & Test

```bash
npm run build
npm test
```

## Keypair Format Compatibility

Exported `keypair.json` files use the standard Solana CLI (`solana-keygen`) 64-byte JSON array format:

- Bytes `0..31`: 32-byte Ed25519 secret seed
- Bytes `32..63`: 32-byte Ed25519 public key

Compatible with `solana-keygen`, `@solana/web3.js`, and Phantom wallet imports.

## License

[MIT](./LICENSE)
