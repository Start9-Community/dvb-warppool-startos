# AGENTS.md

This is a StartOS service-package repository — it builds a `.s9pk` for StartOS.

Develop it inside a StartOS packaging workspace created by `start-cli s9pk init-workspace`,
which provides the packaging guide and agent context one level up. If you're reading this in a
bare clone with no workspace, the full guide is at <https://docs.start9.com/packaging>.

## This repo

**This repository is where the package is developed.** Changes land here by pull request
against `main`; a copy of the package elsewhere (such as `packaging/startos/` in the main
dvb-WarpPool repository) follows this one, never the reverse.
