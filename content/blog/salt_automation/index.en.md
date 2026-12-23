---
title: "Salt Automation: A Winter's Tale 🎅"
date: 2026-12-13T11:28:31+01:00
draft: false
hideLastModified: true
summaryImage: "img/salt_automation.webp"
keepImageRatio: true
summary: "Encrypted pillars, Renovate, pre-commit and fully automated deployments: Saltstack with a little help from LLMs is a lot of fun."
showInMenu: false
tags: ["Git", "IaC", "Saltstack", "DevOps"]
---

Every now and then you read about people on the internet who wreck their servers with AI.
I think letting LLMs loose directly on your servers is reckless. What I do find very useful, though,
is using AI to develop automation, no matter whether it's Saltstack, Ansible, Chef or Puppet.

I've been using Salt for at least six years, but sometimes the development effort just wasn't worth the result.
That has changed drastically with the arrival of usable LLMs:
With the help of an LLM, I improved quality assurance and fully automated the deployment.

I want to share these improvements and how everything is set up. Maybe you can adapt some of it for your own infrastructure.

## Encrypting Secrets

The first point isn't really a big change, but it's very important for security: encryption.
Encrypt your secrets if they live in Git and not in a separate vault!
Saltstack supports this out of the box. I always thought it would take quite a bit of effort.
Yes, there is one extra step, but it's surprisingly small.

On the master, you create a key pair once. The private key never leaves the master,
while the public key can go into Git and is used for encryption:

{{< codeWide >}}
# Once, on the master
sudo -u salt gpg --homedir /etc/salt/gpgkeys --batch --passphrase '' \
  --quick-gen-key "salt-master" rsa4096 encrypt never
sudo -u salt gpg --homedir /etc/salt/gpgkeys --armor --export salt-master > salt-master.pub.asc

# Encrypt a secret (works on any machine that has the public key)
gpg --import pillars/gpg/salt-master.pub.asc
echo -n 'secret' | gpg --armor --batch --trust-model always --encrypt -r salt-master
{{< /codeWide >}}

The first line of the pillar file sets the renderer `#!yaml|gpg`, and the encrypted block is simply used as the value.
The master takes care of the rest when it renders the pillar.

Thanks to AI agents, this matters even more today, especially if you don't run the models yourself.
Anything stored in plain text in the repo can quickly end up in the context window of someone else's data center.

## Renovate

