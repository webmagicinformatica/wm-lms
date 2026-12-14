# Audit logs, network settings and troubleshooting Copilot

A developer messages you: "Copilot stopped working." Yesterday the editor showed suggestions. Today it shows nothing. Usually Copilot itself is fine. The cause is a seat, a policy, an excluded file, a sign-in problem, a limit, or the network between the editor and the Copilot service.

This lesson shows where to look for each cause and in what order. It covers the audit log, proxy and certificate settings, firewall hostnames and the Copilot logs inside the editor.

## The five common causes

Check these first. They explain most reports.

| Cause | What the user sees | Where to check |
|---|---|---|
| No seat or plan | No suggestions for the signed-in account | The organization's Copilot access settings, or the user's Copilot settings on github.com |
| Policy turned off | A feature, such as chat or the coding agent, is missing for every member | Organization or enterprise Copilot policies |
| Excluded file | Suggestions in most files, none in some | Content exclusion settings; the status icon shows Copilot is disabled for that file |
| Signed out or wrong account | A prompt to sign in, or no access with a personal account | The accounts menu in the editor |
| Rate limit or used-up allowance | A message about a limit; requests pause | Wait, check usage, or check the plan |

Two notes:

- An excluded file with no suggestions is **working as intended**. Content exclusion stops completions in that file and stops it being used as context.
- Copilot Free has monthly limits. When they are used up, requests stop until the allowance resets or the plan changes. Check the current plan documentation for the exact limits.

## Audit logs: evidence for settings and seats

When the cause sits with the organization, the audit log is your evidence. It records who changed what, and when.

- **Organization:** open the organization's **Settings**, then in the **Archive** section of the sidebar choose **Logs > Audit log**.
- **Enterprise:** the enterprise has its own audit log in the enterprise settings. Enterprise-level policy changes appear there.

To list only Copilot events, search with:

```text
action:copilot
```

You'll see events such as seat assignments, seat removals and policy changes, with the actor and the time.

What the audit log does **not** hold: the prompts people type and the suggestions they receive. It records settings and seats, not usage content. For how long events are kept, check the current audit log documentation.

## Network: proxies, certificates and firewalls

If accounts and policies look right but many people in one office have the problem, look at the network. In most companies, traffic goes like this:

1. The editor sends a request to a **corporate proxy**.
2. The proxy passes it through a **firewall**.
3. The firewall lets it reach the **Copilot service**, if the hostname is allowed.

### Proxy settings

In VS Code, set the proxy in your user settings (`settings.json`):

```json
{
  "http.proxy": "http://proxy.example.com:8080",
  "http.proxyStrictSSL": true
}
```

- `http.proxy` holds the proxy address and port.
- `http.proxyStrictSSL` controls certificate checking. Keep it `true`.

Copilot in VS Code can also pick up the `HTTPS_PROXY` and `HTTP_PROXY` environment variables. JetBrains editors have their own proxy settings page.

### Custom certificates

Some proxies inspect encrypted traffic and present their own certificate. If the editor does not trust it, every request fails with a certificate error. Do not turn strict checking off. Install your company's root certificate in the operating system's trust store, which the editor can use.

### Firewall hostnames

The firewall must allow the hostnames Copilot uses, such as `github.com`, `api.github.com` and hosts under `githubcopilot.com`. The list changes over time. GitHub keeps the full, current list in its Copilot allowlist reference, so give your network team that page, not a list copied from memory.

## Reading Copilot logs in the editor

When the cause is still unclear, read the logs.

- **VS Code:** open **View > Output** and choose **GitHub Copilot** or **GitHub Copilot Chat** from the list. The log shows sign-in, network and certificate errors in plain text. Look for the first error, not the last one. Later errors often follow from the first.
- **Collect Diagnostics:** run **GitHub Copilot: Collect Diagnostics** from the Command Palette. It checks your connection to each Copilot host and shows the results. Share them with your network team.
- **JetBrains:** Copilot writes to the IDE log. Open it from the **Help** menu (Show Log in Explorer, or Show Log in Finder on macOS).

## Worked example

**Developer one** gets suggestions in most files but none in one settings file. Start with the Copilot status icon in the editor. It shows Copilot is disabled for this file, and its menu says the file is excluded. That is the cause. Nothing is broken.

**Developer two** gets nothing anywhere, and the status icon asks them to sign in. They sign in with a personal account that has no seat, so still nothing. They switch to the work account and suggestions return. If that had failed too, the organization audit log, filtered with `action:copilot`, would show whether their seat was removed and by whom.

The order: status icon, sign-in and account, seat and policy (audit log), then network and logs.

## Try it

1. Open VS Code or a Codespace with Copilot signed in.
2. Click the Copilot status icon in the status bar and read the menu. Note the account and whether Copilot is enabled for the current file.
3. Open **View > Output** and choose **GitHub Copilot** from the list. Find the lines about sign-in.
4. Open the Command Palette (`Ctrl+Shift+P`, or `Cmd+Shift+P` on macOS) and run **GitHub Copilot: Collect Diagnostics**. Read the connection results for each host.
5. If you own an organization with Copilot Business, go to **Settings > Archive > Logs > Audit log** and search `action:copilot`. Read one event and note the actor and time.
6. Clean up: close the diagnostics tab without saving. Nothing else was created.

## Exam tips

- The audit log records Copilot **settings and seat** changes, not prompts or suggestions. Filter with `action:copilot`.
- For "one user stopped working", think seat, sign-in or account first. For "a feature is missing for everyone", think policy.
- No suggestions in one file while others work points to **content exclusion**, not a fault.
- For corporate networks, the fix is proxy settings, a trusted root certificate in the OS trust store, and allowing the hostnames in GitHub's allowlist reference. Turning off certificate checking is not the right answer.
- Copilot logs in VS Code are in the **Output** panel under GitHub Copilot.

## Key terms

- **Audit log:** a record of who changed what, and when, in an organization or enterprise.
- **Seat:** a Copilot licence assigned to one user by an organization.
- **Policy:** an organization or enterprise setting that turns a Copilot feature on or off for members.
- **Content exclusion:** a setting that stops Copilot from suggesting in, or reading, matching files.
- **Proxy:** a server that forwards traffic between the editor and the internet.
- **Root certificate:** the certificate the operating system trusts. Proxies that inspect traffic need theirs trusted.
- **Allowlist:** the hostnames a firewall lets through.
- **Rate limit:** a cap on how many requests can be made in a period.
