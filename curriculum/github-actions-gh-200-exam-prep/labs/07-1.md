# Lab: Register a self-hosted runner in a runner group

**Goal**

You create a runner group that only one repository may use, then register a self-hosted runner from your organization's settings and run it inside a Codespace. At the end the runner shows as **Idle** in `lab-group` with the label `lab`.

**Where and cost**

- **Environment:** the GitHub web UI for most steps, plus a terminal in a GitHub Codespace for the runner.
- **Time:** about 18 minutes.
- **Cost:** the lab fits a free GitHub account and a free organization.
  - Jobs on a self-hosted runner do not use your GitHub Actions minutes.
  - The Codespace uses your personal free monthly Codespaces hours. Choose the smallest machine type and stop the Codespace when you take a break.
  - Check the current GitHub billing documentation if you are close to your monthly limits.

**Before you start**

- You need the free organization you created when you set up your practice environment. You must be an **owner** of it. In these steps the organization is called `my-org`. Replace it with your own organization name everywhere.
- Runner group features depend on your plan. If your organization has no **New runner group** button, step 6 gives a fallback. Check the current GitHub documentation on runner groups for what your plan includes.
- **Why this lab uses private repositories.** Your practice fork of the sample app is public. A self-hosted runner that serves a public repository can run code from anyone who opens a pull request. The lesson on self-hosted runner risks covers this. Runner groups also block public repositories by default. So you create two small **private** repositories in the organization, just for this lab.

## Create two practice repositories

1. Go to `https://github.com/organizations/my-org/repositories/new`. You can also open your organization page and select **Repositories > New repository**.
2. Fill in the form:
   - **Owner:** `my-org`
   - **Repository name:** `runner-lab-allowed`
   - Visibility: **Private**
   - Turn on **Add a README file**, so the repository has a `main` branch.
3. Select **Create repository**.
4. Repeat steps 1 to 3 with **Repository name:** `runner-lab-other`. Keep it **Private** with a README.

You now have two empty private repositories. Only `runner-lab-allowed` will be allowed to use your runner.

## Create a runner group limited to one repository

5. Open your organization page and select **Settings**. In the left sidebar, under **Code, planning, and automation**, expand **Actions**. You see **General**, **Runners** and **Runner groups**.
6. Select **Runner groups > New runner group**. Fill in the form:
   - **Group name:** `lab-group`
   - **Repository access:** choose **Selected repositories**. Select the gear icon next to it, tick `runner-lab-allowed` only, and close the list.
   - **Allow public repositories:** leave this **unticked**.
   - **Workflow access:** leave the default, **All workflows**.

   Select **Create group**.

   *Fallback if you cannot create a group on your plan:* open **Runner groups > Default** and set its **Repository access** to **Selected repositories**, with only `runner-lab-allowed` ticked. Use `Default` wherever these steps say `lab-group`.
7. Back on the **Runner groups** page, check that `lab-group` appears in the list. Open it and confirm that the repository access shows exactly one repository.

## Register a self-hosted runner in a Codespace

8. In a new browser tab, go to `https://github.com/codespaces/templates`. Find the **Blank** template and select **Use this template**.
   - If you are asked for a machine type, choose the smallest one (2-core).
   - This Codespace belongs to your personal account, so it uses your personal free hours.
   - The runner does not need to live in the repository it serves. It only needs a Linux machine with internet access.
9. When the Codespace opens, open the terminal (**Terminal > New Terminal** if none is open). Run:

   ```bash
   uname -sm
   ```

   You should see `Linux x86_64`. This tells you which runner package to download.
10. Return to the tab with your organization settings. Select **Actions > Runners**, then **New runner > New self-hosted runner**.
11. On the **Create self-hosted runner** page, select:
    - **Runner image:** **Linux**
    - **Architecture:** **x64**

    The page shows two blocks of commands: **Download** and **Configure**.
    - The download commands contain the current runner version and a checksum. Always copy them from this page rather than from a guide.
    - The configure command contains a **registration token**. Treat it like a password. It expires after a short time (one hour), so finish the next steps without a long break. If it expires, reload the page to get a new one.
12. In the Codespace terminal, move to your home directory so the runner files stay outside the workspace folder:

    ```bash
    cd ~
    ```

13. Copy and paste every command in the **Download** block, one at a time.
    - The first creates an `actions-runner` folder and moves into it.
    - The `curl` command downloads the runner package.
    - The checksum command should print `OK` next to the file name.
    - The `tar` command unpacks the runner.

    When you are done, run `ls`. You should see `config.sh`, `run.sh` and a `bin` folder, among other files.
14. Copy the `./config.sh ...` line from the **Configure** block and run it. The script asks a few questions. Answer them like this:

    | Prompt | What you type |
    |---|---|
    | Enter the name of the runner group to add this runner to | `lab-group` |
    | Enter the name of runner | `codespace-runner` |
    | Enter any additional labels | `lab` |
    | Enter name of work folder | press Enter to accept `_work` |

    You should see messages that the runner is connected and successfully added, and that settings are saved.

    Type the group name carefully. A typo, or pressing Enter, puts the runner in the `Default` group. By default, that group allows every private repository in the organization, and the lab result would be wrong.

    **Fallback: configure without prompts.** Copy the token from the **Configure** block on the UI page. Replace `paste-token-here` with it and `my-org` with your organization, then run:

    ```bash
    export RUNNER_TOKEN='paste-token-here'
    ./config.sh --url https://github.com/my-org --token "$RUNNER_TOKEN" \
      --runnergroup lab-group --name codespace-runner --labels lab \
      --work _work --unattended
    ```

    The output is the same as the interactive run, without the questions.
15. Start the runner:

    ```bash
    ./run.sh
    ```

    After a few seconds, the terminal shows `Connected to GitHub` and then `Listening for Jobs`.
    - Leave this terminal open and running. Closing it stops the runner.
    - If `config.sh` or `run.sh` reports missing libraries, run `sudo ./bin/installdependencies.sh`. Then repeat the step that failed.
    - The runner itself must not run with `sudo`.
16. In the organization settings, open **Actions > Runners** and reload the page. Check three things:
    - `codespace-runner` is listed with the status **Idle**.
    - Its group is `lab-group`. Select the runner to see its details.
    - Its labels are `self-hosted`, `Linux`, `X64` and `lab`.

    If the runner landed in the wrong group, open **Runner groups > lab-group** and move the runner into it there.

**Check your work**

- **Actions > Runner groups** lists `lab-group` with exactly one repository, `runner-lab-allowed`.
- **Actions > Runners** lists `codespace-runner` as **Idle**, in `lab-group`, with the labels `self-hosted`, `Linux`, `X64` and `lab`.

**Clean up**

Keep the runner, the runner group, both repositories and the Codespace: the next lab sends jobs to this runner. If you take a break first, press `Ctrl+C` in the runner terminal and stop the Codespace (github.com/codespaces > **...** > **Stop codespace**). When you come back, open the Codespace again and run `cd ~/actions-runner && ./run.sh` to bring the runner back online.
