# Messaging check, 25 Dec 2026 (for the Communication agent)
Proven here: Synapse 1.167.1 (pip) + matrix-js-sdk (Rust crypto). Two accounts, one encrypted room,
recipient decrypts, server holds only m.megolm ciphertext. Script: encrypted-message-check.mjs (Node).
- Bind 127.0.0.1 only; this workspace has no IPv6. Registration: token required.
- matrix.org removed from trusted_key_servers; no federation needed for the prototype.
Not proven: browser client with IndexedDB crypto store, key backup, device verification, calls, TURN.
Synapse does not run natively on Windows: the owner will need Docker Desktop, WSL or a hosted server.
