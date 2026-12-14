# What Copilot sends, keeps and trains on

A security lead asks a fair question: when a developer presses Tab to accept a Copilot suggestion, where does the code go, and does anyone keep it? To answer well, you need to separate three things. These are the kinds of data Copilot handles, how long each kind is kept, and whether any of it is used to train models. This page gives you that structure. The exact numbers change, so it also shows you where to check them.

## Three kinds of data

GitHub's documentation describes Copilot data in three groups.

- **Prompts.** The bundle of information Copilot sends to the service. For a completion, this is the code around your cursor, plus context such as the file name, the language and other open files. For chat, it is your message plus any files, selections or references attached to it.
- **Suggestions.** What comes back: the code or text Copilot returns, whether you accept it or not. In chat, this is usually called the response.
- **User engagement data.** Usage events from your editor or another surface. Examples are a completion being accepted or dismissed, error messages and response times. It can include pseudonymous identifiers that link the events to your account.

Many questions depend on which of these a rule applies to, so keep them apart.

## How one request flows

1. Your editor gathers the prompt.
2. It sends the prompt to the Copilot service over an encrypted connection.
3. The service runs its filters and passes the prompt to a model.
4. The response is filtered again and returned to your editor as a suggestion.
5. Separately, the editor records engagement events, which GitHub keeps to measure and improve the service.

The useful question is this: after step 4, which of these pieces is still stored, and for how long?

## How long data is kept

For Copilot Business and Copilot Enterprise, GitHub's documentation sets retention by **surface**, meaning where you use Copilot.

| Surface | Prompts and suggestions | User engagement data |
|---|---|---|
| Code completions in the IDE | Not kept once the suggestion has been returned | Kept |
| Chat in the IDE | Kept for a limited period | Kept |
| Chat on GitHub.com, GitHub Mobile and the CLI | Kept for a limited period | Kept |

Engagement data is kept longer than prompts and suggestions. The exact periods are published in the Copilot documentation and the Trust Center. Take them from there, not from memory, because they have changed before.

For individual plans, such as Copilot Free and Copilot Pro, what GitHub keeps and how it may use it also depends on the personal setting described below. Read the current documentation for individual plans separately. Do not assume the Business table applies to them.

## Training and the plan you are on

| | Individual plans | Copilot Business and Copilot Enterprise |
|---|---|---|
| Who manages settings | You, for your own account | The organization or enterprise, through policies |
| Use of your data | Controlled by your personal product-improvement setting | GitHub states it does not use customer code to train its models |
| Content exclusions | Not available | Available to admins |

Content exclusions are a related control. When an admin excludes a file or path, Copilot does not offer completions in it and does not use it as context. Its contents are therefore not sent as part of a prompt. You will see the details and limits when we look at content exclusions.

## The personal setting for product-improvement data

On a personal account, open **Settings > Copilot** on GitHub.com. There you will find a setting that controls whether GitHub may use your prompts, suggestions and code snippets for product improvements. The label and scope of this setting have changed over time, so read its description on the page before you choose.

The setting applies to your personal account. If you get Copilot through an organization, the organization's policies apply to that seat, so check with your admin.

## The Trust Center is the source of truth

The **GitHub Copilot Trust Center** collects GitHub's answers on security, privacy, data flow and retention, and links to the detailed documentation. Search for "GitHub Copilot Trust Center" to find the current page. Use it for any question about numbers or commitments, both at work and when you study.

## Worked example: a security review

Asha's team is about to roll out Copilot Business. Her security lead asks four questions. Here is how you would answer each one.

1. *Is our code sent anywhere?* Yes. The prompt, which includes nearby code and context, is sent over an encrypted connection to the Copilot service.
2. *Is it stored?* For IDE completions, prompts and suggestions are not kept once the suggestion is returned. For chat and the other surfaces, they are kept for a limited period. Quote the current period from the documentation.
3. *Does it train GitHub's models?* No. GitHub states it does not use Business and Enterprise customer code for training.
4. *Can we keep certain files out entirely?* Yes, with content exclusions set by an admin, within their documented limits.

## Try it

1. Sign in to GitHub.com, select your profile picture and choose **Settings**.
2. In the left sidebar, select **Copilot**. If it has sub-pages, open the one that lists features and privacy options.
3. Find the setting about using your data for product improvements. Read its full description and note what it covers.
4. In a new browser tab, search for "GitHub Copilot Trust Center" and open it. Find the section on data retention.
5. Write down the current retention for IDE completions, chat and user engagement data. Compare it with the table above.
6. Clean up: if you changed the setting only to explore, set it back to your original choice. Nothing else was created.

## Exam tips

- Learn the three data kinds by definition: prompts go out, suggestions come back, and engagement data records what you did with them.
- Expect a contrast between IDE completions and chat. For Business and Enterprise, completion prompts and suggestions are not kept once returned, while chat prompts and responses are kept for a limited period.
- If a question names Business or Enterprise and asks about training, the answer is that customer code is not used to train models. A personal opt-out setting belongs to individual plans.
- Content exclusions reduce what is sent as context. They are available on Business and Enterprise and are set by admins.
- If a question depends on a specific retention period, confirm it in the current documentation while you study, because periods change.

## Key terms

- **Prompt**: the information Copilot sends to the service, such as your message or nearby code plus context.
- **Suggestion**: the code or text Copilot returns, also called the response in chat.
- **User engagement data**: usage events such as accepted or dismissed completions, errors and response times.
- **Retention**: how long data is stored before it is deleted.
- **Surface**: where you use Copilot, for example the IDE, GitHub.com, GitHub Mobile or the CLI.
- **GitHub Copilot Trust Center**: GitHub's published source for Copilot security, privacy and data handling.
