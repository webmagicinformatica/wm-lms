# Malicious packages: typosquatting, dependency confusion and install scripts

A teammate adds a small helper package. The tests pass and the pull request is merged. Later you notice two things. The package name is one letter different from the one they meant. And the package has been running its own code on every install, on laptops and on runners.

## Vulnerable is not the same as malicious

A **vulnerable** package is an honest package with a bug. Tools such as Dependabot and dependency review find these by matching your versions against published advisories.

A **malicious** package is built to cause harm. On the day you install it, there may be no advisory at all, so a check for known vulnerabilities may not flag it. When it installs, its code runs with your permissions:

- on a laptop: your files, your environment variables and anything you are signed in to
- on a runner: any secret your workflow placed in an environment variable, such as cloud credentials

Attackers have three common ways to get a malicious package into your build.

## Typosquatting and look-alike names

Typosquatting means publishing a package under a name that looks almost like a popular one. It works like a counterfeit product: the packaging looks almost identical to the real one, so you only notice if you look closely. Common tricks:

- a missing or extra letter, or two letters swapped
- a hyphen added or removed
- a suffix such as `-js` or `-utils`
- a scope that looks like a well-known one

Before you add a package:

- Copy the exact name from the project's official documentation or repository, not from memory or a search result.
- Run `npm view <name>` and check the repository link, the maintainers, the versions and the publish times.
- Treat a very new package with few downloads and no source link as a warning sign.
- Read the list of new packages that dependency review shows in the pull request.

## Dependency confusion

Dependency confusion needs no typing mistake. Say your company has an internal package, `billing-utils` version 1.2.0, on a private registry. An attacker learns the name, perhaps from a leaked `package.json` file or an error message, and publishes `billing-utils` version 99.0.0 on the public registry.

If your build can reach both registries, or a proxy merges them, the tool may choose the public package, often because its version number is higher. The attacker's package installs, its scripts run inside your build, and nothing in your own code changed.

Defenses:

- Put every internal package under a **scope**, such as `@my-org`, and map that scope to your private registry in the project's `.npmrc` file. npm then asks only that registry for `@my-org/...` packages.
- Register the same scope (an organization) on the public registry, so nobody else can publish under it.
- Use a **proxy registry**, for example Verdaccio, Sonatype Nexus or JFrog Artifactory. It serves your private packages, caches approved public ones, and never looks up an internal name in the public registry.

```ini
# .npmrc in the project root
@my-org:registry=https://npm.example.com/
```

Keep the access token for the private registry out of this committed file. Put it in your user-level npm config or in a CI secret.

## Install scripts

npm packages can define lifecycle scripts named `preinstall`, `install` and `postinstall`. npm runs them automatically during the install, for every package in the dependency tree, including the dependencies of your dependencies that you never chose directly. That makes the install step a sensitive step in any pipeline.

You can switch these scripts off for one command or for the whole project:

```bash
npm ci --ignore-scripts
```

```ini
# .npmrc in the project root
ignore-scripts=true
```

Two things to know:

- A few packages with native code need their install scripts to build. Handle those on purpose, after a review, for example in a separate step. Check the npm documentation for the options your version supports.
- With `ignore-scripts` on, commands that name a script, such as `npm test` or `npm run build`, still run that script, but npm skips their `pre` and `post` scripts.

## Lockfiles and npm ci

A lockfile, `package-lock.json`, records the exact version of every package in the tree, where it was downloaded from, and an integrity hash of its contents. Commit it, and review changes to it in pull requests like any other code.

| | `npm install` | `npm ci` |
|---|---|---|
| Lockfile | Can change it | Never writes it |
| `node_modules` | Keeps what is there | Removes it first |
| `package.json` and lockfile disagree | Adjusts the lockfile | Stops with an error |
| Needs a lockfile | No | Yes |

If a downloaded file does not match its integrity hash, the install fails, so a swapped package cannot slip in quietly. Use `npm ci` in pipelines so the lockfile decides exactly what gets installed.

## Worked example: a postinstall that reads your environment

This harmless demo package shows what an install script can see. It prints variable names, never values. A real attack would send the values to a server instead.

`package.json`:

```json
{
  "name": "demo-postinstall",
  "version": "1.0.0",
  "scripts": {
    "postinstall": "node collect.js"
  }
}
```

`collect.js`:

```javascript
// collect.js: a harmless demo. It prints variable names, never values.
const names = Object.keys(process.env);

const risky = names.filter((n) => /TOKEN|KEY|SECRET/.test(n));
console.log("postinstall can read:", risky);
```

## Try it

Use a Codespace or any terminal with Node.js and npm. Nothing here is published to a registry.

1. Create and pack the demo package:

```bash
mkdir demo-postinstall && cd demo-postinstall
cat > package.json <<'EOF'
{
  "name": "demo-postinstall",
  "version": "1.0.0",
  "scripts": {
    "postinstall": "node collect.js"
  }
}
EOF
cat > collect.js <<'EOF'
const names = Object.keys(process.env);
const risky = names.filter((n) => /TOKEN|KEY|SECRET/.test(n));
console.log("postinstall can read:", risky);
EOF
npm pack
```

`npm pack` creates the file `demo-postinstall-1.0.0.tgz`.

2. Install it into a new project, with a fake token in the environment:

```bash
cd .. && mkdir consumer && cd consumer
npm init -y
DEMO_TOKEN=not-a-real-token npm install ../demo-postinstall/demo-postinstall-1.0.0.tgz --foreground-scripts
```

You see the postinstall script run and print `postinstall can read:` followed by a list that includes `DEMO_TOKEN`. In a Codespace the list may include other names too, such as `GITHUB_TOKEN`.

3. Reinstall from the lockfile with scripts off:

```bash
rm -rf node_modules
DEMO_TOKEN=not-a-real-token npm ci --ignore-scripts --foreground-scripts
```

The package installs, but no `postinstall can read:` line appears.

4. Clean up:

```bash
cd .. && rm -rf demo-postinstall consumer
```

## Common mistakes

- Running `npm install` in CI, so the lockfile can drift during the build.
- Leaving internal packages unscoped, or not registering the scope on the public registry.
- Assuming a vulnerability scan will catch a malicious package on the day it is published.
- Committing a private registry token inside `.npmrc`.
- Adding a package by a name typed from memory.

## Key terms

- **Typosquatting**: publishing a package under a look-alike name of a popular package.
- **Dependency confusion**: a public package with the same name as a private one is installed in its place.
- **Lifecycle scripts**: `preinstall`, `install` and `postinstall`, which npm runs automatically during install.
- **Scope**: a name prefix such as `@my-org` that can be mapped to one registry.
- **Proxy registry**: a registry that serves private packages and caches approved public ones.
- **Lockfile**: `package-lock.json`, the exact versions, sources and integrity hashes of every installed package.
- **`npm ci`**: a clean install that follows the lockfile exactly and never changes it.
