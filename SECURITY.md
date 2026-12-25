# Security Policy

## Reporting

Please report security vulnerabilities privately to the repository owner. Do not open a public issue containing exploit details, credentials, or microphone data.

## Privacy boundaries

The Web Speech provider reports `privacy: 'unknown'` because browsers may process audio locally or remotely. Applications must not claim local-only processing unless the configured provider reports `privacy: 'local'`.
