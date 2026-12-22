# Brightbug: source

Brightbug teaches Claude, ChatGPT, Gemini, GitHub and online safety to beginners. The same source makes the phone and web version, in `docs/`, and the Windows version, `course.html`.

## Files

| File | What it holds |
|---|---|
| `lessons.js` | All lesson text, each lesson's main question, and the word list. |
| `exercises.js` | Three more questions for each lesson. The format is explained at the top. |
| `labs.js` | The guided exercises inside some lessons, such as the prompt builder. |
| `questions.js` | How each kind of question looks and is checked. |
| `mascot.js` | Blink the firefly: the drawing, its moods, and the movement setting. |
| `sounds.js` | The sounds, written as short lists of notes, and the on/off setting. |
| `news.js` | Reads the news, and accepts only plain text and links to the makers' own sites. |
| `phone.js` | Installing on a phone, and the notice about a new version. |
| `sw.js` | Keeps a copy on the phone, so Brightbug opens without the internet. |
| `app.js` | Progress, rounds, review, streaks, points, screens and backup. |
| `styles.css` | Colors, type and layout. |
| `page.html` | The page frame, the icons and the name. |
| `site.txt` | The public address, once there is one. The Windows version reads its news from there. |
| `font.woff2` | Hanken Grotesk, under the license in `OFL.txt`. |
| `../docs/news.json` | The news itself. |

## After an edit

```
perl source/build.pl
```

On Windows, Git Bash includes perl. The builder checks the news file first and stops if something is wrong. Then:

- **Phones and web:** push `docs/`. People who have Brightbug open see a notice that it has been updated.
- **Windows:** run `Install.cmd` in the folder above.

Saved progress is matched by each lesson's `id`, missed questions by their position in `exercises.js`, and ticks by their position in a `tryit` list. Keep the ids and the order as they are, and add new questions at the end of a lesson's list.

## Putting it online

1. Put this folder in a public GitHub repository called `brightbug`. Commit with GitHub's private email address, not a personal one.
2. In the repository, open Settings, then Pages. Choose "Deploy from a branch", `main`, `/docs`.
3. Write the address, such as `https://NAME.github.io/brightbug/`, in `site.txt`. Build, push, and run `Install.cmd` again.

## Turning on the update job

`UPDATING.md` holds its instructions. It runs as a scheduled task in Claude's cloud, once a day, so the computer can be off:

- **Repository:** `brightbug`
- **Prompt:** both paragraphs below. Without the second one, the cloud's safety check can refuse to post news to `main`.

  > Read source/UPDATING.md in this repository and follow it.
  >
  > When docs/news.json changes, commit that file alone and push it straight to the main branch, not to a claude/ branch: the app reads its news from main. Never push a lesson change to main. Lesson changes wait in a pull request, as that file says.

- **Schedule:** every day, 5 in the morning, Pacific time
- **Network:** Limited, with these allowed: `www.anthropic.com`, `claude.com`, `openai.com`, `help.openai.com`, `blog.google`, `gemini.google`, `github.blog`, `blog.github.com`
- **Connectors:** none. It needs no email or files.

Each run counts toward the usage of the Claude plan it runs on. If the plan's limit is reached and paid extra usage is on, a run can cost money.
