# Notifications, watching, stars and your dashboard

You come back to GitHub after a few days away and find hundreds of unread notifications. Most of them are about work you never touched. The answer is not to read faster. It is to decide what GitHub tells you about, and to keep everything else as bookmarks you can visit when you choose.

GitHub gives you four tools for this: **watch levels**, **per-thread notifications**, the **notification inbox** and **stars**. Your **personal dashboard** ties them together with a feed of activity.

## Watching and starring: two different jobs

- **Watching** is like signing up for a newsletter. Activity in the repository can reach you as notifications, on the web or by email.
- **Starring** is like adding a bookmark. It saves the repository so you can find it again. It sends you no notifications.

Many people mix these up. If you want to be told when something happens, you watch. If you only want to remember a project, or show that you value it, you star.

## Watch levels

The **Watch** button at the top right of a repository page opens a menu with four levels.

| Level | What reaches you |
|---|---|
| Participating and @mentions | Only threads you take part in: ones you opened, commented on, are assigned to or are mentioned in |
| All Activity | Every new issue, pull request, discussion and release |
| Ignore | Nothing from this repository, not even @mentions |
| Custom | Participating notifications plus the event types you pick, such as Issues, Pull requests, Releases, Discussions or Security alerts |

When you create a repository, or are given write access to one, GitHub usually starts you watching it. On a busy repository that can mean a lot of notifications, so check the level. You can see every repository you watch from the inbox: **Manage notifications > Watched repositories**.

## Following a single issue or pull request

You do not have to watch a whole repository to follow one conversation.

- When you open an issue or pull request, comment on it, are assigned to it or are @mentioned in it, GitHub adds you to that thread automatically.
- On any issue or pull request, the **Notifications** section in the right sidebar has a button to start or stop updates for that one thread.
- From the inbox you can also stop following a thread once your part is done.

This is the precise tool: follow the one bug you care about in a large project without hearing about everything else.

## The notification inbox

The inbox lives at `https://github.com/notifications`, behind the bell icon at the top of every page.

- **Filters**: built-in filters include Assigned, Participating, Mentioned, Team mentioned and Review requested. You can also type queries and save your own filters.
- **Done**: marks a notification as handled. It leaves the inbox but stays findable under **Done**.
- **Saved**: keeps a notification in a separate **Saved** list until you remove it, so it does not get lost.
- **Read and unread**: mark a thread unread to come back to it later.
- **Grouping**: view notifications by date or grouped by repository.

Some inbox queries you can type into the filter box:

```text
is:unread
reason:review-requested
reason:mention
repo:my-org/octo-app
is:issue-or-pull-request
```

`reason:` filters by why you got the notification, `repo:` narrows to one repository and `is:` filters by state or type. Check the GitHub documentation on managing notifications for the full list of qualifiers.

## Web vs email delivery

Where notifications arrive is a separate setting from what you watch. Open your profile picture menu, then **Settings > Notifications**.

- For **Participating** and for **Watching**, choose delivery **on GitHub**, by **email**, or both.
- Choose a default email address for notifications.
- With **custom routing**, you can send an organization's email notifications to a work address instead of your personal one.
- Other categories, such as Actions runs and Dependabot alerts, have their own delivery options.

A common pattern is to keep the web inbox for everything and send only participating notifications by email.

## Stars and lists

- Click **Star** on a repository to bookmark it. Click again to remove the star.
- Use the arrow next to the Star button to add the repository to a **list**, for example "Learning" or "Tools". You can create new lists from the same menu.
- Your starred repositories and lists appear on the **Stars** tab of your profile.
- A star is a public signal that you value a project. Star counts help other people judge interest in a project, and your stars help GitHub suggest related content to you.

## Your personal dashboard

When you are signed in, the GitHub home page is your **personal dashboard**. It shows a feed of activity from people you follow and repositories you watch or star, such as new releases and new stars, along with recommendations. It also gives quick access to your own repositories and recent work. The exact layout changes over time; the idea stays the same: the dashboard is a feed to browse, while the inbox is a list of things that may need you.

## Worked example: triaging a busy inbox

Say you belong to a team that works on `my-org/octo-app`, and your inbox has filled up.

1. Open the inbox and choose the **Review requested** filter. These threads are blocking someone else, so handle them first.
2. Open each thread, act on it, then mark it **Done**.
3. Switch to **Assigned** and **Mentioned**. Anything you need to come back to, **Save**.
4. Clear the remaining noise. For a thread that no longer concerns you, stop following it. If one repository keeps flooding you, change its watch level to **Participating and @mentions**, or **Custom** with only Releases.
5. In **Settings > Notifications**, turn email off for Watching so only participating threads reach your mailbox.

## Try it

1. Open any public repository you use, for example a library or tool you like.
2. Click **Watch > Custom**, tick **Releases** only and click **Apply**.
3. Click the arrow next to **Star**, choose **Create list**, name it `Learning` and add the repository to it.
4. Open your profile and check the **Stars** tab for the list.
5. Open the inbox, choose the **Participating** filter, then mark one notification **Done** and find it again under **Done**.
6. Open **Settings > Notifications** and review the delivery choices for Participating and Watching.
7. Clean up: set the repository back to the watch level you had before, remove the star and delete the `Learning` list if you do not want to keep them.

## Exam tips

- Watching sends notifications; starring sends none. Expect a question that tests this difference.
- **Ignore** blocks every notification from a repository, including @mentions. **Participating and @mentions** is the quiet level that still tells you when you are needed.
- To hear only about releases, choose **Custom** and pick Releases, not All Activity.
- To follow one issue or pull request without watching the repository, use the **Notifications** button in that thread's sidebar.
- **Done** removes a notification from the inbox but keeps it findable; **Saved** keeps it in a separate list.

## Key terms

- **Watch level**: the setting that decides which activity in a repository becomes a notification for you.
- **Notification inbox**: the page at github.com/notifications that lists your notifications and lets you filter and triage them.
- **Done**: an inbox action that marks a notification as handled and moves it out of the main list.
- **Saved**: an inbox list for notifications you want to keep.
- **Star**: a bookmark on a repository that also signals appreciation; it sends no notifications.
- **Star list**: a named group of starred repositories shown on your profile's Stars tab.
- **Personal dashboard**: the signed-in home page with a feed of activity and recommendations.