[Renovate](https://www.mend.io/renovate/) monitors dependencies and automatically opens pull requests when new versions come out.
I've been using Renovate for my Kubernetes setup for a while. But I only really understood how important it is with the vulnerabilities
`CVE-2026-123633` and `CVE-2026-123007`, better known as nginx2shell.
I didn't hear about them for a day or two. Thanks to Renovate and automated deployment, the system had already been patched by then.
At a time when AI finds more and more security vulnerabilities faster and faster, not having any update automation is almost negligent.

Renovate works great in the Docker and Kubernetes world. npm, Gradle, `pyproject.toml` and friends also just work.
Saltstack unfortunately doesn't, so you have to use a little trick.
(Here, too, AI gave me a big helping hand.)

The version numbers are defined in the pillars:

{{< codeWide >}}
#!yaml|gpg
bookstack:
  # renovate: datasource=github-tags depName=BookStackApp/BookStack versioning=regex:^v(?<major>\d+)\.(?<minor>\d+)(\.(?<patch>\d+))?$ extractVersion=^(?<version>v\d+\.\d+(\.\d+)?)$
  version: v26.09.2
  url: https://bookstack.hackwiki.de
  app_key: |
    -----BEGIN PGP MESSAGE-----
    ...
{{< /codeWide >}}

Above the version number goes a comment that tells Renovate this is a dependency and where to look for new versions, in this case the tags of the GitHub repo.
To keep Renovate from hitting the rate limit on github.com, I created a GitHub token that can only read public repositories.
In addition, the Renovate config needs a custom manager with a matching regex:

{{< codeWide >}}
  "enabledManagers": [
    ...
    "custom.regex"
    ],
  "customManagers": [
    {
      "customType": "regex",
      "description": "Versions-Pins in Pillars: '# renovate: datasource=... depName=... [versioning=...] [extractVersion=...]' direkt über '{% set x = \"...\" %}' oder 'key: value'",
      "managerFilePatterns": [
        "/^pillars/.+\\.sls$/"
      ],
      "matchStrings": [
        "#\\s*renovate:\\s*datasource=(?<datasource>\\S+)\\s+depName=(?<depName>\\S+)(?:\\s+versioning=(?<versioning>\\S+))?(?:\\s+extractVersion=(?<extractVersion>\\S+))?[^\\n]*\\n\\s*(?:\\{%-?\\s*set\\s+\\w+\\s*=\\s*|[\\w-]+:\\s*)[\"']?(?<currentValue>[^\"'\\s]+)[\"']?"
      ],
      "versioningTemplate": "{{#if versioning}}{{{versioning}}}{{else}}semver-coerced{{/if}}",
      "extractVersionTemplate": "{{#if extractVersion}}{{{extractVersion}}}{{else}}^v?(?<version>.+)${{/if}}"
    },
    ...

  "packageRules": [
    ...
    {
      "description": "States/Pillars: Merge auf master = sofortiges Deployment, daher nie automatisch",
      "matchManagers": ["custom.regex"],
      "automerge": false,
      "labels": ["deploy"],
      "minimumReleaseAge": "3 days"
    },
    ...
{{< /codeWide >}}

The important part is the `packageRules` entry: since a merge to `master` deploys immediately, Renovate never merges anything on its own for Salt.
On top of that, a release has to be at least three days old before it gets proposed. Broken releases are usually pulled within that window.

## Tests as a pre-commit Hook

Another useful tool is [pre-commit](https://pre-commit.com/). It automatically runs checks before every commit.
I went with a handful of linters and Python tests:

- **salt-lint** for the states
- **yamllint**, also for the pillars, which end in `.sls` but are plain YAML
- **markdownlint** for the documentation
- **shellcheck**, because the states also distribute shell scripts
- **pylint** and **pytest**, for the same reason and of course for the deployment script

On top of that come two small homemade checks using `pygrep`: one prevents states without a state ID (e.g. `service.running:` at the very left),
the other enforces consistent `from module import name` imports in Python.

Pytest is especially important for my `deploy.py`, which I'll get to in a moment.

## Gitea Actions

So that all of this doesn't just run locally, I use Gitea Actions. There are two workflows:

- **Renovate** runs once a day and opens a pull request when new versions are available.
- **Salt Deployment** starts on every push to `master`. First, all pre-commit checks run (`pre-commit run --all-files`),
  and only if they pass does the deploy job start and talk to the master via the Salt API.

{{< ascii title="git push origin master" color="green" effect="flicker" caption="From Renovate PR to minion" >}}
┌──────────┐    ┌───────┐    ┌───────┐    ┌───────────┐    ┌──────────────┐        ┌────────┐
│ Renovate ├───>│ Merge ├───>│ Tests ├───>│ deploy.py ├───>│ Salt-Master  ├──┬────>│ Minion │
└──────────┘    └───────┘    └───────┘    └───────────┘    │ (Salt-API)   │  │     └────────┘
                                                           └──────────────┘  │     ┌────────┐
                                                                             └────>│ Minion │
                                                                                   └────────┘
{{< /ascii >}}

A finished run looks like this, for example:

![Gitea update via Gitea Actions](img/update_gitea.png)

What you see here is a Gitea Action updating its own Gitea using the tools mentioned above.
It's a bit like Baron Munchausen pulling himself out of the swamp by his own hair. 😄

## The Deployment Script

Now for the magic secret: the deployment script. It was developed with Claude Code and has no dependencies beyond the Python standard library.

The script looks at which files have changed since the last push and uses `top.sls` to figure out what needs to run on which minions:

- Changed state: `state.apply` only on the minions the state is assigned to in `top.sls`, plus all minions with states that pull it in via `include`.
- Changed pillar: highstate on the minions it is assigned to in `pillars/top.sls`.
- Global changes (`top.sls`, `common`, `debian`, `alpine`): highstate on all minions.
- Triggered manually: also a highstate on all minions.
- A state that isn't assigned anywhere is skipped and never simply applied to `*`.

With `DRY_RUN=1` you can check locally what would happen without touching the Salt API.

One thing I added later is batch processing. Yes, Salt can do that itself, but via the API the response would take far too long.
So the script does its own batching (default: two minions at a time), so my infrastructure doesn't go down all at once.

The script is very much tailored to my infrastructure, but I'm sharing it here anyway.
Feel free to adapt it, or let your AI agents adapt it for you.

{{< codeFile
    file="/content/blog/salt_automation/deploy.py" language="Python" title="Python" icon="Python"
>}}

This isn't meant to be a guide to using this script. But it shows quite well how quickly you can get usable code with LLMs these days.
It works well enough for me, and in my homelab it's not a big deal if something breaks now and then.
If there's anything left to refine in this setup, it's most likely this script.

## Conclusion

Honestly: this is just damn cool shit. 🚀

A few years ago, a setup like this would have taken me weeks, and I probably would never have finished it.
Now I push to `master`, the linters complain or they don't, and a few minutes later exactly the right minions are updated.
Renovate even hands me the updates on its own, the secrets sit encrypted in the repo, and Gitea updates itself.

The trick: the AI never touches the servers directly. It helps build the code, tests and rules, and the actual work is done by deterministic, auditable pipelines.
That's how you use AI without wrecking your infrastructure, and quality actually goes up instead of down.

Give it a try. It's just plain fun!
