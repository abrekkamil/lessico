# Lessico Drill on your phone

A few files that together are a complete offline study app. No server, no
account, no build step: put them on any static host and open the URL.

```
index.html            the whole app
sw.js                 service worker, so it opens with no signal
it.html               the same app in Italian, made by prepare-italian.mjs from app-it.json
manifest.webmanifest  makes it installable to the home screen
icon.svg
```

## Putting it online

Any of these is free and takes a few minutes. **GitHub Pages** is the one to
pick if you already have an account, since you have a repository habit already.

**GitHub Pages**
1. Make a repository, public, called something like `lessico`.
2. Upload these four files to the root.
3. Settings → Pages → Source: `Deploy from a branch`, branch `main`, folder
   `/ (root)`. Save.
4. A minute later it is at `https://<your-username>.github.io/lessico/`.

**Cloudflare Pages** or **Netlify**: create a project, drag the folder onto the
deploy area, done. Both give an HTTPS URL immediately.

HTTPS matters: a service worker will not register over plain HTTP, so the
offline part only works on a real host, not on a file:// path.

## Installing it

Open the URL on the phone.

* **iPhone**: Share → Add to Home Screen. It then runs full screen with no
  browser chrome and keeps working in aeroplane mode. When the keyboard opens,
  iOS slides the page up under the clock; Lessico moves it back down by as
  much, so the word asked about stays at the top and the buttons sit just
  above the keyboard. A grammar question keeps what it asks, in English on its
  first line, in view while you type: a page that is too full is set tighter,
  and in Chrome on an iPhone, where there is less room, the bar at the top goes
  until the keyboard does. The Home Screen app and Safari keep separate storage, so
  they count as two devices: use one, or sync both.
* **Older iPhones**: made for iOS 15 and newer. Before iOS 16.2 some background
  tints are plainer. A browser too old to read the app gets a line that says so
  instead of an empty page. iOS 15 was imitated in tests (what it lacks was taken
  away from a newer browser), not tried on a phone.
* **Android**: the three-dot menu → Install app, or the prompt Chrome offers.

Everything lives in the phone's own storage after that, so a walk with no
signal is fine. Do not use private browsing: it is cleared when you close it.

## Getting your words onto it

1. Desktop app → **Phone sync** → **Export collection for phone**. That writes
   one JSON file with the words, meanings, sentences and your current progress.
2. Get the file to the phone: email it to yourself, put it in Drive or
   iCloud, or use a cable. Anything that ends with the file on the phone.
3. In the web app tap **Load a file** on the welcome screen and choose it.

Do this again only when the workbook itself changes, for example after adding
A2 words. It is roughly 600 KB for a thousand-word collection.

## Automatic sync (recommended)

Instead of carrying files, both devices can talk to one small free database
and keep themselves in step.

**Set it up once, about five minutes.** After this the phone needs no files
at all: it pulls the words down from the same database.

1. Make a free project at supabase.com. Any region; the nearest is fastest.
2. Open the **SQL editor**, paste in `supabase-setup.sql` from the desktop
   package, and run it. That creates two tables and their policies.
3. In **Project Settings → API**, copy the **Project URL** and the
   **anon public** key.
4. Desktop app → **Phone sync**: paste both, keep the suggested collection
   name, tick *Sync when the app opens and when a session ends*, then
   **Save and test** and **Sync now**.
5. Desktop → **Upload words** in the same dialog. That puts the whole
   collection in the database, so a phone can set itself up from nothing.
   Repeat it only when the workbook changes.
6. Phone → **Download from the database** on the welcome screen: paste the
   same three values, turn on the same switch, then **Download words**.

After that neither device needs anything from you. With its switch on, the
phone syncs by itself when it opens and when you come back to it after a few
minutes, when you finish or leave a session, a text or a lesson, when you
return to the menu with work unsent, a minute after the last change, and as
the app goes to the background, so nothing waits for the Sync button. Each
sync sends only the cards that changed, so a session's worth is a few kilobytes and works fine on
mobile data. The first one is larger because it seeds the table.

**A word on the key.** The anon key is designed to sit in a public app, and
the tables have no login, so anyone holding both your project URL and your key
could read your vocabulary progress. That is why the collection name is a
random string rather than "italian": it is what actually keeps the collection
private. Do not commit the key to the public GitHub repository. Type it into
the phone directly, where it is stored only in the phone's own database.

If a sync fails, nothing is lost. The devices simply diverge until the next
one, and per-card merging sorts it out then. With no signal the app says so
plainly and tries again next time. The offline copy holds only the app's own
files and texts, never answers from the database.

**Recommended upgrade.** Run `supabase-upgrade.sql` from this repository
once, in the same SQL editor. It does two things. It adds the `reading`
table, so finished texts, their answers, the words added while reading and
grammar progress reach your other phones (see Reading below); until then reading stays on the
phone it happened on, and the Sync screen says so. And it fixes a gap in how
changes are found. Each sync only asks for what changed since the
last one, and without this the "since" is measured by when a card was
studied. Answers given offline on a walk then look older than the other
device's last sync and can be skipped. The upgrade lets the database stamp
each upload itself. The phone notices it within ten minutes; until it is
run, the phone reaches back a day on every sync to be safe. The desktop needs the same
change to its own pull (see `cloud.py`), so until then its pulls can still
miss answers made offline. Use **Full resync** on the desktop if they
disagree.

## Studying on both

Progress files are small and carry only what changed.

**Before going out**: desktop → Phone sync → **Export progress**, load it on
the phone with **Sync → Import a file**.

**When you get back**: phone → **Sync → Export my progress**, then desktop → Phone
sync → **Import progress**.

Merging is per card and the newer answer wins, so the order does not matter and
nothing is lost if you forget a step. A card you studied on the phone updates
the desktop; a card you did not touch is left alone. Reviews are merged too, so
the activity chart is the same on both.

Skipping a sync is not a disaster either. The two copies simply diverge until
the next one, and then each card takes whichever answer was later.

## For a new learner

A phone that has no words yet starts with three questions: the language of the
app, what to learn, and how many minutes a day. On an iPhone in the browser a
page first shows how to put the app on the Home Screen, because the app there
keeps its own words.

**From zero.** The first 20 words (hello, yes, please, thank you…) come from
`vocabulary/start.json`, in four groups of five. Today shows one thing at a time
with one Start button. A new word is shown and said first, then tapped among
four answers, the other way round from box 3 on, and typed only much later. The
other studies open one by one:

| Day | What opens |
| --- | --- |
| 1 | words |
| 3 | small grammar lessons, one every few days |
| 4 | building sentences, from the day after the first lesson |
| 5 | the first text, as soon as its words have been met |
| 8 | songs and videos |
| 10 | own sentences |
| 14 | writing, and everything else |

What opens, opens with a new day, so the quests of a day do not change. “Show me
everything now” on Today opens the full app at once, and Settings → Help for new
learners brings the simple page back. The first time an exercise comes, a page
explains it with an example, and the “?” on every page says what to do there.
“Yes, a little or more” at the start gives the full app with the words to sort.

All of this hangs on `state.guide`. A collection without it, which is every one
made before or brought from the computer, sees none of it.

**A copy of the progress.** More → A copy of your progress saves the open
collection as a file and brings one back. It is for learners without a database;
the address and key of a database never go into the file, nor does the code of an
online copy (see *An online copy for learners of English*).

**More than one language.** The picture at the top left of Today opens the
languages of this phone. “Add a language” offers the ones that start in the app;
“Bring my words here” goes to the database or a file, with the address already
filled in. English is offered whatever language the menus are in. A language
started in the app is kept only on the phone and can be removed there while
another one stays; it can be put back until that page is left. One that syncs has
no such button.

### The app in Italian

`it.html` is the same app with its menus, hints and messages in Italian. It is
made from `index.html`, never edited by hand:

```
node --expose-internals prepare-italian.mjs            # writes it.html
node --expose-internals prepare-italian.mjs --check    # is it.html up to date?
node --expose-internals prepare-italian.mjs --missing  # texts without Italian, as JSON lines
```

It refuses code that an iPhone with iOS 15 cannot read: JavaScript newer than
2021, and patterns that look back (`(?<=` and `(?<!`).

**Run it after every change of `index.html`**, and put the Italian of a new text
in `app-it.json` first. A key there is the English text with its values as
`{0}`, `{1}`…; `"function: text"` is for a text that reads otherwise in one
place, and `"n: text"` for the noun after a number. `{0|parola|parole}` chooses
by the number, and `null` keeps a text as it is. Texts that are compared or used
as names in the code stay English, so never compare a shown text: ask for the
date or the state behind it.

The choice is kept on the device (`lessico-app` in its local storage) and
changes in Settings → Language of the app. Words and progress are the same in
both. Only a phone that uses the Italian page keeps it for offline use. The
lessons, texts and meanings of Italian and Turkish are still explained in
English. English is explained in Italian.

### English for Italian speakers

For someone who knows no English at all: 170 lessons of about five minutes in
`vocabulary/english-lessons.json`, 915 words and phrases and 66 rules, in seventeen
stages (`units`). The first eight are level A1 (the last one has `"level": "A1"`),
the others A2 (the last one has `"level": "A2"`): what happened yesterday, with thirty
irregular verbs grouped by how they sound (81 to 90), comparing and describing
(91 to 100), what will happen (101 to 110), advice and rules (111 to 120), what was
happening when something else happened (121 to 130), experiences and the third form
of the verbs (131 to 140), for how long and since when (141 to 150), the person who and the verb that follows a verb
(151 to 160), how it used to be and how things are made (161 to 170). The first ten lessons are words
only and everything in them is a tap. From lesson 11 on, lessons of words and lessons of one rule take turns,
and a few answers are written, always at the end, after the ones to tap.

A lesson of words shows what you will be able to say, then a few words at a time:
shown and said, with the sound written the way an Italian would read it, then
tapped. After that come sentences to build, a short conversation, up to three
words to write, and the sentences to say aloud. A lesson of a rule explains one
little thing at a time in Italian, each with a few gaps to tap, then sentences to
build and gaps to write; the line over the box says what to write. A question
answered wrongly comes back a little later in the same lesson.

A day is the words of the days before, thirty at most, two rules to review when
they are due, and one lesson or text. With twenty minutes a day it is forty-five
words and two lessons or texts. When more words wait than a day holds, the
shakiest come first. Once all lessons and texts are done, a conversation takes
the place of the lesson. A word comes
back after 1, 3, 8, 20, 45 and 90 days (`COURSE_DAYS`), a rule after 2, 6, 16, 40
and 90 (`RULE_DAYS`). A word that has come back a few times is written, six a day
at most; Settings → Your day turns the writing of words off. The last mistakes
with a rule are kept and shown on its page (Study → Your rules), and those
questions come first in the next review. Lessons can be left in the middle and
done again; doing one again changes nothing in the words.

In the file a word has `w`, `it`, the sound `s`, an example `ex` with `exIt`, and
sometimes a `tip`, or `say` when the voice should say something else than `w`.
`{…}` in a note or a rule marks what belongs together in the two languages. A gap
to tap has the text before and after it (`a`, `z`), the meaning `it`, the answers
`o` with the right one first, and sometimes `why`; a gap to write has every right
answer in `w` and, in `ask`, what to write. Use a word in a sentence only after the
lesson that teaches it. When the file changes, raise its `?v=` in `index.html` and
in `sw.js`.

Every two or three lessons, from lesson 12 on, a text to read takes the place of
the lesson: sixty-two in `reading/english-from-zero.json`, from 90 words and five
questions to about 590 and fifteen. A text that is too much for one day with its
questions is read one day and asked about the next. Its page has the new words on
top and every word can be tapped. The questions are those of the other readings,
the written ones last; they can be left in the middle, and the last mistakes stay
under the text. Settings → Your day turns the texts off; they are still found
among the lessons. Which lessons and texts make up a day follows only from what
was done before that day, so the list stays the same while it is being done.

