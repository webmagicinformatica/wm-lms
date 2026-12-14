# Rolling out GHAS: pilot, phases and developer adoption

Imagine you turn on every security feature across two hundred repositories on a Monday. By Tuesday there are thousands of alerts. Developers are blocked by push protection and don't know why, and pull request checks fail for reasons nobody explained. Soon people dismiss alerts in bulk, or ask for the features to be switched off. The tools worked. The rollout did not.

GitHub Advanced Security (GHAS) is now sold as GitHub Secret Protection and GitHub Code Security for private and internal repositories. Whatever your plan, the rollout problem is the same. You need coverage that rises steadily, new problems stopped at the source, a backlog that shrinks, and developers who trust the alerts.

## Start with a pilot

A **pilot** is a small first rollout on a few repositories, used to learn before you go wide. Pick a few **critical** repositories that are:

- important to the business and actively developed
- owned by teams willing to give honest feedback
- a mix of the languages and build tools you use

The pilot shows you things no plan can predict:

- real alert volume and how many alerts are false positives
- whether CodeQL can build your compiled languages, and how long scans take
- the questions developers ask when they meet an alert or a blocked push
- for private repositories, the likely licence use, because licences are counted by **active committers**

Write down what you learn and update the plan before the next phase.

## The phase order

| Phase | Feature | Why at this point |
|---|---|---|
| 1 | Secret scanning and push protection | A leaked secret can be used straight away. Provider patterns are high confidence, so alerts are rarely noise. Push protection stops new leaks at push time, so the backlog stops growing while you clean it up. |
| 2 | Dependabot alerts and security updates | Many fixes are a version bump, and Dependabot opens the pull request for you. Grouping keeps the pull requests manageable. |
| 3 | Code scanning with CodeQL default setup | Default setup needs no workflow file, but findings need code changes and judgement, so it comes after the easier wins. Move repositories that need it to advanced setup later. |
| 4 | Merge protection | Turns findings into a gate on pull requests, once teams understand the results. |

When we look at security configurations, you'll see how to apply each phase to many repositories at once instead of one by one.

## Add merge protection gradually

Merge protection is a **ruleset** on your default branch with the code scanning merge protection rule. The rule has thresholds for security alerts and for other alerts.

- Start narrow: block only **critical** security alerts, so a merge is stopped only for the most serious problems.
- As teams learn the tools, lower the threshold to **high or higher**.
- Apply it to the pilot repositories first, then to everyone else.
- Use the same idea for dependency review: start by failing only on the most severe findings.

On GitHub Enterprise Cloud, rulesets also offer an evaluate mode that reports what would be blocked without blocking. Check the rulesets documentation for what your plan supports.

## Bring developers along

Tools don't change habits. People do.

- **Security champions**: a developer in each team who knows the tools, answers the first questions and passes feedback to the security team.
- **Training**: short sessions on reading an alert, following a data-flow path and responding to a push protection block. Where your plan includes Copilot Autofix, show how to review its suggestions.
- **Announcements**: before each phase, say what changes, when, and where to get help.
- **A written bypass and dismissal policy**: so decisions are consistent and stand up in an audit.

## Write a bypass and dismissal policy

The policy says when bypassing push protection is acceptable, how alerts may be closed, and who checks those decisions. Delegated bypass and delegated dismissal let you require approval inside GitHub; availability changes, so check the current documentation.

Here is a short example policy:

```markdown
## Push protection bypass
- Allowed reasons: used in tests, false positive
- Real secrets: never bypass; revoke and rotate

## Alert dismissals
- Always choose a reason and add a comment
- Won't fix needs approval from a security champion

## Review
- Security team reviews bypasses and dismissals monthly
```

Keep it short enough that people actually read it, and keep it in a repository everyone can see.

## Measure progress and avoid alert fatigue

**Alert fatigue** happens when people see so many alerts, or so many low-value ones, that they stop reading them.

Use security overview to measure progress:

- The **coverage** view shows which repositories have each feature enabled, so you can watch coverage rise phase by phase.
- The **risk** view shows open alerts by severity, so you can see whether the backlog is shrinking.
- Track a few metrics over time, such as open critical and high alerts and mean time to remediate.

To keep the signal useful:

- Stop new problems first: fix what appears in pull requests.
- Start CodeQL with the default query suite; consider `security-extended` later.
- Clear the older backlog in focused pushes, such as a security campaign, instead of handing every team a thousand alerts at once.
- Group Dependabot pull requests and use auto-triage rules to cut noise.
- Dismiss false positives with a reason, so the decision is recorded.

## Worked example

Asha's company has about thirty repositories (an illustrative number).

1. **Pilot**: three repositories: a payments API, the web front end and a Python service. The team finds that one Java service needs a manual build for CodeQL.
2. **Phase 1**: secret scanning and push protection on every repository. Champions handle the first blocked pushes.
3. **Phase 2**: Dependabot alerts and security updates, with grouped pull requests.
4. **Phase 3**: CodeQL default setup everywhere, with advanced setup for the Java service.
5. **Phase 4**: a ruleset blocking critical alerts on the pilot repositories, later all repositories, then lowered to high or higher.

After each phase, Asha checks the coverage view and the risk view before moving on.

## Try it

1. Open your organization's page, then **Security** to see security overview. If a view is not available on your plan, open the **Security** tab of each lab repository instead.
2. Note which features are enabled on which repositories.
3. In your lab repository, select **Add file > Create new file**. Name: `docs/rollout-plan.md`.
4. Write your pilot list, the four phases with a target date each, and the merge protection threshold you would start with.
5. Add a bypass and dismissal policy section, using the example above as a starting point. Commit the file.
6. Clean up: if you don't want to keep the plan, open the file, select the **...** menu, then **Delete file**, and commit.

## Exam tips

- Know the recommended order: secret scanning and push protection first, then Dependabot, then code scanning default setup.
- Secret scanning comes first because leaks can be used straight away and push protection stops new ones.
- A pilot on a few critical repositories is the expected first step; it also helps estimate licence use by active committers.
- The coverage view answers "where is it enabled"; the risk view answers "what is open and how serious".
- For alert fatigue questions, look for answers about phasing, narrow merge thresholds and fixing new alerts in pull requests first.

## Key terms

- **Pilot**: a small first rollout used to learn before going wide.
- **Phase**: one step of the rollout that adds one group of features.
- **Security champion**: a developer in a team who supports others with the security tools.
- **Merge protection**: a ruleset rule that blocks merges when code scanning finds alerts above a threshold.
- **Bypass and dismissal policy**: written rules for pushing past a block and closing alerts.
- **Alert fatigue**: when too many alerts lead people to ignore them.
- **Coverage**: the share of repositories with a feature enabled.
