# Security Policy — dvb-WarpPool for StartOS

This package wraps the dvb-WarpPool daemon for StartOS. The pool itself,
its threat model and its supported versions are described in the main
repository's [`SECURITY.md`](https://git.warppool.org/dvb-projekt/dvb-WarpPool/src/branch/main/SECURITY.md)
and, in detail, in [`docs/SECURITY.md`](https://git.warppool.org/dvb-projekt/dvb-WarpPool/src/branch/main/docs/SECURITY.md).

## Reporting a vulnerability

Please do NOT open a public issue for a security problem.

Email: **dvbprojekt@gmx.de** with the subject
`[security] dvb-WarpPool StartOS: ...`

The same address handles reports for every platform (Umbrel, StartOS,
Docker), so it does not matter where you found the problem. Please
include your StartOS version and the package version.

Expected response times:

- First reply: 72 hours
- Triage and severity: 7 days
- Fix plan: 14 days
- Disclosure: 90 days after the fix is released

## What this package adds

Besides the pool itself, reports may cover what this package adds:

- the actions (payout address, admin login, Bitcoin IPC, one Stratum port)
  and what they write to the pool's config;
- the service interfaces and which ports StartOS exposes;
- how the package reaches Bitcoin Core (RPC cookie, ZMQ, the IPC socket);
- what a backup holds and what a restore brings back.

## Supported versions

The latest released package version is supported. Fixes ship with the
next release; please update to the latest version before reporting.

## Out of scope

- Problems in StartOS itself or in the Bitcoin Core package — please
  report them to Start9.
- Denial of service through a public Stratum port (rate limiting mitigates
  it but does not prevent it).
- Bugs in third-party dependencies — please report them upstream.
- Access through the server's own filesystem: the daemon runs as root
  inside its container and has full power over its data.

## Known limitations

The README describes these; they are by design, not vulnerabilities:
`trust_proxy_headers` is off, so the login throttle counts every browser
as one address and the audit log shows the StartOS proxy's address.
