# Anvil

> **Where custom keys get hammered out.**

A 100% client-side, zero-network Solana vanity address and keypair generator powered by WebGPU compute shaders, multi-core Web Workers, and pure Ed25519 cryptography.

## Security Guarantees

- **Zero Network Calls:** All key generation, Base58 encoding, pattern matching, and key derivation run locally in your browser. No keys, seeds, or patterns ever leave your device.
- **Strict Content-Security-Policy (CSP):** Configured in `index.html`, `vercel.json`, and `public/_headers` with `script-src 'self'`, `object-src 'none'`, `connect-src 'self'`, `font-src 'self'`, `frame-ancestors 'none'`, and no `unsafe-eval` or remote CDN assets.
- **Self-Hosted Bundled Crypto & Fonts:** Uses bundled `tweetnacl` (Ed25519), WebCrypto CSPRNG (`crypto.getRandomValues`), `bs58`, and self-hosted `Inter Variable`.
- **Offline Ready:** For maximum security, load the app and disconnect from the network (or build and serve locally) before generating production keypairs.

## Features

- **Instant Wallet:** One-click CSPRNG Ed25519 keypair generation with masked/revealable Base58 and JSON secret views, batch rolling, and `solana-keygen`-compatible 64-byte JSON downloads (`anvil-keypair-*.json`).
- **Vanity Finder (WebGPU + CPU Web Workers):** Automatically detects `navigator.gpu` for parallel WebGPU WGSL compute shader acceleration and runs a multi-threaded `navigator.hardwareConcurrency` Web Worker pool with live telemetry, difficulty estimates, and JSON/CSV export.
- **Key Verifier:** Offline derivation tool that validates Base58 private keys or 64-byte JSON arrays and derives their exact Solana public address.
- **Light & Dark Paper Themes:** Tactile warm-paper light and espresso-charcoal dark themes with persistent local preference.

## Development

```bash
npm install
npm run dev
```

## Build & Check

```bash
npm run typecheck
npm run lint
npm run build
```

## Keypair Format Compatibility

Exported `anvil-keypair-*.json` files use the standard Solana CLI (`solana-keygen`) 64-byte JSON array format:

- Bytes `0..31`: 32-byte Ed25519 secret seed
- Bytes `32..63`: 32-byte Ed25519 public key

Compatible with `solana-keygen`, `@solana/web3.js`, Phantom, and Solflare wallet imports.

## License

[MIT](./LICENSE)
