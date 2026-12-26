# A real dependency bug in npm's semver

**Would a package manager accept a prerelease when the caller explicitly allowed it?** An open tilde range and its wildcard equivalent disagreed at the lower boundary. [Issue 512](https://github.com/npm/node-semver/issues/512) is linked by [upstream PR 878](https://github.com/npm/node-semver/pull/878). The maintainers list the fix in [release 7.8.5](https://github.com/npm/node-semver/releases/tag/v7.8.5).

## Why the test matters

A developer checking only the stable version 1.2.0 sees success in both releases. The prerelease 1.2.0-rc exposes the difference. With includePrerelease enabled, 1.2.* accepts that version in both libraries. The equivalent ~1.2.* rejects it in 6.3.2 and accepts it in 7.8.6. A fully specified ~1.2.0 must still reject the earlier prerelease. That control helps detect a fix that widens every range.

| Installed version | Stable control | Reported case | Examples passed each round |
|---|---|---|---|
| 6.3.2 | Pass | Fail | 8 of 12 |
| 7.8.6 | Pass | Pass | 12 of 12 |

In both rounds the older library failed examples 1, 9, 10 and 11. All other observations agreed with the stated expectations. These are 12 examples repeated twice on two versions, giving 48 observations of one underlying issue.

## Reproduce from the repository root

Use Node 24 and the locked dependencies. In Windows PowerShell run

```powershell
npm.cmd ci
npm.cmd run check:semver
```

On Linux use `npm ci` and `npm run check:semver`. The GitHub Actions workflow runs this check separately from the synthetic benchmark. The dashboard links to the [archived observations](../../public/semver-results.json). Both the [adapter](replay.cjs) and the [contract](contract.json) retain their original bytes. The adapter's project label identifies the original baseline. A new execution uses the current checkout.

The [check](check.cjs) runs the two locked package versions in the existing replay engine. It checks contract and adapter hashes, version identities, exact failed examples and all observation rows against the archive. It excludes host-specific Node metadata from the row comparison. Missing versions, a different installation layout, unexpected outcomes or execution errors cause a nonzero exit. Investigate these separately before drawing conclusions about library behavior. Temporary results are removed after each run.

## Scope

This retrospective extension used the public fix description before specifying the expected outcomes. It used the two package versions already installed at the paths in the ProofGate lockfile on Linux, Node 24.24.0. These are different major versions. The comparison reproduces the behavior and cannot isolate the effect of one commit. It does not run the exact parent and merge of PR 878. A separate experiment could compare 7.8.4 and 7.8.5 directly.

The external adapter exercises ProofGate's replay and observation layer. It does not go through the five native business contracts, human freeze or production verdict classifier. It does not change the original benchmark. The helper was prepared after PR 5. The integration adds a separate regression command and a static dashboard summary. No human approval or external user testing is claimed.
