# Tool logos (TL-01..05)

Official logo files for tools that had no logo on the site, used by `app/scripts/set_tool_icons.py`.
Owner decision P10-46: official files only, never drawn or AI-made. `manifest.json` names the source of each one.

- **Renderer logo library** (`wm-course-renderer` `assets/logos/`, P10-45): copied unchanged. Its own sources are the
  AWS Architecture Icons, Azure Public Service Icons V25, Google Cloud icons, CNCF artwork, Simple Icons and devicon;
  terms in that repo's `assets/logos/LICENSES.md`.
- **Azure Public Service Icons V25** (https://learn.microsoft.com/en-us/azure/architecture/icons/): Azure Firewall,
  AI Search, Language, Speech, Blob Storage (Storage Accounts icon), Database for PostgreSQL, Container Apps. Used
  unmodified, as Microsoft's icon terms require.
- **Project repositories**: kind (`kubernetes-sigs/kind`), Envoy Gateway (`envoyproxy/gateway`), Bicep (`Azure/bicep`),
  gVisor (`google/gvisor`), systemd (`systemd/brand.systemd.io`, the logomark), Agent Development Kit
  (`google/adk-python`), httpx (`encode/httpx`), promptfoo (`promptfoo/promptfoo`).
- **Simple Icons CDN** (CC0 brand marks, the same place the site's auto-match uses): referenced by URL, not copied.

Where a product has no mark of its own in these sources, the entry uses its parent product's or vendor's official
mark and says so in `note` (kubectl → Kubernetes, Vault Agent → Vault, AWS certifications → AWS).
`no_official_logo` lists the tools left with the letter fallback because no official file was found.

To add a logo: put the official file in `files/`, add an entry to `manifest.json`, run the script (dry run first).
