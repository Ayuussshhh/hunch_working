# Security policy

Hunch reads the files in the folders you choose and keeps an index of them on your PC, so we take security reports seriously.

## Supported versions

Security fixes go into the newest release. Please update to the [latest version](https://github.com/Keystones-Lab/hunch/releases/latest) before reporting.

## Reporting a vulnerability

**Please do not open a public issue.** Report it privately instead:

1. Go to [Security → Report a vulnerability](https://github.com/Keystones-Lab/hunch/security/advisories/new).
2. Describe what an attacker could do, the steps to reproduce it, and the Hunch and Windows versions.

You should hear back within a week. We will agree on a fix and a disclosure date with you, and credit you in the release notes unless you prefer not to be named.

## What is in scope

- Reading, changing or sending files outside the folders a user chose.
- Anything that sends the index, file contents or search queries off the PC. Hunch only connects to the internet to download its AI model.
- Pasting into an app the user did not choose, or putting content on the clipboard without a user action.
- Code execution through a crafted file that Hunch indexes (PDF, Office, image, audio or video).
- Problems in the installer or the update path.

Out of scope: issues that need an attacker to already control the user's Windows account.
