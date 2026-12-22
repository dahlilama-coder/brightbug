// Three extra questions for each lesson, on top of the one in lessons.js.
// Answers are shuffled on screen, so the order here only has to be the right one.
//   ['choice', question, [answers], index of right answer, why]
//   ['blank',  sentence with ___, [words], index of right word, why]
//   ['tf',     statement, true or false, why]
//   ['pairs',  instruction, [[left, right], ...], why]      each left and right must be unique
//   ['order',  instruction, [steps in the right order], why]
//   ['sort',   instruction, [label 0, label 1], [[item, 0 or 1], ...], why]
// Add new questions at the end of a lesson's list: missed questions are saved by position.
const EXERCISES = {
'what-is-ai': [
  ['tf', 'You need to know code or special commands to use an AI assistant.', false, 'Ordinary words are enough. If you can send a text message, you can use one.'],
  ['sort', 'Which tool fits each job?', ['Search engine', 'AI assistant'], [["Find a store's own website", 0], ['Draft a thank-you note', 1], ['Find the official bus schedule', 0], ['Explain a confusing letter in plain words', 1]], 'A search engine finds pages. An assistant writes something new.'],
  ['blank', 'An AI assistant ___ a new answer for you.', ['writes', 'looks up', 'copies'], 0, 'That is why it can also draft, explain, plan and build.']],
'how-it-writes': [
  ['order', 'Put these in order: how an AI builds a sentence.', ['You ask something', 'It looks at everything written so far', 'It picks a small piece that fits well', 'It adds that piece and goes around again'], 'It repeats this many times, one small piece at a time.'],
  ['blank', 'The engine inside an AI assistant is called a language ___.', ['model', 'library', 'program'], 0, 'It learned patterns from a huge amount of text.'],
  ['tf', 'If an answer reads smoothly, it is probably true.', false, 'It predicts what fits. Fitting well is not the same as being true.']],
'good-and-bad': [
  ['sort', 'Lean on it, or check it carefully?', ['Lean on it', 'Check it'], [['Rewording your own message', 0], ['The price of a flight', 1], ['Ideas for a birthday party', 0], ['A quote from a famous person', 1], ['The date of a court deadline', 1]], 'Words and ideas are its strong side. Exact facts need checking.'],
  ['blank', 'For health, money or the law, a qualified ___ should confirm.', ['person', 'website', 'assistant'], 0, 'It can help you understand and prepare. It should not make the final decision.'],
  ['tf', 'An AI assistant can help you prepare questions for a lawyer.', true, 'Preparing is a good use. The lawyer still gives the advice.']],
'big-three': [
  ['pairs', 'Match each assistant to its maker.', [['Claude', 'Anthropic'], ['ChatGPT', 'OpenAI'], ['Gemini', 'Google']], 'Knowing who makes a tool helps you find the real one.'],
  ['tf', 'You have to pay before you can try any of these three.', false, 'Each has a free version, with limits on how much you can use it.'],
  ['blank', 'Artifacts are things that ___ builds beside the chat.', ['Claude', 'ChatGPT', 'Gemini'], 0, 'You will make your own on Day 9.']],
'astra': [
  ['tf', 'Project Astra is an app you can buy.', false, 'It is a Google research project, tested by a limited number of people.'],
  ['blank', 'The part of Project Astra you can use today is Gemini ___.', ['Live', 'Pro', 'Vision'], 0, 'It is the talking mode in the Gemini phone app.'],
  ['sort', 'A new AI tool appears. Good sign, or warning sign?', ['Good sign', 'Warning sign'], [["You are on the maker's own website", 0], ['An app called "Astra Pro" is for sale', 1], ['It says clearly what it does with your information', 0], ['Nothing says which company made it', 1]], 'Ask who makes it, what it can see, and what it does with your information.']],
'sign-up': [
  ['pairs', 'Match each tool to its real address.', [['Claude', 'claude.ai'], ['ChatGPT', 'chatgpt.com'], ['Gemini', 'gemini.google.com']], 'Type the address yourself and you will not land on a copy.'],
  ['sort', 'Safe way in, or risky?', ['Safe', 'Risky'], [['Typing claude.ai yourself', 0], ['Clicking an ad above the search results', 1], ['A link in an email you did not expect', 1], ['Using the links in this course', 0]], 'Fake AI sites are a common trick, and ads can lead to them.'],
  ['tf', 'You need to enter a card number to learn the basics.', false, 'The free plan is enough to start.']],
'first-chat': [
  ['order', 'Put the steps of a first chat in order.', ['Type what you want', 'Send it', 'Read the reply', 'Say what to change'], 'It is a conversation, so the last step can repeat as often as you like.'],
  ['blank', 'On a computer, hold ___ and press Enter to add a line without sending.', ['Shift', 'Ctrl', 'Alt'], 0, 'Enter on its own sends the message.'],
  ['tf', 'You have to be formal for it to work well.', false, 'Everyday words are fine, and you cannot break it with a silly question.']],
'clear-request': [
  ['pairs', 'Match each part of a request to its example.', [['Task', 'Write a thank-you note'], ['Background', 'She looked after my dog for a week'], ['Shape', 'Four short sentences'], ['Limits', 'Do not mention the broken lamp']], 'Task, background, shape, limits.'],
  ['blank', 'A request to an AI is called a ___.', ['prompt', 'command', 'search'], 0, 'A clear prompt gets a clearer answer.'],
  ['choice', 'What is missing? "Write a note to my teacher about Friday. Keep it short."', ['The background: what is happening on Friday', 'The task: what it should write', 'The shape: how long it should be'], 0, 'It knows to write a short note. It does not know why Friday matters.']],
'examples': [
  ['tf', 'The assistant knows who will read the result, even if you do not say.', false, 'It only knows what you tell it, so say who it is for.'],
  ['order', 'Put these in order: letting it question you first.', ['Say what you want help with', 'Tell it to ask questions before it starts', 'Answer its questions', 'Let it write the result'], 'Its questions bring out details you might have left out.'],
  ['choice', 'You want it to match your writing style. What helps most?', ['Paste a sample that you wrote', 'Tell it to "sound like me"', 'Ask for a longer answer'], 0, 'One good example can do more than a paragraph of description.']],
'improve': [
  ['sort', 'Easy to act on, or too vague?', ['Easy to act on', 'Too vague'], [['Cut the second paragraph', 0], ['Make it better', 1], ['Make the ending warmer', 0], ['Try again', 1], ['Use shorter words', 0]], 'Name the problem, and the assistant does not have to guess.'],
  ['blank', 'Treat the first answer as a ___.', ['draft', 'final copy', 'test'], 0, 'Say what to keep and what to change.'],
  ['tf', 'You can ask for three versions and choose the one you like.', true, 'Ask it to say who each version suits, too.']],
'fresh-start': [
  ['order', 'A chat has become muddled. Put the fix in order.', ['Ask for a summary of what you decided', 'Copy the summary', 'Open a new chat', 'Paste the summary and carry on'], 'The new chat starts clean, with everything that matters.'],
  ['blank', 'How much an assistant can take in at once is called the context ___.', ['window', 'memory', 'box'], 0, 'In a very long chat, early details can get lost.'],
  ['tf', 'It is best to keep every subject in one long chat.', false, 'One subject per chat keeps things clear.']],
'compare-tools': [
  ['order', 'Put a fair test in order.', ['Write one prompt', 'Give that same prompt to each tool', 'Read the answers side by side', 'Note which one you would use'], 'The same prompt every time is what makes it fair.'],
  ['sort', 'Fair test, or not?', ['Fair', 'Not fair'], [['The same prompt in each tool', 0], ['A longer prompt for your favorite', 1], ['Checking which answer is correct', 0], ['Asking each one if it is the best', 1]], 'Judge the answers, not what the tools say about themselves.'],
  ['tf', 'Your own small test can tell you more than an old review.', true, 'Tools change often, and you know what matters to you.']],
'confident-mistakes': [
  ['blank', 'When an AI states something made up as if it were true, it is called a ___.', ['hallucination', 'virus', 'glitch'], 0, 'It looks just like a correct answer, which is why you check.'],
  ['sort', 'Check it first, or low risk?', ['Check it first', 'Low risk'], [['An exact statistic', 0], ['A friendlier version of your email', 1], ['The title and author of a book', 0], ['Names for your cat', 1], ['When a local store closes', 0]], 'Numbers, names, sources and local facts are where it slips most.'],
  ['tf', 'The newest versions never make things up.', false, 'They do it less, but none of them never do it.']],
'how-to-check': [
  ['pairs', 'Match each check to what you do.', [['Ask where it came from', 'Open the link and find the claim'], ['Give it the real document', 'Tell it to answer only from that text'], ['Check it another way', 'Use a calculator or an official site'], ['Invite doubt', 'Ask which parts it is least sure about']], 'Doubt tells you what to check. It does not replace checking.'],
  ['tf', 'A link you have not opened is good enough proof.', false, 'It could be broken, invented, or about something else.'],
  ['blank', 'Answer only from this. If it is not there, ___.', ['say so', 'guess', 'search for it'], 0, 'This keeps the assistant to the document you gave it.']],
'ask-a-person': [
  ['sort', 'Carry on, or bring in a person?', ['Carry on', 'Bring in a person'], [['Rewording a birthday card', 0], ['Changing the dose of a medicine', 1], ['Signing a contract for a house', 1], ['Choosing a book to read next', 0]], 'The more it could cost you, the more you check.'],
  ['blank', 'Before you act, ask: what happens if this is ___?', ['wrong', 'slow', 'new'], 0, 'If someone could be hurt or lose money, bring in a qualified person.'],
  ['tf', 'In an emergency, start with the AI because it answers fastest.', false, 'Call your local emergency number.']],
'never-share': [
  ['sort', 'Can it go in, or should it stay out?', ['Can go in', 'Stays out'], [['A confusing sentence from a letter', 0], ['Your online password', 1], ['A code sent to your phone', 1], ['A recipe you want to change', 0], ["A friend's medical details", 1]], 'Would you be comfortable if a stranger read it? If not, leave it out.'],
  ['choice', 'You want help with a message about a coworker. What should you write in place of the name?', ['Person A', 'Their first name only', 'Their initials and job title'], 0, 'A first name or job title can still point to one person.'],
  ['tf', 'Made-up numbers usually work just as well when you ask for help.', true, 'The assistant needs to understand the problem, not your real details.']],
'privacy': [
  ['pairs', 'Match each tool to its setting.', [['Claude', 'Help Improve our AI models'], ['ChatGPT', 'Improve the model for everyone'], ['Gemini', 'Gemini History']], 'Look for these in Settings. Menus move, so look for similar words.'],
  ['tf', 'A temporary chat in ChatGPT is erased the moment you close it.', false, 'It stays out of your history and training, but OpenAI may keep a copy for up to 30 days.'],
  ['blank', 'Turning a setting off does not make a chat ___.', ['secret', 'shorter', 'free'], 0, 'Private details should still stay out.']],
'accounts': [
  ['sort', 'Does it make your accounts stronger or weaker?', ['Stronger', 'Weaker'], [['A different password for every site', 0], ['One good password used everywhere', 1], ['A code from an app when you sign in', 0], ['A passkey', 0], ['Recovery codes in a shared folder', 1]], 'If one site is broken into, the others should stay safe.'],
  ['blank', 'Two-step sign-in is also called two-factor authentication, or ___.', ['2FA', 'VPN', 'PIN'], 0, 'You will see "2FA" in the settings of many sites.'],
  ['tf', 'With two-step sign-in on, a stolen password alone is enough to get in.', false, 'They would also need your code or your phone.']],
'tricks': [
  ['sort', 'Spot the scam.', ['Looks fine', 'Scam sign'], [['"Read me the code we just texted you."', 1], ['"Your appointment is Tuesday at 2."', 0], ['"Pay in the next 10 minutes or lose your account."', 1], ['"Call the number on the back of your card."', 0], ['"Do not tell your family about this."', 1]], 'Urgency, secrecy and requests for codes are the signs to stop.'],
  ['order', 'An urgent call asks for money. What do you do, in order?', ['Hang up', 'Find a number you already had', 'Call the person back yourself', 'Decide once you know what is true'], 'Slowing down is what breaks the trick.'],
  ['blank', 'Hidden text that tries to give an AI instructions is called prompt ___.', ['injection', 'sharing', 'copying'], 0, 'It matters most when an assistant can act for you.']],
'files': [
  ['order', 'Put these in order: getting help with a document.', ['Remove private details', 'Add the file to the chat', 'Say what you want from it', 'Check key numbers in the original'], 'Private details come out before anything is sent.'],
  ['tf', 'It can misread a blurry photo.', true, 'It can also skip part of a long file, so check what matters.'],
  ['choice', 'You add a long appliance manual. Which request helps most?', ['"What do I need to do each month, and on which page?"', '"Here is my manual. What do you think of it?"', '"Read this very carefully from start to finish."'], 0, 'It says what you want and tells you where to check.']],
'projects': [
  ['blank', 'A project keeps chats, files and standing ___ in one place.', ['instructions', 'payments', 'passwords'], 0, 'You write them once, and every chat inside can use them.'],
  ['sort', 'Project, or a quick one-time chat?', ['Project', 'One-time chat'], [['Planning a garden all year', 0], ['Converting cups to grams', 1], ['Learning Spanish every week', 0], ['Fixing one sentence', 1]], 'A project pays off when you keep coming back.'],
  ['tf', 'Claude and ChatGPT both have projects on their free plans.', true, 'The free plans limit how many projects or files you can have.']],
'reuse': [
  ['pairs', 'What does each one use now?', [['Claude and Gemini', 'Skills'], ['ChatGPT', 'Plugins'], ['Any tool at all', 'Your own document of prompts']], 'Names change. Saving what you repeat is still a good idea.'],
  ['tf', "A guide from last year might show buttons that are gone now.", true, 'Check the date of a guide, then the official help page.'],
  ['choice', 'You type the same instructions every week. What should you do?', ['Save them where you can reuse them', 'Shorten them a little each time', 'Trust the assistant to remember them'], 0, 'A plain document works in every tool.']],
'connect': [
  ['sort', 'Lower risk, or read closely first?', ['Lower risk', 'Read closely first'], [['Reading your calendar', 0], ['Sending an email', 1], ['Deleting files', 1], ['Listing your unread messages', 0], ['Buying something', 1]], 'Reading is lower risk than acting.'],
  ['blank', 'Connecting an app is like lending someone a ___.', ['key', 'book', 'pen'], 0, 'Lend it only when you have a reason, and take it back after.'],
  ['tf', 'It is a good idea to connect every app at once.', false, 'Connect one at a time, and only what you need.']],
'why-github': [
  ['pairs', 'Match each word to its meaning.', [['Code', 'Written instructions for a computer'], ['Git', 'Keeps the history of your files'], ['GitHub', 'A website that stores and shares projects']], 'Git is the tool, and GitHub is the place.'],
  ['choice', 'What problem does Git solve?', ['Losing track of which version is which', 'Files that are too big to email', 'Spelling mistakes in your code'], 0, 'It keeps every saved version, so you can always go back.'],
  ['tf', 'You must install Git before you can use GitHub.', false, 'You can do a lot on GitHub in your browser.']],
'repository': [
  ['pairs', 'Match each word to its meaning.', [['Repository', 'A project folder with its history'], ['README', 'The front page of a project'], ['Public', 'Anyone can see it'], ['Private', 'Only people you invite can see it']], 'Start with private while you learn.'],
  ['sort', 'You found a program on GitHub. Good sign, or warning sign?', ['Good sign', 'Warning sign'], [['It was updated last month', 0], ['Many people use it', 0], ['It has no README and no named maker', 1], ['It tells you to turn off your antivirus', 1]], 'Look at who made it, how recent it is, and who else uses it.'],
  ['tf', 'A program is safe to run because it is on GitHub.', false, 'Anyone can post there.']],
'commit-branch': [
  ['order', 'Put the cycle in order.', ['Create a branch', 'Commit a change', 'Open a pull request', 'Merge it'], 'Main stays untouched until the merge.'],
  ['pairs', 'Match each word to its meaning.', [['Commit', 'A saved version with a note'], ['Branch', 'A separate copy to experiment on'], ['Pull request', 'Asking to bring changes into main'], ['Merge', 'Accepting the changes']], 'These four words cover most of what you will do on GitHub.'],
  ['blank', 'The original version of a project is called ___.', ['main', 'first', 'home'], 0, 'Branches start from main, and merges go back into it.']],
'hello-world': [
  ['order', 'Put these GitHub steps in order.', ['Create a repository', 'Create a branch', 'Edit the README and commit', 'Open a pull request', 'Confirm the merge'], 'This is the whole exercise, and professionals use the same steps.'],
  ['blank', 'To edit a file on GitHub, open it and click the ___.', ['pencil', 'star', 'plus sign'], 0, 'The plus sign at the top makes something new.'],
  ['tf', 'You can do this whole exercise in your browser.', true, 'You do not need to install anything or write code.']],
'secrets': [
  ['order', 'A key has leaked. Put the fix in order.', ['Cancel the old key', 'Make a new key', 'Store the new key outside the repository'], 'Canceling comes first, because someone may already have copied it.'],
  ['pairs', 'Match each word to its meaning.', [['API key', 'A long password for a program'], ['.env', 'A separate file for secrets'], ['.gitignore', 'A list of files Git leaves out']], 'Together they keep secrets out of the repository.'],
  ['tf', 'Deleting a file also removes the key inside it from the history.', false, 'The history still holds the old version, so cancel the key.']],
'artifacts': [
  ['choice', 'Nothing opens when you ask Claude for a tool. Where do you look?', ['Settings, then Capabilities', 'Settings, then Privacy', 'The Projects page'], 0, 'Turn on code execution and file creation there.'],
  ['sort', 'Does it work on the free plan, or need a paid one?', ['Free plan', 'Paid plan'], [['A tip calculator', 0], ['A quiz you play in one sitting', 0], ['A tracker that saves what you type for next time', 1], ['A checklist you print', 0]], 'Tools that save data between visits need a paid plan.'],
  ['tf', 'You can change an artifact by asking for the change in the chat.', true, 'Say what to change, the same way you would improve an answer.']],
'plan-first': [
  ['pairs', 'Match each plan question to its answer.', [['Who will use it?', 'My two kids'], ['What must it do?', 'Show whose turn it is'], ['What should it not do?', "Ask for anybody's full name"], ['How will I know it works?', 'Friday shows the right person']], 'Two minutes on these questions saves a lot of fixing.'],
  ['blank', 'A short plan for something you want to build is called a ___.', ['brief', 'commit', 'branch'], 0, 'It says who, what, look, limits, and how you will test it.'],
  ['order', 'Put these in order.', ['Choose a small tool', 'Let Claude ask you questions', 'Read the plan and fix it', 'Ask Claude to build it'], 'Building comes last.']],
'build-it': [
  ['order', 'Put these in order.', ['Build the smallest useful version', 'Test it', 'Change one thing', 'Test it again'], 'Testing after each change tells you what caused a problem.'],
  ['sort', 'Normal use, or trying to break it?', ['Normal use', 'Trying to break it'], [['Entering 50 and pressing Split', 0], ['Leaving the box empty', 1], ['Typing letters where a number goes', 1], ['Splitting a bill between 4 people', 0], ['Clicking the button twice, fast', 1]], 'Do both. People will do unexpected things with your tool.'],
  ['tf', 'You have to read the code to know whether your tool works.', false, 'Use it, and check that it does what you asked.']],
'fix-it': [
  ['pairs', 'Match each part of a problem report.', [['What I did', 'I typed 50 and pressed Split'], ['What I expected', '25 each'], ['What happened', 'It showed 0']], 'Three short facts tell Claude exactly where to look.'],
  ['choice', 'Three fixes in a row have failed. What now?', ['Go back to the last version that worked', 'Ask for a fourth fix in the same chat', 'Add the next feature and come back later'], 0, 'You can also start a new chat with your plan and the problem.'],
  ['tf', 'If there is an error message, copy all of it.', true, 'The part you leave out may be the part that matters.']],
'bigger-tools': [
  ['blank', 'A tool that carries out a task over many steps is called an ___.', ['agent', 'artifact', 'account'], 0, 'It does the work with you, not just the talking.'],
  ['pairs', 'Match each tool to what it does.', [['Claude Cowork', 'Longer tasks with your files and apps'], ['Claude Code', 'Works inside a project folder'], ['Codex', 'A coding tool from OpenAI']], 'All three can change real files, so set some habits first.'],
  ['sort', 'Good habit, or risky?', ['Good habit', 'Risky'], [['Give it one folder', 0], ['Give it your whole computer', 1], ['Keep a backup', 0], ['Approve every request quickly', 1]], 'More power means more checking.']],
'project-github': [
  ['order', 'Put these in order.', ['Check for private details', 'Create a private repository', 'Add index.html', 'Paste in the README text', 'Improve it on a branch'], 'The check comes first, because the history is hard to clean.'],
  ['choice', 'Which of these should stay out of the repository?', ['A file with your home address in it', 'The README for your tool', 'The code for your tool'], 0, 'Real names, addresses and private numbers stay out, even in a private one.'],
  ['tf', 'Putting your code on GitHub turns it into a website.', false, 'It stores the code and its history. Keep opening the tool in Claude to use it.']],
'final': [
  ['order', 'Put your final project in order.', ['Write a plan', 'Build a small version', 'Test it and fix a problem', 'Check it for private details', 'Save it on GitHub'], 'You have now practiced every one of these.'],
  ['pairs', 'Match each habit to what it gives you.', [['Clear requests', 'A useful first answer'], ['Checking', 'Made-up facts get caught'], ['Security', 'Your accounts stay yours'], ['Small steps', 'You know which change broke it']], 'These four habits work in any AI tool.'],
  ['tf', 'When a guide and your screen disagree, check the official help page.', true, 'Tools change often, and the maker knows first.']]
};