In that file a text opens after the lesson `after` and uses only words known by
then or listed in `new` (word, meaning, sound). `p` holds its parts as pairs of an
English sentence and the Italian one, `q` the questions as in `reading/it.json`,
with Italian in `en`. `words` gives for every form in the text its entry in
`dict` (meaning, sound, the word it comes from), `forms` what the form is, such as
“al passato”, and `names` the words that are a name in this text (Mr Green).

`state.guide.lessons` keeps what was done, `state.guide.rules` the reviews and
mistakes of the rules, `state.guide.texts` when a text was read and done and its
last mistakes. The first one makes a collection one of these. Grammar, songs and
the other studies are not there for English yet.

**Saying it and writing it.** Every five lessons, from lesson 10 on, a short round
takes the place of a lesson (`uses` in the lessons file, thirty-three of them): a few
Italian sentences to say in English, then, from lesson 15 on, questions about the
learner with the first words given. Nothing is asked that the lessons before did not
teach. The voice is recorded to compare, or checked by the phone, or neither, as in
*Say it and write it*; *I cannot speak now* turns a round silent. What was written is
kept on **Your sentences** (Study). Settings → Your day turns the rounds off, or
only the writing.

**The sentence check** (`englishNotes`) needs no key and no connection. It knows
about a hundred and sixty mistakes Italian speakers make (*I have 20 years*, *she
work*, *I am agree*, *more big*, *if it will rain*, *I live here since ten years*,
*a friend of me*, *I don't know what say*) and explains each in Italian. It is no teacher: on lists
of wrong sentences it had not been tuned on, it found six or seven mistakes in ten, and
the page says that it knows the most common ones, not all. It stays silent on every
sentence of the course; in about 6,600 harder ones it spoke up wrongly in five. Its
word lists are `check` in the lessons file. *What does it say in Italian?* and
looking up a word the course does not have ask MyMemory, when tapped.

**Your verbs** (Study, from lesson 70 on) lists the irregular verbs met so far
(`verbs`: base, past, meaning, both sounds, the lesson, an example with its meaning;
then the third form, its sound, the lesson that brings it and, where it is not the
past, an example). *Practise* asks eight, the shakiest first: to tap, and to write
once a verb went well. The third form counts on its own, as `"see 3"`.

`state.guide.rounds` keeps the rounds and what was written, `state.guide.verbs` how
often in a row a verb was right.

### An online copy for learners of English

An English learner has no account. From the fourth day on, Today offers to keep
the progress safe: one tap makes a code of sixteen signs, and from then on the
progress saves itself online each time something is finished. On a new phone the
code brings it back (“What do you want to learn?” → *I have a code*), and with the
same code two devices can be used side by side. There is no email, no password and
no name. Whoever loses both the phone and the code loses the copy.

**Setting it up.** The copies live in a Supabase project of their own, never in the
one that holds your words. That one has no login, so its key opens everything in it.

1. Make a new, free project on supabase.com.
2. Open its **SQL Editor**, paste all of `friends-setup.sql` and press **Run**. The
   file checks itself at the end and answers “Lessico is ready”. It can be run
   again at any time and keeps the copies that are there.
3. Put the project's address (`https://….supabase.co`) and its **publishable** key
   (**Settings → API Keys**, it begins with `sb_publishable_`) into `friends.json`
   and publish it. This key may be public. A secret key may not, and the app takes
   no other key than a publishable one or the older `anon` one.

While `friends.json` is empty the app offers only the copy as a file.

**What is kept.** One table, `lessico_copies`, one row for each code and language.
Nobody can read or change the table through the address, only call three functions:
`lessico_load`, `lessico_save` and `lessico_delete`, each of which needs the right
code. Supabase's adviser lists them as functions that anybody may call; that is
meant to be so. From the code the phone makes two things (HKDF): a name for the
copy, which it sends, and a key, which it does not. The database keeps only a hash
of the name, and the copy is locked with the key (AES-GCM) before it leaves the
phone, so the owner of the project cannot read it either. The code has a check
sign, so a slip in typing it is noticed at once.

**Two devices.** A save names the save it started from. If another device has saved
in between, the phone gets that copy, puts the two together (`joinCopy`: of each
lesson, word and rule the newer state, all answers of both) and saves again.
Nothing new is brought in while an exercise is open. Whether to speak, the rounds
and the other switches stay as they are on each device.

**Limits.** A copy may have 400,000 characters. A finished course with years of
answers needs about a quarter of that; the oldest answers are left out before a
copy gets longer. There can be 500 copies in all and 30 new ones an hour. A free
project is paused after a week in which nobody uses it, and is started again on
its page at supabase.com; until then the phones keep everything and save it later.
After a week without a save, Today says that the copy is waiting.

## Sorting and adding words

The phone has the sorting pass too: the word alone, and you answer *I know
this*, *Hint* or *New to me*. It is the quickest way to place a fresh list, and
it works on a walk. Every day it comes as the **New words** quest: 1 to
10 words (your choice), one topic at a time so the words met together belong
together. Words you added yourself come first, then the topic you sorted
last until it runs out, then the biggest topic, with the words that have
none (General) after all the others; inside a topic the easier levels come
first. A word that was new to you, or nearly known, comes back
once as a flashcard after the others (its first review, and a graded one),
and a word you miss there comes back again, as practice. The round ends
with the words you met and where each one went. New words no longer turn
up in the review session: the daily quest is where they come in. The answer
shows the word in a sentence with its English; from a text of several lines it
is the one sentence with the word in it.

On a day with more than 60 words to review, new words **rest**, so the words
you have met come first: the Words quest says so, and **New words** stands among
the extras, where a round can still be started. What the day began with counts,
so the quest does not come back halfway through the reviews.

A word from a text or a song is grouped by its meaning (*Food*, *House*,
*Hobbies*…) rather than under Reading: that it came from reading is its own
mark and filter. A word whose meaning names no topic is under General.

**Add a word** on the Words page takes something you met during the day.
Type the word (for Italian *la finestra* works too: the article is kept
apart) and the rest is looked up: the reading texts' dictionary first, for
the meaning, kind of word, article, the level of the first text that uses
it and a sentence from that text with its translation; English Wiktionary
for a word the texts do not have, with its dictionary form and other
meanings a tap away. The topic comes from the meaning by the desktop's own
rules (for Turkish the word itself is checked too, at the start of the
word). Everything filled in is marked *suggested* and stays editable; a
word already in your list is flagged; *Add* saves what the form says and
clears it for the next one. The word starts in the sorting pass, first in
your next new words, and the desktop adopts it on the next sync,
rebuilding the gap sentence from your example. Another phone on the same
collection takes it in on its next sync too, without waiting for the desktop.
Downloading the words again keeps words made on the phone that the desktop
has not taken in yet, and keeps everything done in Reading.

**Add words** in Study brings vocabulary suggestions and manual entry
together. **Find new words** in Words opens the same browser, with an offline
Everyday extras pack of 71 original Italian cards and 71 original Turkish
cards, plus words from the reading glossary. Browse by topic or search in either language.
Entries already in the open collection are filtered out. A word stays in
the suggestion list until you choose to add it.

## Today's quests

The app is one dark room with bright cards, the same whatever the phone's
own light or dark setting. Each study keeps its colour everywhere: words
blue, grammar violet, reading orange, sentences green, words said and written
lime, songs pink.

**Your day** is your choice, in three numbers: 10, 15, 20, 30 or 45 **minutes**,
1, 2, 3, 4, 5, 7 or 10 **new words** and 5, 10, 15, 20 or 30 **words to review**.
Today asks for the minutes once and starts with 15; the button under *Today's
quests* and Settings open the page with all three, kept on the device. Until
you choose, there are 5 new words, and 15 reviews with 10 minutes or 30 with
more.

The words take their minutes first, about two new words or six reviews a
minute, and the studies fill what is left. (After a few studies your own times take the
place of these numbers, see [Time](#time).) For example:

| Minutes | New words | Reviews | Left for studies | Studies |
|---|---|---|---|---|
| 10 | 5 | 15 | 5 min | about one a day |
| 10 | 10 | 30 | none | extras only |
| 15 | 2 | 15 | 11 min | one or two a day |
| 15 | 5 | 30 | 7 min | one or two a day |
| 20 | 5 | 30 | 12 min | two a day |
| 30 | 5 | 30 | 22 min | three or four a day |
| 45 | 5 | 30 | 37 min | all five |

The study whose turn it is comes even when it is longer than the time left (a
lesson takes about eight minutes), and the next days pay it back, down to a day
of words alone; another joins it when the day goes over by two minutes at most.
So the days come to about the minutes you chose. One new word a day needs about
six reviews a day: with fewer, the page says how many new words fit your
reviews, as new words will rest on some days.

New words, the words due and the grammar lessons due come every day. The five
**studies take turns**, always in this order, so that a rule is learned, then
met in a text, then used: grammar, reading, sentences, say & write, listening,
and grammar again. With one a day a new lesson comes about every five days, with
two about every two. The page of the choice (*Your day*) shows the time for words and
for studies, and the next five days with about how long each takes; a grammar
review comes on top, one to five minutes.

**Your studies**, in Settings and on *Your day*, has a switch for each: grammar
lessons, grammar reviews, reading, sentences, say & write, writing and listening.
What you remove is not asked for, is not among the extras and gives its minutes
to the others; it stays under Study, at the end and marked *Not on Today*.
Without Say & write, Writing has that turn to itself. With all of them removed
Today asks for words only. The choice is kept for each language.

The minutes, the new words, the reviews, the studies, the words in a session and
the two choices for Writing **follow you to your other devices** with each sync,
in one row for all your languages; the latest choice counts everywhere. Sound,
voices and your AI key stay on the device.

A study waits for its turn until it is done, so a day off moves everything on by
a day and nothing piles up. One done **ahead of its day**, from the extras or
from anywhere in the app, leaves the days to come. Whose turn it is comes from
your own records (lessons tested, texts read, sentences, own words, songs),
which sync, so every device with the same choice shows the same day. Quests
never change halfway through a day because of what you do in it.

**Today** opens the app. At the top, a ring shows how many of today's quests
are done, each quest an arc in its colour (tap it for Progress). Below it,
a card for each quest still to do, two to a row, the one to do next
outlined. Under them **Extra, if you like** has a small card for each study not
asked for today, the one whose turn comes next at the front, with about how
long it takes; one done today gets a tick. A finished quest moves under **Done
today** as a smaller card that says what comes next in that study, with a
button for it (40 still due: Another 30; Next: the next lesson or text; the last
song: Another one). **The next days** shows the studies of today and the four
days after it, and says what you did ahead.

1. **New words**: learn your 1 to 10 words still to sort, one topic at a time. On a
   day with more than 60 words to review they rest and stand among the extras.
2. **Words**: review the due words, up to the number for your day, across as many
   sessions as needed. Session size controls how many words you see per
   round. Reviews can use the usual order or your Sort & filter in Settings.
3. **Grammar review**, on any day with lessons due: every lesson due, in one
   mixed test of a few minutes.
4. **Grammar**: a unit review waiting (see Grammar), else the first unfinished
   lesson in course order, continuing from its saved step. It is done with the
   lesson's final test, whatever the result; steps alone leave it to carry on,
   as mixed practice does. The test of another lesson or a challenge counts too.
5. **Reading**: a text using the grammar of the lesson tested last, when that
   test was above 90%, no text was finished since and a match is available.
   Otherwise it offers the next text in reading order.
6. **Sentences**: build five (free practice counts too), on the grammar
   lesson learned today, or the one whose steps you studied today, else the
   lesson learned last (*On your latest lesson*).
7. **Say & write**: say and write three words you know well (see Say it
   and write it), once three words are that far. With 10 minutes or more left for studies it is
   sometimes **Writing** instead: a text of your own with words of one topic (see
   Writing). The line under it says how many days the next one is away.
8. **Listening**: a song or a video (its Start asks which). It counts once it
   has played for a minute, or all of a video shorter than that, or when you
   play one of its games.

Whatever you study counts, from a card or from anywhere else: a lesson picked
on the Grammar page, a text from Reading or a song ticks the same quest, so
you choose what to study and the day still moves. The last card, **Today so
far**, counts the day study by study in things done: new words met,
different words reviewed, grammar lessons studied, texts read, sentences
built, words said and written, and songs, and **Last 7 days** below it shows a
column a day, stacked by study, with today on the right (both open Progress).
The language and the sync button sit at the top of Today.

**The bar on top** of a round says the same as the number beside it: at *15 of
30* it is half full. Words that come back because they were missed (*Again · 2
of 6*) or were new (*Check*) are a short round of their own with the bar in
amber, so the number of words in the round never changes on the way.

**The dock** along the bottom has five places. **Today** shows how many
quests are left. **Study** holds every study on one page, a tile each in its
colour: Words, Reading, Grammar, Songs, Videos, Sentences, Free practice, the grammar
tables and Add a word; its badge is the word reviews left for today's goal,
and it stays lit inside any study's page. **Next**, in the middle, starts the next quest of
the day from anywhere, in that quest's colour. Once all are done it offers an
extra and names it: the study whose turn comes next (**Lesson 3**, **Next
text**, **Listening**), then the words still due (**951 due**).
**Progress** is the history (the ring on Today opens it too).
**More** has sync, settings, languages and the guide, with a mark when a
sync has failed. A screen opened from a page (songs, settings, sorting…)
goes back to that page.

**Words** leads with today's review goal (*0 of 30 reviewed*), with every
due word as a smaller count beside it, and two ways through them, **Start
session** (today's goal; once it is met, **Another 30**) and **Sort & filter**, a tile for each exercise, **All your words**, Free
practice, Add a word and the word ladder.

**Start session** takes the oldest due words first (up to half of it words
not reviewed yet), with each topic's words side by side. In every session
the words answered by tapping (sorting, flashcards) come first and the ones
to type after them, so the keyboard comes up once; each group keeps the
session's order, and a missed flashcard comes back before the typing
starts. The first word to type says so above the card (*Typing from here:
20 words*). **Sort & filter**
takes the same due words in the order you choose (oldest due, newest due,
A–Z, or by topic) from the boxes you choose (each flashcard box, each
Level 2 box and Writing, with *Just learned* for box 1 and *Higher boxes*
for the rest) and the topics you choose. Its choices are kept for each
language, and answers move boxes as in any session; it is not free
practice. In both, and in the single-exercise rounds, a word you miss comes
back at the end of the session, up to three more times, until it is right.
Those goes are practice: the box keeps what the first answer did. **Reading**
has the texts, your reading words, Songs and Videos. **Grammar** has the lessons, the
grammar tables and Build sentences.

## Words, progress and sorting on the phone

### Time

While a study is open, on the screen and in use, its seconds are counted: for
the study and for the lesson, the text or the song. The clock stops two minutes
after the last touch (a song or video that plays keeps it going), when the app is
left, and on the pages with the dock. **Progress › Time** shows the time of the
last 7 days, 30 days or all days, a bar for each study, with how long one lesson,
text or round takes you; **Every lesson** lists the time of each lesson, text,
song and video. *Today so far* and a day of *Last 14 days* show the day's time.

The plan of the days uses these times. From the days before today (so nothing
changes during a day), each study's time is divided by how many were done, and
mixed with two of the app's own guesses, so a single odd day does not count for
much; it stays between half and double the guess. The times are part of a
device's day in the `reading` table; devices add up.

### All your words

**All your words** (on the Words page) lists everything
with a search box and filters, showing where each word sits: which level,
which box, and when it is next due. Its box filter opens a complete list for
any of the seven flashcard boxes or six Level 2 boxes. The box counts in
Progress are tappable too.

Progress covers every study, not only words. The streak counts a day with
any practice. **Last 14 days** stacks each day's answers by study (words,
reading, sentences and free practice, grammar, listening to songs and videos); tap a day for its
numbers and what they were: the texts finished, the lessons (steps, tests,
reviews), unit reviews and challenges, and the songs and videos played that
day, each opening with a tap. Each lesson's row is labelled **Learning** (its
steps, or a test before it was passed), **Review** (a review, or a test taken
again once learned, as reviews were before they were mixed) or **Practice**
(mixed practice, or a step gone over again); unit reviews and challenges are
reviews. Below the word ladder and boxes come **Reading** (texts finished per
level, answers right, words added while reading, the last text), **Grammar**
(lessons learned, due for review and in progress, average best test),
**Sentences & practice** (sentences built and free practice answers, with how
many were right) and **Listening** (the songs and the videos practised, each
with its best score in every game). Reading and Grammar each end with a
folded list by day, opened with a tap: **Texts by day** (the texts finished
each day, with their scores) and **Lessons by day** (each lesson's step
practice, tests, the day it was learned, reviews and mixed practice, with
scores). Tap a row to open the text or lesson. A lesson keeps its last 40
entries, and they sync with it. Sentences, free practice and song games are counted from this
version on. The counts sync through the `reading` table, a row per device per
day, so two phones add up rather than overwrite each other. A device's own
rows come back to it as well, so its counts return if its copy loses them (the
words downloaded again into a new copy); the larger count of each study wins.
And a day never shows less reading or grammar than the finished texts and the
lessons' logs record for it: those travel with the collection, so a text read
or a lesson taken shows in the day's bar and counts for **Today's goal** even
when the device that counted it has not synced its counts yet.

**How Lessico works** (under More) is the in-app guide. It explains the
recommended first steps, every box exercise and interval, the actual dates a
clean pass would produce today, grammar lessons and their review waits (all
right or a pass), reading unlocks, the three different reading lists, songs
and videos and what counts as listening, and the difference between graded
sessions and Free practice.

**Box dates.** A flashcard box asks one way: the word first, then its English,
and the next box the other way round. A right answer moves the word up a box
and it comes back 2, 4, 8, 16, 32 and 32 days later as it climbs the seven
boxes. Asking every box both ways, as the desktop does, took two days and two
answers a box, and with five new words a day the reviews grew faster than
thirty a day could clear. The mark a card carries is the same on both devices:
the desktop goes on with the way that is still missing there. Level 2 is for words you already know, so it waits
longer: 3 days after the flashcards, then 3, 5, 8, 13 and 21 days after each
clean pass, 2 days after a right answer with a letter or two of help, and a
week before Writing. Writing asks for three sentences a week apart. A wrong
answer still comes back the next day or the same day. These are the phone's
days; an answer given on the desktop uses the desktop's own, shorter ones.

**Sort** on the Words page opens the waiting list rather than showing words
at random. Filter by part of speech, level or topic, mark each word with
**Know it** (straight to the meanings) or **Don't know** (flashcards from
box 1), and sort the rest one by one.

Each collection is stored separately, so Italian and Turkish can both live on
the phone without disturbing each other. The language button at the top of
Today moves between them or starts another. Each language needs its
own collection name in sync settings. The phone remembers the database address
and key from the first language, so adding another asks only for its
collection name. Typing a name the
phone does not know while words are open asks whether it is another language
or a new name for these words, and before anything is sent the phone checks
that the collection holds the same language.

## Word details and listening

Once a word has been answered, its card shows **Details**: tap it for
everything the desktop knows about the word. That means each meaning with its
example and note, the example sentences with the word marked, the
explanations and the common phrases. Tapping a word in the **Words** tab
opens the same sheet.

**Check meanings**, on the Words page, lists your words whose entry in the
reading dictionary has a meaning they lack, with how many on the Words page
itself. Each shows your meanings and the dictionary's others, with **Add**
(they become your meanings, as below) and **Skip** (it stays skipped until
the dictionary offers something else); **Add all** adds them to every word
left. A meaning you already have in other words, by the games' own
matching, does not count as missing.

**Edit meanings**, at the bottom of the sheet, is for a meaning that is wrong
or missing (*tahta* came as "board", but it is also "wood"). Each meaning is
a row: change it, remove it with ×, or **Add a meaning**; the reading
dictionary's other meanings for the word are offered to add with a tap. On
**Save** every meaning is an answer the games take, Meaning writing asks for
each, and the sheet marks them as *your meanings*. **Back to the original**
returns to the meaning the word came with. Your meanings stay through
downloading the words again and sync to your other phones and laptops (as
rows of the `reading` table). The desktop app takes them in its automatic
sync too: the word's English and senses follow the phone, and Back to the
original puts back what it had there.

**Meaning writing** asks for each meaning on its own, counted as the desktop
counts them: a semicolon separates two meanings and a slash gives another
wording of the same one, so *la visita*, "visit; appointment/examination",
is two slots, *visit* and then *appointment* or *examination*. This holds for
words added on the phone too, whose English comes as one line. Three wrong
tries send the word back to flashcards; a meaning given twice costs no try.

An answer the app does not know may be right all the same (*flat* for
*apartment*). After every refused answer the app asks *Do you think "flat" is
right too?*, with the button **Yes, count it**: the try is given back, the answer counts, and it is kept as another wording of
that meaning (*apartment / flat*), which the games take from then on, on your
other devices as well. With several meanings the app asks which one it stands
for once they are all shown. The question is there after the answers are shown
too (with several refused answers you tap the one that was right), and then the
word is graded again. Edit meanings shows and changes what
was kept.

**Another word with the same meaning** (*iniziare* where the card is
*cominciare*, or *inizia* in a gap for *comincia*) is no mistake: the app says
so, tells how the word it asks for starts, and takes no try. It looks through
your words and the reading dictionary, in any form they have.

A word written with alternatives or a note, such as *mi sono perso/a* or
*la (pronome)*, is taken in any of its forms when you type it (in the
English → word meanings, Gaps, Writing and free practice's Type): *mi sono
perso*, *mi sono persa*, *la*. A short ending after a slash replaces the
last letters (*perso/a*); a longer one is another word (*il/la*).

**Gaps** say which form the missing word takes, in words: *io (I) ·
present*, *plural*, *dative (-e)*. The phone works it out itself, irregular
verbs too (*ho*, *vado*, *detto*), from the desktop's own tag when it cannot.
Where one spelling is two forms (*sono*: io or loro; *prendi*: you take or
take!), the rest of the sentence and its English decide, and when they do not,
both are named. A form without a name says *another form* or *with endings*
and is asked with the sentence's English, in box 4 as well. Typing the right
word in another form (*hai* for *ho*) says which form that is and which is
asked for; the first time it costs no try. *io ho* is right too.

**A wrong typed answer is shown beside the right one**, with the wrong letters
in red, an empty place where a letter is missing, and the missed letters marked
in the right answer: in Gaps, English → word, free practice's Type, songs and
videos, grammar, Conjugation and Build sentences. While tries are left, a near
answer also stays in the box to be put right; sending the same answer again
costs no try. Accents and the kind of apostrophe never count as mistakes in the
word exercises: *Dov’è* as an iPhone types it, *dov'e* and *dovè* are all
*Dov'è* (grammar and Conjugation do ask for the accents).

When a collection includes the generated `reading_texts` index, All your words
also shows how many reading texts contain each word and can filter to **In
reading texts** or **Not in reading texts**. Word details list the text title,
ID, level and whether the match was an explicit lemma mapping or exact visible
wording: the first five, and the rest a tap away. This makes the uncovered
vocabulary list usable as the plan for new reading texts. A word added from a
text on the phone is not in the desktop's index yet, so it takes the same kind
of entry from the texts on the phone.

The speaker buttons say the word or sentence aloud with the phone's own
voices. That costs nothing, needs no key and works offline. Next to a word's
speaker is a turtle that says it slowly, to catch every sound and repeat it.
Tap the speaker again within a few seconds and it is slower too.

During a session the word is said by itself. When the card shows it (the word
to give the meaning of, a sentence to translate), you hear it as the card
appears. When the card shows the English and you type the word, it is said
once you have answered, and the card's own speakers then say it again at
either speed. The speaker in the session bar turns this off and on; the phone
remembers the choice, and the buttons still work while it is off. The voice
itself is chosen in **Settings** (see below). If the device has no voice
for the language, it says so and where to add one. On an iPhone, voices are
added under Settings › Accessibility › Spoken Content › Voices, and the
*Enhanced* ones sound much better. On a Windows computer, Microsoft Edge has
Turkish, Italian and most other voices built in. Chrome brings only a few of
its own, Italian among them but not Turkish, and otherwise uses the voices
added to Windows under Settings › Time & language › Speech › Add voices.

## Settings

**Settings**, under More, keeps these for this
phone, for every language on it:

* **Words in a session**: 10, 20, 30 or 50. It sets the length of a session,
  a sorting round and a round of free practice. Up to half of a session can be
  words not studied yet.
* **Your day**: the minutes, the new words and the words to review a day, which
  decide the quests (see Today's quests). New words rest on a day with more
  than 60 words to review.
* **Your studies**: which studies Today asks for, for the language open now.
* **Today's review uses**: Start session, or your Sort & filter from the
  Words page.
* **Voice**: every voice the phone has for the language open now, with
  *Automatic* (the best one) at the top. Tap one to choose it and hear it.
  Voices belong to each device, so each phone keeps its own choice. The
  switch for saying words by themselves is here too.

## On a small screen

A question, its answers and what the app says about them are meant to be on the
screen together. Where they would run past the lower edge (Chrome on an iPhone
leaves about 393 × 627 points), the page sets itself closer, in up to three
steps, until they fit: in the word exercises, free practice, the sentence
pieces, the grammar questions and the verbs. Nothing changes where there is
room.

## Free practice

**Free practice**, under Study and on the Words page, is for playing
with words without touching their progress: no card moves, nothing becomes
due and nothing counts as a review. Pick the words by level, kind (nouns,
verbs, adjectives and so on), topic, and whether you have met them, then one
of three games:

* **Flip**: see the card, think of the answer, turn it.
* **Choose**: pick the right one of four.
* **Type**: see the English and type the word.

Flip and Choose go from the word to English, from English to the word, or
mixed. A round takes words at random, and at the end you can play the ones
you missed again. The phone remembers the last set-up.

A word's level is the reviewed CEFR level stored in its collection. When a
manually added word has no level yet, the first reading text that uses it can
provide one.

## Songs

**Songs**, under Study and on the Reading page, finds a song's lyrics by title or artist
through [LRCLIB](https://lrclib.net), a free public lyrics service that
answers the browser directly (no key, no server). The lyrics are fetched
when a song is opened and are never stored: only the titles of the last
twelve songs stay on the device, to reopen them. The cross beside a recent
song takes it off that list (its scores and timing stay). Songs played on your
other devices join the list once they sync. Before any song has been played the
page offers a few well-known, clearly sung songs **To start with** (titles only;
a tap searches for them). LRCLIB needs the title
spelt right, so when it finds nothing the screen offers **Did you mean?**:
close titles from MusicBrainz's typo-tolerant search and from LRCLIB
searches on single words, ranked by likeness to what was typed.

The song can play on the page: **Find it on YouTube** opens a YouTube search
for it, and the link pasted back plays in YouTube's privacy-enhanced player,
pinned above the lyrics, which then follow the video's own time. The link is
remembered for that song on the device. A video whose owner forbids
embedding says so and asks for another link. The song can also play
anywhere else, with **Start** pressed as it begins.

While the video loads its box is black and says so. If the player has not
answered in 7 seconds, or is not ready in 25, the app asks YouTube's other
address (*youtube.com* instead of *youtube-nocookie.com*) and remembers the
one that worked. When neither comes, it says so and offers **Try again** and
**Open it on YouTube**, instead of a white box that never fills.

LRCLIB times its lyrics to one recording, and the picker gives its length.
An official video is often longer (an intro, a closing scene). When the
video's length differs from the lyrics' by more than a few seconds, LRCLIB
is asked for the same song timed to the video's length and, if it has one,
offers **Use those lyrics**. Otherwise a longer video is taken to open with
an intro: the lyrics wait the difference (the clock counts it down, −0:41),
and as the singing starts the learner taps **Right** if they keep time or
**First line now** to line them up there; a shorter video offers **First
line now** alone. These sit in a bar under the pinned video, so they stay in
view as the lyrics move, and the bar goes as soon as one is tapped (a short
message says what was kept). The lyrics can also start a little early or
late on a video of the same length, so **First line now** stays under every
timed song's video, beside **Change video**: tap it as the singing starts.
Whatever is settled, and whenever a line's time or −1s/+1s lines the lyrics
up with the video, is remembered for that song and video on the device.

Each word is looked up in the reading texts' dictionary, including every
form a text explains: words in your list are green, those due today are
highlighted, and dictionary words you do not have yet are underlined. Tap
one to add it, with its lyric line as the example, as from a text. The line
above the lyrics counts every different word of the song once (by its
dictionary form when the dictionary knows it, otherwise as written): how
many there are, how many are already in your list and due today, and how
many are not in your list yet. A word
the dictionary lacks, in a song or a reading text, is looked up on English
Wiktionary (CC BY-SA): its meanings are offered, and an inflected form
(*bülbüller*, *vedrai*) is offered as its dictionary form (*bülbül*,
*vedere*) with that form's meaning, and a name (*Pietro*, *Venezia*, *Ayşe*)
is found under its capital; the reader can still write their own. When the
lyrics are timed, **Start** runs a clock with the song and lights the line
being sung; tapping a line's time jumps to it, and −1s/+1s fix a small
drift. A line kept as an example is a short quote in your own words list;
the lyrics themselves are not copied into the app or its repository.

**English under each line** (a switch on the song's card, remembered) puts
a small machine translation under every lyric line. **Each line is translated
once.** It happens when the song or video is opened, whether the switch is on
or off, and the English is saved with it line by line as it comes (the last
150 opened), so opening it again asks for nothing, and closing the app halfway
loses nothing. It syncs to your other devices (as `english:<id>` rows of the
`reading` table), and before anything is translated the app looks in the
database, and in the other songs saved here, for the same lines.

New lines come from, in this order:

1. **Your AI**, when there is a free key (More › Settings › Your AI teacher, see
   [Writing](#writing)). It gets up to 60 numbered lines a request and
   reads them together, so the English fits better. What it leaves out or
   refuses goes to MyMemory.
2. [**MyMemory**](https://mymemory.translated.net/doc/usagelimits.php), a free
   service without a key: 5,000 characters a day from one connection, about
   three new songs, or **50,000 a day with an email address**. You type it under
   More › Settings › Songs and videos. It stays in this device's own storage,
   is never synced or exported, and goes to MyMemory with each request.

When the day's amount is used up the card says how many lines are still without
English and leads to these two ways. The next day only the missing lines are
asked for. *Understand the lines* needs the English; until it comes the step
after it is open too.

Under the card, **Lyrics · Steps** turns the song into five steps that open one
by one. Nothing in them changes when words are due.

1. **Hear the words**: a word of the line is missing, pick the one you hear.
2. **Know the words**: pick what the missing word means.
3. **Understand the lines**: hear a line without its text and pick what it says.
4. **Build the lines**: the words of a line, shuffled, into their order.
5. **Write the words**: hear the line and write its missing word.

A step takes you through **every line** of the song, and is done when each
different line was right at the first try. The first round of gaps is the whole
song from start to end; the next ones are only the lines missed. Understanding
goes eight lines a round and building a share you choose, always the lines
still to do. You can stop anywhere: the round and the lines done are kept. A
line that cannot be asked (nothing in it to change, no English different from
it) counts, and the round says so. The next step then opens; a step done stays
open and can be played again, twelve lines or the whole song. The five together
make the percentage shown on the Steps tab, in the lists of songs and videos and
in Progress, by points: a line picked, understood or written gives 1, a line
built gives 1 for each of its words, so ten words in order count ten times as
much as one word picked out of four. The day's count goes the same way, line by
line, so a round of building left halfway counts too. With all five done the song is **conquered** and carries a trophy
from then on, also after more lines are played. What was done before steps existed is counted from the rounds kept.
The steps travel with sync: two devices' lines are joined.

**Expressions** are asked and explained whole. *Ti va?* is one gap, "would you
like to?", not *va*, "goes"; *ho fame*, *ci vuole*, *all'improvviso*, *hoşuma
gidiyor* likewise. The app knows about 350 Italian and 260 Turkish ones, their
verbs in any form. Tapping one of their words says what it is part of, and
either the word or the expression can be added. The same holds in the readings.

What each step plays:

- **Understand the lines** asks what a line says, not which words were heard. A line plays
  without its text, and its English is chosen from four. The four are close to
  each other: the right one with two or three of its details changed (who, what,
  when, how many, yes or no), each detail standing in two of the four, so one
  word heard is not enough and two or three have to be understood. Lines with
  one thing to change, or longer than 140 characters, are left for last. After the
  answer the right details are marked in it and the wrong ones struck through.
  **Slower** plays it at three quarters of the speed;
  **Show the words** gives the text, and the line then counts as helped. There
  are two tries. Then the line appears with its English and up to four of its
  words explained, each opening its word sheet. A round is eight lines, in the
  order of the song. Lines missed come first next time and those understood
  are left out until all are done; after that the step can be played again, and
  **From the top** starts it over. It needs the
  lines' English, which is fetched as for the lyrics. With no video the
  device's voice reads the line.
- **Hear, Know and Write the words** hide one word in each line, your own words and due words
  first, then dictionary words, longer words before short ones; a line the
  song repeats hides a different word. *Know the
  words* plays the line and asks what the missing word means, from four
  English meanings: only words the dictionary explains are asked, and the
  line's English stays hidden until you answer. In every way the word and its
  meaning are shown under the line once it is filled. *Hear the words* offers the word with
  three others from the same song of about its length; *Write the words* takes the
  word without accents or capitals mattering, with the language's letter
  keys. The video pauses at the end of a line with a missing word and
  resumes when you fill it. Lines timed within the same second share a clip
  and you can answer their gaps in any order. Answers count toward Listening
  as you check them.
  Reopen the song or video and tap the step to continue the same round. With
  automatic sync enabled, answers sync shortly after you check them, and
  opening a step checks for progress from your other devices.
  **Hear the line** plays that line again. The four choices are small
  buttons, four in a row where they fit and two on a phone. The page follows
  the line being sung, always with the line before it still in view under
  the video, so a line just filled stays readable while the next one plays;
  answering a gap further on leaves the line being sung in view, and the
  next gap comes into view as the song reaches it. With the video stopped,
  each answer moves the page on to the next gap, the filled line above it.
  A filled word grows its gap rather than breaking inside it. Playing on
  from the video itself shows the words passed. The end lists the words missed, each opening its
  word sheet.
- **Build the lines** puts the song back together, and **A few lines in
  order**, under the steps, its verses; a round is
  25%, 50%, 75% or all of it (the choice is remembered, and the card says
  how many lines or sets that is). Lines the song repeats and lines of one
  or two words are left out, so the next line is the next new line of the
  song. Order remembers each song: the lines and sets missed last time
  (not right at the first try) come first in the next round, and those done
  right are left out until the rest of the song has been done, so a round
  goes on into the song instead of starting at its first line every time.
  Once every one has been done right the song starts again from the top.
  The card says how many were missed; this travels with sync like the
  scores.
  The scores count what the gaps count: *Words of a line* in words (those
  in their place at the first Check; the hint gives the first one away),
  *Lines of a verse* in lines (those tapped in their place with no wrong
  tap before), so Progress and the day's count are fair between games.
  *Words of a line* works like Build sentences: each line of three to
  fourteen words in shuffled tiles (with one word from elsewhere in the
  song when the line has four or more), built again as sung (the line
  takes as many tiles as it has words, so the extra one is left over; a word
  can be dragged between two others, as in Build sentences), with the
  line's English as the cue when English is on. The first word loses its
  capital unless the song writes it with one elsewhere too (a name). Three
  tries, a hint, and the finished line with its English and the device's
  voice. With a timed video, **Play before** automatically plays each line
  in your first round of a song. Later rounds default to **After Check**.
  You can change the setting before or during a round and replay the line
  with **Hear the line**.
  *Lines of a verse* takes sets of three to five lines, each from one
  verse, shuffled; they are tapped in the order sung, and each line placed
  plays from the video, with its English under it.
- **Match** pairs up to twelve of the song's words with their meanings,
  four or five at a time: your own words (with your meaning) and due words
  first, then nouns, verbs, adjectives and adverbs from the dictionary.
  Each word matched plays its line from the video.

## Videos

**Videos**, under Study and on the Reading page, turns a YouTube, TikTok or X
video in the language you are learning into lines to follow and practise, like a
song. Paste the video's link and tap **Get the subtitles**: its own subtitles
are read through [Supadata](https://supadata.ai) and made into whole lines.
Subtitles are timed in pieces that often stop mid-sentence, so the pieces
are undone into words, each with its share of the time, and every line ends
where a sentence ends: one sentence a line, a very short one with the next,
and a sentence of over eighteen words cut at a comma (or at twenty-two
words), never leaving a scrap. Automatic subtitles without full stops are cut
at about a dozen words. A pause of over two and a half seconds between
sentences leaves a gap. Videos kept before this are cut again this way the
first time they open. Overlapping subtitle cues stay in transcript order.

The video then plays pinned above the lines, never so large that fewer than
two lines fit under it (in a game, the gap with its choices and one more
line): on a short screen it is smaller, and on one too short even for that,
such as a phone on its side, a game's video scrolls with the lines. The line
being said is lit, words are marked and tapped as in a song, English can go under each line, and the
**Steps** work as they do for songs. **YouTube videos with subtitles** opens
YouTube's search with its Subtitles/CC filter (*Easy Italian*, *Easy
Turkish*), and **TikTok** opens TikTok's search. Videos with real subtitles
work best, as automatic ones often lack full stops.

A TikTok plays upright in TikTok's own embed player, smaller above the
lines, which follow it as they follow a YouTube video. Its full link
(*tiktok.com/@…/video/…*) and the short one from the app's Share button
(*vm.tiktok.com/…*) both work. TikTok describes a full link for free; a short
one it will not describe is looked up through Supadata, one more credit,
once: pasting it again opens the video kept. Many TikToks have no captions
of their own (finding that out costs a credit). For those, **Make subtitles
with AI** has Supadata make them from what is said, two credits a minute of
video, and only when you tap it. TikTok may limit its player when a site
uses it heavily; the video then says so and **Open it on TikTok** is there.

A post on X (*x.com/…/status/…* or *twitter.com/…*, any of its link forms)
works too, with one difference: X's embedded post plays the video but does
not tell the page where it is playing, and X does not let other sites play
its video file. So the post sits at the top of the page, not pinned (it is
tall), and the lines run on the page's own clock, as a song's do when it
plays elsewhere. Nor does the post say when its video starts or pauses, but a
tap on it moves the page's focus into it, which the page can see, and the
focus is handed straight back so the next tap shows too: the first tap (play)
starts the lines, the next (pause) pauses them, the next goes on. The lines
start 0.3 s after the tap, as the video takes a moment to begin. A tap on a
link in the post opens X in another tab; the page goes out of sight within a
second and that tap is taken back. **Start** and **Pause** still work, for a
tap that did something else (the sound, the video's bar), and tapping the
time of a line you hear puts them back in step. The page follows the playing
line, so the post scrolls up out of sight once the lines start. The
video plays on when scrolled past. The games have no clips to play for it.
X videos seldom have subtitles of their own, so before anything is spent the
screen says so and gives the price: **Get the subtitles** then takes the
post's own if it has them (one credit) or has AI make them (two credits a
minute). The post's words and author come from X's own free description.

Supadata needs your own key. Its free plan covers about 100 videos a
month: make a free account at supadata.ai, copy the API key and paste it
into **Videos** once. The key is kept in this device's storage only. It is
not in the app, its repository or the synced collection, and **Change key**
forgets it. Under the key, the screen shows how many of the month's credits
are left (*97 of 100*), from Supadata's account information, asked each time
the screen opens. Lessico asks only for subtitles a video already has (one credit
each), never for AI transcription, which costs two credits a minute. A
video with no subtitles, or none in your language, says so.

The subtitles fetched are kept on the device (the last 40 videos) and, with
sync set up, travel to your other devices with your words, so a video
fetched on the phone opens on the laptop from **Your videos** or Progress
without another credit, and without a key there. Each video is one row in
the `reading` table (`video:yt-<id>`), sent once. Its game scores sync like
a song's. The cross beside a video removes it from every device; its scores
stay. The Supadata key never syncs: paste it on each device that fetches
new videos.

## Sentence building

**Build sentences** (Sentences under Study, and on the Grammar page) lists its
topics in course order (*1. Noun gender*, *2. Indefinite articles*…), with
*not learned yet* after the lessons still to learn. It starts on **Lessons you
have learned**, or **Every lesson** before any is learned; once a day it
starts on the lesson learned (or being learned) that day, and after that
keeps what you choose. A round starts with the
English meaning and asks the learner to tap reviewed target-language pieces
into a natural order. Tiles show words as they appear inside a sentence: in
lower case unless they are names, and without commas, so neither gives away
the start or a clause end. Like Duolingo, most sentences add one or two
pieces that do not belong: another person of the same verb (*parlo / parli*),
another case of the same noun (*okula / okulda*), the wrong question particle
(*mu / mı*, or *okuyorsun mu* for *okuyor musun*), the wrong article or
possessive, *no* for *non*, or the singular of a plural. Where a time word can
also lead the sentence (*Bugün ben… / Ben bugün…*), both orders count. A
placed piece can be returned to the bank, and the round has Undo, Reset and
progressive hints. A tap adds a piece at the end; a piece can also be dragged
(finger or mouse) to its exact place: between two pieces already placed, to
another place in the sentence, or back to the bank. A line shows where it
will go. On a keyboard, the arrow keys move a placed piece one place. The
message after Check or Hint shows right under the sentence. After checking, the complete sentence and its grammar note
are shown with normal and slow pronunciation, and the bank and its tools are put away.

**Focus + order** asks for the word the sentence's grammar topic is about,
then where it belongs, and the feedback checks the two separately. Each
sentence carries its focus for its own topic, so the same kind of sentence
asks different things under different topics: under avere *Ho una macchina*
asks for *ho*, under the indefinite article for *una*, and under noun gender
it offers *macchina* or *macchino*. A focus is a word to type (a verb form, an
article, a plural, an adjective or possessive that agrees, a Turkish word
with its ending: *ev → evden*, *öğrenci → öğrenciyim*, *değil → değilim*) or
one of a few to choose (*c’è / ci sono*, *non / no*, the question word or the
preposition, *bu / şu / o*, *var / yok*, *kitaplar / kitapler*, *evim / evım*,
*kız / kiz*, *iki kitap / iki kitaplar*). Word order is its own focus: those
sentences are only put in order. **Mixed** gives half of a round each way.

A word to type is typed in its own piece, in the sentence: the piece shows
the word it comes from (*the → …*, *okumak → …*); a tap puts it in the
sentence with the keyboard up and the box ready, and the other pieces can
still be tapped in while typing. With the keyboard up the English stays
pinned at the top in a smaller size, and the sentence being built, the row of
extra letters (*à è é…*, *ç ğ ı…*, on one line) and the message after Check
stay in view under it. The typed piece is moved by dragging it (a finger in
its box types, it does not drag). Go on the keyboard checks the answer once
every piece is in, and otherwise puts the keyboard away to reach the bank.

On every screen with a typing box, Enter (Go) checks the answer and the next
Enter goes on: one press never does both.

**On today's grammar.** The Sentences quest on Today practises the grammar
topic studied today or the lesson learned last. Its button
starts a round of that topic's sentences in Focus + order, with the five the
quest asks for, or those of them still to do. Beyond the quest nothing starts by
itself: the extra, **Another round** and a lesson's button open the page with
that lesson chosen, and **How many sentences** offers 5 (the start each time),
10, 15 or 20, as far as the lesson has them, with about how long they take.
A finished lesson step offers **Build sentences on this** too, so a rule learned can be used in
sentences straight away.

Every grammar topic has at least ten sentences. 1,417 come from the published
grammar examples and 131 more were written for the topics that had too few,
1,548 in all (808 Italian, 740 Turkish). `grammar/sentence-focus.json` is kept
by hand: the focus of each lesson example whose focus is not its verb or case
form, and the written sentences with theirs. A focus may name its own
`tiles`, the one or two words that do not belong: choose words that can
never be right in the sentence (not *andiamo* for *andremo*, since *sabato
andiamo al lago* is good Italian too). `prepare-sentence-practice.mjs`
merges it into the generated `grammar/sentence-practice.json`, refuses a topic
with fewer than ten sentences or a sentence without a focus, and is also run
by `prepare-grammar-lessons.mjs`. Sentence rounds do not move word boxes,
change due dates or write review rows, because one sentence tests several
words and a grammar rule at once.

## Say it and write it

Words are used here, not only known. It takes words whose gaps are done: Level 2
from box 5 on, Writing and mastered, those due in Writing first, then the ones
used longest ago or never. Before three are that far, words from boxes 3 and 4
fill up. Three at a time, from Today or Study: first all three are said, without
the keyboard, then all three written.

- **Say it** shows the word and the English of a sentence the learner can make in
  the language (see below). *Check me* uses the phone's own speech
  recognition (`SpeechRecognition`): it writes down what it hears, and each word
  of the sentence turns green, yellow (nearly) or red. 70% through counts as
  clear. That shows whether a listener would understand, not the accent, and a
  sentence said in other words can be right too. *Record me* lets you hear
  yourself next to the device's voice and judge; the recording is never kept or
  sent. Without a microphone you say it and compare. On an iPhone or iPad the app
  begins with *Record me*: there the microphone was seen to stay on after *Check
  me* until the app was closed. A page can only ask the phone's speech recognition
  to stop, and it has open faults on the iPhone
  ([WebKit bug 321436](https://bugs.webkit.org/show_bug.cgi?id=321436)) or may be
  missing. *Check me* can still be chosen; if the phone then does not say that it
  has stopped listening, the app goes back to *Record me*.
  The microphone goes off when you are done, when you leave the page, and when the
  phone is locked or the app is put away.
- **Write it** asks for a sentence of your own with the word in any form, with an
  idea to begin with. **Check** says whether the word is in it and, for Italian
  and Turkish, looks at the letters, the endings, the verb with its pronoun and
  the time words, and in Italian the articles, adjectives and essere or avere. It
  is a list of rules, not a full grammar checker: what it marks is nearly always
  worth a look, and what it does not mark can still be wrong. On the 4,298
  sentences of the reading texts it marks 14, all advertisements without a verb.
  **What does it say in English?** sends the sentence to MyMemory, only when
  tapped, and shows what a reader would understand.
- **Checked by Gemini** (or Groq), with a free AI key of your own: when the round
  ends, its sentences go to the AI by themselves, all in one question, so a round
  costs one of the day's free questions. Under *Well used* each sentence then
  shows what was changed, why, and a more usual wording if there is one, and its
  speaker says the corrected sentence. The AI is told which grammar lessons are
  learned and which are not: where the natural sentence needs grammar still to
  come (a past in *-di* for somebody who only knows *-yor*), it stands as the
  right one, and under it **At your level** is a second right sentence without
  that grammar, with the name of what is new. **Check it with Gemini** in the exercise
  asks at once instead, and that sentence is not sent again. A missing capital
  letter or full stop is no mistake. A word due in Writing that the AI says is
  not used in its meaning stays due. When the free questions are used up or the
  connection fails, the page says so and has **Check them again**.
- **Your sentences** keeps the last five of each word with their corrections.
  They sync through the `reading` table, a row per word (`own:`), and two
  devices' lists are joined. **Check N with Gemini** there reads up to ten older
  sentences at a time.

A kept sentence for a word due in Writing is its Writing answer. No other box
moves. The Writing exercise in a review gives the same feedback, and there you
still decide whether the sentence works.

### Sentences for the learner's level

A sentence to say is chosen by what it needs. `sayNeed` gives each sentence the
number of the lesson that teaches its hardest form (Turkish: each word is taken
apart into root and endings; Italian: the same patterns that mark the grammar in
the texts) or that its length asks for: three words from the first lessons on,
seven or eight only near the end of the course. A form no lesson teaches rules a
sentence out. A sentence **fits** when its number is at most the last lesson
learned and at most one of its words has not been met; that word is then shown
with its meaning. Without lessons, the number of words met stands for the level.
Of those that fit, one near the learner's level is taken, and among the words
next in line those with such a sentence come first. When a word has none, its
sentence is shown whole with its English and is read aloud.

The sentences come from `vocabulary/say.json` (about 1,950 short everyday ones
written for this, each with the dictionary forms of its words: `[sentence,
English, "word|word"]`), from the grammar exercises and from the reading texts.
Raise the `?v=` of `SAY_ASSET` in `index.html` and of the same file in `sw.js`
after a change.

## Writing

Single sentences are practice; a text is use. Every 2, 3 or 7 days (you
choose, under Study › **Writing**; 3 to begin with), at the earliest, Today
asks for a text in place of the three words of **Say & write**, when it
is that study's turn and three words were written in short sentences since the
last text. The text waits on Today until it is written; the page shows the days
ahead under *A text every*. With fewer than 10 minutes left for studies a text
is an extra and never asked for.

The words come in a group: 5, 7 or 10 of one topic, mostly past Level 2 box 5,
those due in Writing first, not those of your last texts, and not nouns alone.
A small topic is filled up from the ones beside it (food with house). Each
topic has three ideas with questions to answer; another topic, other words or
another idea are a tap away. While you write, each word ticks itself off as
soon as it stands in the text in any form; tap it for its meaning and an
example. Below the text are the words that join sentences (*prima, poi, però,
perché…; önce, sonra, ama, çünkü…*). On a laptop all these words stand beside
the text, each with its meaning. What you do not know can stand in English
in [brackets]. What you wrote is kept as you go and syncs (a row per text,
`story:`, the later one wins).

**Check my text** says which words are missing and corrects the text:

- With a **free AI key** of your own (More › Settings › Your AI teacher), a large
  language model answers with the text corrected, each mistake with its kind and
  the reason, sentences that are right but said differently, whether each word
  was used rightly, what to practise next and the lesson that teaches it. A
  sentence that needs grammar not learned yet also gets one **with the grammar
  you know**, and ideas told in the past wait until the past is learned. It
  works for single sentences in Say & write and in Writing too (**Check it with
  Gemini**). The key is made in [Google AI Studio](https://aistudio.google.com/apikey)
  (Gemini; 18 or older; the free tier has a limit a day that Google sets), or at
  [Groq](https://console.groq.com/keys). It is typed into the app by you, stays
  in this device's own storage, is never synced or exported, and goes only to its
  own service. When a model is used up, gone, slow or busy the next one is asked.
  The answer comes in pieces, a request that breaks (a phone drops it when the
  app is left) is sent again once, and **Test the connection** under *Your AI*
  shows where it stops: the connection, the address, the key or a model. Of
  yours, only the text, its words, your level and the names of your grammar lessons are sent: a text when you
  tap Check my text, the short sentences of a round when it ends.
  The same key translates the lines of the songs and videos you open. Google
  may use texts sent with a free key to improve its products, and people may
  read some, except in the EEA, Switzerland and the UK: write nothing private.
- **Without a key**, the app's own rules look at every sentence, and **Copy it
  for an AI chat** copies the text with the question, to paste anywhere.

An AI is right most of the time, not always. **Finish** keeps the text under
**Your texts**. A word due in Writing that the text uses rightly has had its
review.

## Reading

**Reading** has texts from A1 to B2 in Italian and Turkish, from
easy to hard. They are original texts written for the app (in
`reading/it.json` and `reading/tr.json`), each with its English translation.
They start with a few sentences about one person and work up to ads, menus,
timetables, messages, a diary, short biographies and a survey with
percentages. Someone who starts now meets 184 Italian texts (60 A1, 82 A2, 40
B1, 2 B2) and 184 Turkish ones (100 A1, 80 A2, 2 B1, 2 B2). The same people come back from text to text, so their words do
too. A phrase the text explains as one, such as *öğleden sonra* or *fare la
spesa*, is tapped and added as one. Its sheet also lists the words inside it
that the text explains on their own (*öğle*, *sonra*), each ready to add, and
the word check after a text finds such a word inside its phrase.
The page opens with the **Next text**: the one to read now, how much of it you
know, and a button to read it or to meet its words first.

**Longer texts.** The Italian texts were rewritten in groups, longer and
with better questions. The first group is texts 34 to 54: about 200 words each
instead of 70, still with A1 grammar only (the present, no past tense and no
object pronouns), and 8 to 10 questions. The second group is texts 55 to 75:
55 to 59 still with A1 grammar, and from 61 on the past tense (*ho mangiato*,
*sono andata*), so these are marked A2. They have about 215 to 280 words and
10 to 12 questions, the last two or three of them to write. The third group is
texts 76 to 95: about 260 to 310 words, 12 or 13 questions, and more kinds of
text (a news story, notes on a fridge, a recipe, an interview, articles on real
things such as the tower in the lake of Resia). The grammar goes up in three
steps: 76 to 78 the past tense, from 79 on *era* and *aveva* too, and from 87 on
*lo, la, li, le* and *gli*. The fourth group is texts 96 to 115: about 300 to
390 words and 13 or 14 questions, with new kinds of text (a gym diary, flat
adverts, restaurant reviews, letters to Juliet, a radio programme, a horoscope).
Its three steps are comparisons (*più tranquilla di*) from 96, the future
(*farò*) from 103, and sentences joined with *che* from 110. The fifth group is
texts 116 to 135: about 350 to 450 words and 14 questions, many of them on what
a sentence in the text really means. More of them tell a true story (Meucci's
telephone, the theft of the Mona Lisa, the city that kept silent for its
violins). The three steps are the conditional (*vorrei*, *potresti*) from 116,
commands and *sto leggendo* from 122, and *cui* (*in cui, a cui*) from 129. The
sixth group is texts 136 to 155: about 390 to 440 words and 14 questions. More
than half tell something true (the railway dog Lampo, Fermi's goldfish, a
painting hung upside down for 75 years); the others are invented (a stolen cake,
an advice page, a cardboard tram). The three steps are *aveva già mangiato* from 136, the passive
(*è stato costruito*, *viene lavorata*) with *si* from 143, and the first
subjunctive (*spero che piova*) from 150. Texts 136 to 142 are marked A2 and
those from 143 on B1. The seventh group is texts 156 to 175, all B1: about 430
to 490 words and 15 questions, eleven to tap and then four to write. Eleven are
true stories (the television programme that taught Italy to read, Galileo's four
moons, the Riace bronzes, the first espresso in space); the others are about
Luca, Kim, Sara, Leo and their friends. The three steps are two small words
together (*gliel'ha dato*) from 156, *pensava che fosse* from 163, and *se
avessi un giardino, lo prenderei* from 169. The eighth and last group is texts
176 to 184: about 470 to 540 words and 15 or 16 questions, the last four of them
to write. Texts 176 to 182 are marked B1, and 183 and 184 B2. They mix true
stories (the nanny who took 150,000 photographs, the girl with the ball in
Palermo, the number in a Venetian pharmacy window, how sleep helps memory) with
Marta, Kim, Elena and their neighbours. The three steps are *prima che*, *benché*
and *purché* with the subjunctive from 176, the past tense of stories (*nacque*,
*disse*) from 179, and *se fossi venuto ieri, avresti trovato* from 182. Texts 1
to 33, 37 and 60 keep their first version. A rewritten text keeps the place of the old one in the
course even when its level is higher, and the list shows the texts in the order
they are read. **A text you have already read is
never changed**: it stays as you read it, with its score, and only texts not
read yet come in their new form. In `reading/it.json` the new text stands right
after the old one and names it in `was`.

**Turkish A2.** Texts 101 to 140 are new and stand between the A1 texts and the
40 older A2 ones, which are about 108 words and already use grammar of B1. The
new ones have about 175 to 270 words (230 to 270 from 121 on) and 11 or 12
questions, the last two to write, and at least 80% of their words come from
earlier texts. Their grammar
goes up with the lessons of Turkish A2, one or two lessons to a text: the past
and object pronouns, *-er* and *-mez* (from 104), *-ecek* (107), *beni, bana,
benimle* (110), commands (111), *yapalım* (112), *vardı, yoktu* (113), *istemek*
and *sevmek* (115), *-ebilir* (116), *-meli* and *lazım* (118), *daha* and *en*
(119), *için, sonra, hakkında* (121), *annemin evi* (124), *gelmiş* (127),
*gelirsen* (131), *gitmeden önce* and *geldikten sonra* (134), *kendim* and
*birbirimiz* (137), *evdeki* and *benimki* (139). They tell what happens to Elif, her cat Pamuk, the neighbours in her
building and Ayşe Hanım's class, between true ones: the people on the
banknotes, the fish of Lake Van that swims against the river, the vote about
onions in menemen, the village that whistles, the statue of the cat Tombili, the
streets of the Grand Bazaar, the first Turk in space, the chess machine of 1770,
the year 2000 as painters saw it in 1899.

A sentence of a text is a pair, Turkish or Italian and English. A third part,
`1`, puts it on a line of its own: chats, notices, recipes and lists.

The method follows exam-style reading books such as METU's *Reader at Work*:
- **Before you read**, a question gets you thinking about the topic. It is
  folded to one line (*a question · 9 words to recall · 23 due or new*) so the
  text starts on the first screen; tap it to open.
- **Recycled words:** the words you met in earlier texts come back. They are
  listed so you can check you still remember them, the least common first, and
  marked in the text.
- **Numbered paragraphs:** each can be heard aloud or shown in English.
- **Questions after the text:** true, false or not given (the text doesn't
  say); details; what a word refers to; a meaning guessed from context; the
  main idea. The longer texts also ask you to **find a word** in a sentence,
  **fill in a table**, **put steps in order** and, always last, **write an
  answer** in a word or a sentence. *The text* opens it again at any question,
  and × goes back to it.
- **Writing an answer:** it is right when it has the word the question asks
  for, alone or in a sentence, with or without accents; a slip of one letter in
  a longer word still counts, and the app shows the spelling. If it says no and
  you think you are right, tap *Yes, count it*.
- **Points:** each row of a table and each step in the right order is an answer
  of its own, so the bigger questions count for more.
- **Words:** the longer texts ask about words inside their questions. The other
  texts, those with no answer to write, end with up to three words, only ones that belong to their topic: a
  word that more than three texts explain (*notte*, *casa*) is not asked, nor
  one that is the same in English (*video*).

**A text opens once you have met 80% of its words.** Met means the word is
in your words and past the sorting pass: it does not have to be learnt yet.
A closed text shows a lock and how much of it you know. Tapping it shows
its words and offers a short deck first: the words not met yet (those your
list lacks are added from the text, with their sentence, and tagged
*reading*), sorted first because that is what opens the text, then those of
its words that are due. Words in a box and not due are left alone. A deck is
as long as a session, or longer when the text needs more to open. When it
ends you go straight back to the text. An open text with a few words still
due or unmet offers them before you read, without insisting. A finished text
always opens again.

Tap a word you don't know in a text or song. The add form suggests its
English meaning, part of speech, topic, level and article when available,
and keeps the line you tapped as the example. You can edit the suggestion
before saving it to **New words** for sorting. These entries keep their
reading or song source in **My reading words**.

With `supabase-upgrade.sql` run, reading syncs like the cards: each finished
text with its score and every answer, and each reading word, which another
phone makes into a card if it has never had it. If both phones read the same
text, the later result wins. Song and video scores and steps, open rounds, your texts and the subtitles of
videos (see **Videos**) travel the same way.

## Grammar

The **Grammar** tab has short lessons in order, grouped by level (A1 · Foundations,
then A2 · Elementary). At the top is the **Next lesson**, with a button to start
it or carry on where you stopped. Italian has 26 A1 topics: the 20 of
its plan (noun gender, the articles, regular plurals, adjective agreement,
subject pronouns, *essere* and its uses, *avere*, negation with *non*, basic
questions, *c'è* and *ci sono*, regular *-are*, *-ere* and *-ire* verbs,
*-isc* verbs, modal verbs, simple prepositions and possessives) and six more
A1 basics: the irregular present of *andare*, *venire*, *uscire* and *stare*,
then of *fare*, *dire*, *dare*, *sapere* and *bere*, *mi piace* and *mi
piacciono*, *questo* and *quello* (*quel ristorante*, *quegli studenti*),
telling the time (*che ore sono?*, *è l'una*, *alle otto e un quarto*) and
how often (*sempre*, *spesso*, *di solito*, *non … mai*, *ogni giorno*).
Italian A2 has 22 topics, lessons 27–48: prepositions joined to the article
(*del*, *nel*, *sul*) and “some” (*del pane*, *qualche*); reflexive verbs; the
passato prossimo with *avere*, with *essere*, its agreement, the irregular
participles and reflexive verbs; the imperfect, its uses, the two pasts side
by side, and *da*, *per*, *fa*, *tra* with time; *lo, la, li, le*, *mi, ti,
gli, le* and *mi è piaciuto*; comparing; the future; *vorrei, potrei,
dovrei*; commands, with *non* and with pronouns; *che* and *cui*; and *sto
leggendo*. Italian B1 has 16 topics, lessons 49–64: two small words together
(*me lo dai?*, *glielo dico*, *passamelo*); *ci* (*ci vado*, *ci penso*, *ci
vuole un'ora*) and *ne* (*ne ho due*); *l'ho vista*, *li ho presi*; had done
(*avevo già mangiato*); was doing (*stavo leggendo*) and *sto per uscire*; the
future that guesses (*sarà a casa*); *comincio a*, *finisco di*; *prima di*,
*dopo aver*, *senza* and *per* with a verb; the passive (*è stato scritto da*);
*si* for people in general (*si mangia bene*, *si vendono libri*); what
somebody said (*ha detto che veniva*, *mi ha chiesto se*); the subjunctive, its
forms (*che sia*, *che parli*) and its uses (*penso che*, *voglio che*), and
the imperfect subjunctive (*pensavo che fosse*, *magari avessi*); and *se
piove* beside *se avessi tempo, verrei*. Italian B2 has 16 topics, lessons
65–80: the past of stories (*partì*, *arrivarono*) and its short forms (*fece*,
*disse*, *venne*); *sarei venuto* and *avrei dovuto*; the subjunctive for what
is over (*che sia partito*) and which subjunctive to take (*pensavo che fosse
partito*); *se avessi saputo, sarei venuto*; telling plans and promises (*ha
detto che sarebbe venuta*); *anche se*, *benché*, *nonostante*; *perché tu
capisca*, *purché*, *a meno che non*; *il cui*, *il quale*, *quello che*,
*chi*; *faccio riparare la macchina*; *me ne vado*, *ce la faccio*; *finita la
cena*, *essendo stanco*; *viene servito*, *va fatto*; what stands first (*il
pane lo compro io*, *è Marco che …*); and notices and news (*a causa della
chiusura*, *si prega di …*). Turkish has all 28 A1 topics of
its course plan, starting with vowels and capital
letters (I/ı, İ/i), two-way and four-way vowel harmony, plurals, nouns after
numbers, personal and demonstrative pronouns, nominal sentences and basic
word order. It continues with adjective–noun phrases, *değil*, nominal
yes/no questions, *kim/ne/hangi*, the locative, *var/yok*, possession, the
present continuous with *-yor* (forms, persons, negative and questions), the
accusative, dative, ablative and *ile*, *nerede/nereye/nereden*, case endings
after names, and the past in *-di*: statements, then negatives and questions
(*gitmedim*, *geldin mi?*, *içmediniz mi?*). Turkish A2 has 21 topics,
lessons 29–49: sound changes when an ending is added
(*kitabı*, *ağacı*, *ağzı*), specific and nonspecific objects (*bir kitap
aldım* / *kitabı okudum*), the aorist for habits, facts and offers (*her gün
çay içerim*, *kahve içer misin?*) with its negatives and questions (*içmem*,
*gelmez mi?*), the future in *-ecek* with its negatives and questions
(*yarın geleceğim*, *gelmeyecek misin?*); *beni, bana, benimle*; commands and
polite requests (*gelin*, *açar mısınız?*); *gidelim* and *açayım*; was and
were (*yorgundum*, *vardı*); *gitmek istiyorum* and *okumayı seviyorum*;
*-ebilir* and *-emez*; *-meli* and *lazım*; *daha*, *en* and *kadar*; *için*,
*sonra*, *kadar*, *hakkında*; *annemin evi*; the past one hears of (*gelmiş*);
*gelirsen* and *varsa*; *gitmeden önce* and *geldikten sonra*; *kendim* and
*birbirimiz*; and *evdeki*, *bugünkü*, *benimki*. Turkish B1 has 14 topics,
lessons 50–63: was doing (*gidiyordum*); had done (*gitmiştim*); *gidip*,
*gülerek*, *bakmadan*; *gelince*, *çalışırken*, *çocukken*; the passive (*kapı
açıldı*); having it done (*yaptırmak*); each other and oneself (*görüşmek*,
*yıkanmak*); *gelen otobüs*; *sevdiğim şarkı*; *geldiğini biliyorum*; *diye*;
*olsa*, *olsaydı*, *keşke*; word order (the news stands before the verb); and
which case each verb wants (*-i*, *-e*, *-den*, *-le*). Turkish B2 has 10
topics, lessons 64–73: *kalacağımız otel*, *yiyecek bir şey* and *geleceğini
biliyorum*; *gelmeni istiyorum*; what somebody said, told or asked (*gelmemi
söyledi*, *gelip gelmeyeceğimi sordu*); although and even if (*rağmen*, *-diği
hâlde*, *-se de*); two or three endings in a row (*uyandırıldım*,
*tanıştırıldık*) and *tarafından*; must have, surely, was going to and have to
(*gelmiş olmalı*, *uyumuştur*, *arayacaktım*, *zorundayım*); *yağmaya
başladı*, *sorup duruyor*, *çıkmak üzere*, *açıver*; *ise*, *bile*, *ne … ne
de*, *gelince* and leaving out what is known; signs, letters and
announcements (*açılmaktadır*, *bu nedenle*, *rica ederiz*); and long
sentences with all of it together. A lesson opens with its title and learning goals. The guided
steps pair a short rule with a replayable build and one worked example with
audio. The practice questions appear one at a time with hints and feedback.
A question missed on the first try (or answered with a hint) comes back once
at the end of the step, marked *once more*, and the step's summary says how
it went the second time.
Choose a question format that tests the skill. Noun gender uses choices to
check classification and dictionary labels. Verb conjugation can ask for
the form itself. Italian and Turkish writing fields offer clickable letters
and a Shift key to enter uppercase letters.
In every step, final test and review, the questions answered by tapping come
first, then the typed ones, then the writing, so the keyboard comes up once
and stays. Where a sentence's subject pronoun may be left out, an answer
counts with it or without it (*Voi siete al parco* and *Siete al parco*,
*Siz sabah okulda Can'ı gördünüz mü?* and *Sabah okulda Can'ı gördünüz
mü?*), unless the question asks to keep, add or leave out the pronoun, or
the lesson is about leaving it out.
Every typed question says how much to type, in a line over the box: *only the
missing word*, *only the 2 missing words: the verb, then the question word
(mı, mi, mu, mü …)*, *the whole word*, *the whole sentence*. The gap in the
sentence is one box for each missing word, and what is typed appears in the
boxes. Any longer piece of the sentence with the right words in it counts too
(*oynuyorlar mı*, *oyun oynuyorlar mı*, *Onlar oyun oynuyorlar mı?*). A right
answer with a word missing is not a try: the app says what is right so far
and how many words are missing (in a final test only that the answer is
shorter, once). When writing a question, put the gap (`___`) exactly where
the answer goes and all of the task in `instruction_en`; `"open_length": true`
is for a gap whose number of words is itself the point (*c'è* or *non c'è*).
The verbs and the sentence pieces follow the same rule.
The final test uses separate questions and shows corrections afterward. A
wrong typed answer has what differs marked in red, letter by letter, in practice
and in the corrections. A slip in a word the question gives (a name, a noun to copy)
counts as right with a note to check the spelling; the words the question asks
for, short words and every word ending must be exact, since one letter there
is the grammar. A
lesson is learned at 80% with its
required writing checks done.

**Grammar reviews.** A learned lesson comes back after 1, 3, 7, 14, 30 and
60 days, one wait more each time it passes. A test or review with every
scored answer right skips a wait, so a lesson you know comes back after 3,
then 14, then 60 days. The lessons due come back together as one **grammar
review**: a mixed test of four questions from each (three when there are
five or six; at most six lessons, the most overdue first), taps first, then
typing, with no writing. A lesson due within the next two days after a wait
of a week or more joins it too, so reviews come in batches rather than one a
day. Each lesson's date moves by its own answers: all right, it skips a wait;
one slip, it moves on as planned; two or more, it comes back tomorrow, a
wait shorter (not the same day). A lesson's own final test still works as
its review. A test taken before its date moves nothing. The summary lists
each lesson with its score and next date, and the missed answers. **Mixed
practice** on the Grammar page (once two lessons are learned) mixes questions
from the learned lessons and moves no dates. **Reset lesson progress** on a started lesson clears that
lesson's step bookmarks, scores and review date and marks it as new. The
reset travels with grammar progress when the collection syncs.

**My tests and mistakes.** Every test you finish is kept with its answers: final
tests, grammar reviews, unit reviews, challenges and mixed practice. They
stand under **My tests and mistakes** on the Grammar page, in Progress, and on
each lesson as **Your tests on this lesson**. *Tests* lists them by day; open one
to see each question, your answer (the words that differ underlined), the right
answer and why, then your writing beside the model and what was right.
*Mistakes* lists every question missed, lesson by lesson, until it is answered
right in a later test, and **Practise** asks up to twelve of them again (it moves no
review dates). Tests from before this was added show only their scores.
A test stopped halfway is not kept, and resetting a lesson leaves its tests
there. The last 500 are kept in `grammar.tests`, and each syncs once as its own
`gtest:` row in the `reading` table. A missed question is stored with its own
words and answer, so it stays readable when the lesson is changed later.

**Unit reviews and challenges.** The lesson list has two kinds of mixed test
between the lessons, each after the last lesson it takes and in its own
colour, with a coloured edge: **unit reviews** in teal and **challenges** in
rose. A unit review takes lessons that belong together: in Italian nouns,
articles and adjectives (lessons 1–6); subjects, essere and avere (7–10); non,
questions and c’è (11–13); the regular present, -are, -ere, -ire and -isc
(14–17); modal and irregular verbs (18, 21, 22); possessives, piacere and
questo/quello (20, 23, 24); prepositions, the time and how often (19, 25, 26); and in A2 *in*, *nel* and
“some” (19, 27, 28); the passato prossimo (30–34); the two pasts (35–38);
pronouns (29, 39–41); the future, would and commands (43–46); comparing, *che*
and *cui*, right now (42, 47, 48); every tense together (21, 30, 31, 33, 37,
43, 44, 48); and in B1 *glielo*, *ci* and *ne* (40, 49–51); had done and was
doing (37, 52–54); joining verbs (54, 56, 57); it is done, people do it, he says
that (58–60); the subjunctive (61–63); if and maybe (55, 63, 64); every
verb form together (37, 44, 53, 54, 58, 61, 63, 64); and in B2 the past of
books (37, 53, 65, 66); *avrei fatto*, *abbia fatto*, *se avessi fatto*
(67–70); she said she would come, although, so that (71–73); whose, have it
done, it must be done (74, 75, 78); *me ne vado*, *finita la cena*, *lo compro
io* (76, 77, 79, 80); every subjunctive and every *if* (61, 63, 64, 68, 70,
72). In Turkish vowel harmony and plurals (1–5); nominal sentences, is, is not, is
it? (6, 8, 11, 12); this and that, word order and question words (7, 9, 10,
13); where, var and yok, and possession (14–16); the present continuous
(17–20); the cases (14, 21–26); the definite past (27–28); objects and sound
changes (21, 29, 30); the aorist (31–32); every tense together (18–20, 27,
28, 31–34); me and to me, commands and let’s (35–37); want to, can and must
(39–41); comparing, for and until, my mother’s house (42–44); three pasts
(27, 38, 45); every verb form together (18, 31, 33, 40, 41, 45, 46); if,
before and after, *kendi* and *-ki* (46–49); the pasts side by side (27, 50, 51);
joining sentences (47, 52, 53); the passive, having it done, each other
(54–56); who, which and that (57–59); *diye*, if it were, word order, verbs
and their cases (60–63); that you will come, I want you to come, he asked if
(64–66); although, must have, about to (67, 69, 70); signs and rules (54, 68,
72); long sentences, *ise*, *bile* and *gelince* (66, 71, 73). Its questions come mixed, about 18–21 of them, the same number
from each lesson, so each lesson has to be told from the others rather than
remembered on its own. It opens once all its lessons are learned (until then
it shows **Locked** and how many lessons are left), and Today asks for it as
the step forward, before the next new lesson. 80% passes; under that, Today
asks again in three days. A **challenge** comes after every fifth lesson: 2–4
questions from each of those five and one from each of up to ten lessons
learned before them (picked at random), about 20 in all; Today never asks for
it. Neither puts a review off: a lesson due for review counts three or more
of its questions there as its review (its date moves by them, as in a
review), and a lesson with two slips or more (a third of its questions) comes
back for review tomorrow. The Grammar page shows the ones ready at the top;
Progress counts the unit reviews passed and the challenges taken, and lists
each try under **Lessons by day**. Each unit review and challenge syncs as
its own `gcheck:` row in the `reading` table: the latest try, the best score,
the first pass and the last 20 tries.

Tables, dialogues and additional examples are in **Lesson options → Lesson reference**.

**Colour in lesson text.** Rules, steps, hints and feedback show Italian or Turkish
words in teal (*bu*, *şu masa boş*), endings such as *-lar* or *-isc* in amber, and
wrong forms in red, struck through. English meanings in quotes are in italics.
A question's instruction and its hints, and each step's explanation and
example note, underline the grammar they name, each kind in its own colour: the time (*present*, *past*, *future*, *aorist*,
*present-continuous*) in blue, *negative* in red, *affirmative* in green, a
*question* (*yes/no question*, *question word*) in amber, the person and
number (*first person singular*, *3sg*, *plural*, *polite*) in violet, and the
kind of form (*past participle*, *infinitive*, *pronoun*) in pink. They are
underlined rather than chips, so they do not look like words of the language;
*half past four* is a time of day, *no book is present* means here, and a
*question mark* is punctuation, so these stay plain. The
words come from each lesson’s own sentences, tables and vocabulary list, so English
words such as *film* or *a* are coloured only next to other target words. In the
Lesson reference each rule card has its own colour and number, and its common
mistakes are listed under **Watch out**. A Turkish word shown in its parts
(*aç-ıl-dı*, *bekle-t*) is coloured as one word, and the letters of a list
(*ç, k, p, s, ş, t*) all alike.

**Grammar tables** (Turkish and Italian) show every rule as a coloured table,
like a printed grammar chart: words down the side, their forms across, the
ending in colour and an added or changed letter (the y in masaya, the b in
kitabı) underlined. Tap any word or sentence to hear it, and again to hear
it slower. The Grammar page (and Grammar tables under Study) opens all of them, starting with the ones at a glance
(vowel harmony, the four cases, whose and with, verbs and the ending they
take, person endings, the tenses, the pasts and conditions, the endings that join
two sentences, and *beni, bana, benimle* side by side; for Italian also *me lo, te la,
glielo*, joining two verbs, the past of books, the three kinds of *if*, every tense of *avere* and *essere*, and the little
words that take the subjunctive), then lesson by lesson. A lesson shows
its tables first, each step shows the rows that step teaches above the
explanation, and the lesson reference starts with them. A case keeps its
colour in every table: to (-a) blue, in/at (-da) green, from (-dan) orange,
the object (-ı) purple, whose (-ın) amber, with (-la) pink.
In Italian, masculine is blue and feminine pink, and the prepositions take the
colour of the matching meaning: a blue, in green, da orange, di amber, con pink.

**Conjugation** (under Study, on the Grammar page, and in every lesson that
teaches a tense as **Practise these verb forms**) asks for one verb form at a
time, in a sentence with its meaning: *Ieri ___ al mercato*, noi, "Yesterday
we went to the market". Italian has 50 verbs in fifteen tenses (present,
passato prossimo, imperfetto, futuro, condizionale, imperativo, stare +
gerundio, stavo + gerundio, trapassato prossimo, congiuntivo, congiuntivo
imperfetto, passato remoto, condizionale passato, congiuntivo passato and
congiuntivo trapassato; the subjunctives are asked after *È possibile che tu…*
and *Se io…*, which say whose form it is); Turkish has 40 in sixteen forms (-iyor, -di, -er/-ir, -ecek, commands,
-elim, -ebilir, -meli, -miş, -iyordu, -mişti, -irse, -irdi, -seydi, -ecekti, -meliydi), chosen once as **Yes**, **Not** or
**Question** for all of them; a form that has no question (commands, -miş,
-mişti, -irse, -seydi, -ecekti, -meliydi) is left out there. A verb is not asked in a form nobody uses (*bilmek*
has no command here). Choose the tenses (those of lessons not learned
yet are faint) and the verbs: those of the lessons learned, a group (-isc-,
irregular, reflexive), or one verb. Three ways: **Tap it** (four forms: other
persons and another tense of the same verb), **Type it** (with or without the
pronoun, or the whole sentence; in Italian a missing accent is pointed out,
not counted), and **Fill the table** (three verbs, each person's form tapped
into its place). A round is 12 forms. A wrong answer says whose form or which tense it
is, the hint gives the rule for that verb, and after a miss the whole table is
there with its endings in colour. *andato* and *andata* are both right, as are
*gidiyorlar* and *gidiyor* with onlar. Forms missed come back first (kept on
the device). **See the tables** shows every form of a verb, to tap and hear, a tense's
negative and question in the same card.
Answers count as grammar for the day; they move no lesson's date and do not
finish the day's grammar quest.

**Highlight grammar** in a reading marks examples of a rule. Tap a
highlight to see a short explanation and a table from the lesson when
available. A reading opened from a grammar recommendation starts with the
matching rule selected; otherwise it starts with a rule of the text's own
level.

After a final test score above 90%, **Read in context** suggests an unread
text at the lesson's CEFR level or below with examples of that rule. The
app favours texts you can already open and looks for fewer unfamiliar
grammar topics later in the course. The usual vocabulary requirement
applies. The lesson reference lists related texts and sample sentences.
Grammar progress travels with reading through the `reading` table, so every
device shows the same lessons learned and due, and continues a lesson from
the last finished step. A lesson's row is sent when anything in it changes,
its test, its review dates or its day log, so a mixed review reaches the
other devices too.

Lessons live in `grammar/<language>/<topic id>.json` and are listed in
`grammar/index.json`. Guided steps reference example and exercise IDs
through the lesson's `learning_steps` or `grammar/learning-steps.json`.
Example builds are captioned frames in `grammar/example-builds.json` or the
example's own `build_steps`.
Grammar tables are in `grammar/charts.json`, by language: `glance` for the
tables at a glance and `topics` for each lesson's, whose `steps` (and a
group's own `steps`) say which lesson steps show them. In a cell, `{da}`
is the ending in the column's colour, `{blue:da}` names the colour, and
`[y]` marks a letter that is added or changes. The validator checks that
rows fit their columns, colour marks are closed and steps exist.
The verbs and forms of Conjugation are in `grammar/conjugation.json`, made by
`node prepare-conjugation.mjs`: the verb list, the irregular forms and the
rules are in that script. It compares every form with those the lessons teach
(2,529 are in both) and writes nothing when one differs; `--check` says whether the file is
up to date. Raise `GRAMMAR_ASSET_VERSION` in `index.html` and `sw.js` after a change, to the
same number (the validator checks it): the lessons kept for use without a
connection are found by it.
The final test uses the exercises not referenced by the guided steps.
Run `node prepare-grammar-lessons.mjs <reviewed-lesson.json>` to add or update
an explicitly selected lesson, then run `node validate-grammar-production.mjs`.
The drafts are the source of truth: fix a lesson in its draft, raise the
draft's `content_version` above the published one, and prepare it. A draft
that differs from its published lesson without a newer version is refused,
so an old draft cannot undo later fixes; `--replace` overrides that on
purpose. The validator also rejects a one-word or label `instruction_target`
such as "Kelime" or "Doğru cevap": the instruction must say what to do.
Each index entry's `reading` field says how the topic shows up
in a text: its words or phrases (`"words": ["c'è"]`, `"phrases": ["ci sono"]`),
or the kind of word the text glosses (`"pos": ["verb"]`,
`"lemma_endings": ["are"]`), and `min`, how many a text needs to count. With
`pos`, `"suffixes": ["a", "e", "ya", "ye"]` counts a word only when it is its
dictionary form plus exactly one of those endings (a final p, ç, t or k may
soften, as in kitabı), which keeps case endings apart. A rule made of several
words is a `chain`, one test per word in order (*ha* then a participle; little
adverbs such as *già* may stand between them; `not_after` lists words that may
not stand right before it); `any` takes several rules and
marks what any of them finds, and `all` counts a text only when each of them
finds something. `"imperfect": true` takes only true imperfect forms (*amava*,
not *arriva*) and `"command": true` only a word that opens what somebody says.
A new topic needs an
entry there to appear; the validator warns when one is missing.

## What the phone does and does not do

It runs the same ladder with the same rules, but for the flashcards, which ask
one way per box here and both ways on the desktop (see Box dates):
the six boxes of level 2, the letter hints, three tries at the meanings, the
marks system and the demotion rules. The wording is generated by the same
logic, so a card behaves identically on both devices.

It does not have the morphology engines. That matters in one place: the
desktop can ask a gap for a specific tense or case because it can generate
that form, whereas the phone uses the forms already stored with each sentence.
In practice you will not notice, since gaps are stored with their answer.
Free writing is also lighter: the phone looks for the word in any of its forms
and for a set of common mistakes, where the desktop runs the full checker.

Use the phone for the walk and the desktop for the sit-down session, and they
stay in step.
