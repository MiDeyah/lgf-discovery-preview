# GSAP licence

GSAP 3.15.1 (core `gsap.min.js` and the `ScrollTrigger.min.js` plugin) is © GreenSock / Webflow.
It is used under the **GSAP Standard "no charge" licence**: https://gsap.com/standard-license

Each file keeps its original header unchanged:

```
@license Copyright 2026, GreenSock. All rights reserved.
Subject to the terms at https://gsap.com/standard-license.
```

The official npm package (`gsap@3.15.1`) ships no separate licence file. Its `package.json` declares
`"license": "Standard 'no charge' license: https://gsap.com/standard-license."`, so the binding text is
the page linked above. Read it there before a public launch.

## Provenance

| File | Raw | gzip -9 | SHA-256 |
|---|---|---|---|
| gsap.min.js | 73,357 B | 28,460 B | 3d1bea374ab1b703cc5c4105358eec63c4465efdc573931dc116e34a0a190c1b |
| ScrollTrigger.min.js | 44,683 B | 18,012 B | b5bb360661f478f0ff6ffa11500d8ce5e2b6aaf6f7288237cdca3aac9548035a |

The files were copied unchanged from `dist/` of the npm tarball (`npm pack gsap@3.15.1`), and the
tarball's integrity was checked against the registry:
`sha512-63yjWRFWj3QRP1UOuD8kcidCcy3nxb1mMRpwHr/xJRvPfm9GtWOXFAYUiL0ro1fgPq2nY53LR+98pAgy9BumBg==`.

The site serves both files locally and makes no request to a CDN.
