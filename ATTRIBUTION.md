# Attribution and provenance

Proxy Euchre grew out of a GitHub fork of Daniel Noon's [`danielnoo/socketeuchre`](https://github.com/danielnoo/socketeuchre). Daniel's original commits and the untouched inherited application are preserved in the separate [`my-euchre`](https://github.com/tdotlab/my-euchre) repository, including its `archive/daniel-original` branch. This standalone repository starts with the rewritten application rather than importing the original repository's history.

The starting snapshot is `my-euchre` branch `proxy-euchre-rewrite`, commit `6a050211e92c4322f5dd3f39025c90ad105c7fcf`. That application's documented history describes a substantial rewrite assembled from a Grok-generated prototype, subsequent human-directed review and portability work, and a later frontend redesign.

The upstream repository does not contain a standalone license file. Its historical `package.json` declares `ISC`, while GitHub reports no detected repository license. This notice records provenance; it does not reinterpret or replace upstream licensing terms. The rewrite did not have a standalone project license at the time of this migration.

Proxy Poker is a separate project and repository. Sharing its visual language does not merge the two codebases or their histories. Inter is loaded from Google Fonts; the generated social images use fonts described in `scripts/generate-social.py`. Dependencies are subject to their own licenses.
