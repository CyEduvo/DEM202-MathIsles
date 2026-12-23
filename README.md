# Maths Isles

A 3D island-hopping maths game for **DEM202 Essential Mathematics for Coding**. Students sign in, dress their own character, sail to an island for each day's topic, and jump across stepping stones by choosing the right answer. Questions go from easy to hard and adjust to how each student is doing, a hornbill gives hints, and a crocodile is waiting after a wrong answer. Every answer shows the method, and a review after each game goes through the mistakes.

- **Student game:** `index.html`
- **Lecturer dashboard:** `lecturer.html` (not linked from the game)
- **Hosting:** GitHub Pages serves the files. Supabase keeps the sign-ins and the saved results.

Until `config.js` has the Supabase values, the game runs in preview mode: everything plays, but nothing is saved.

## How to play

A quick guide for students. The pictures come from the real game.

### 1. Sign in

Type your **student ID** and **password**, then press **Set sail**.

<img src="docs/screenshots/01-signin.jpg" alt="Sign-in screen with student ID and password" width="720">

First time? Press **Create your account**. Type your name, your student ID (letters and numbers only, like E07260686), a password with at least 8 characters, and the **class code** your lecturer gives you.

<img src="docs/screenshots/02-create-account.jpg" alt="Create your account form" width="720">

### 2. Make your explorer

Choose how your character looks, then press **Save my look**. You can change it any time with the **Wardrobe** button at the top.

<img src="docs/screenshots/03-make-your-explorer.jpg" alt="Wardrobe for choosing your character" width="720">

### 3. Pick an island

Each island is one day's topic. Tap an island on the map or in the list on the right. The **Learning Hut** has short lesson cards for every island, so read them first if a topic is new.

<img src="docs/screenshots/04-island-map.jpg" alt="Island map with the list of islands" width="720">

<img src="docs/screenshots/05-learning-hut.jpg" alt="Learning Hut lesson cards" width="720">

Before you start, the island tells you what to expect: 25 questions, a checkpoint every 5, 3 lives, then a bonus round.

<img src="docs/screenshots/06-island-start.jpg" alt="Island start card" width="720">

### 4. Answer the questions

Read the question, then tap the answer **A**, **B** or **C** (or press the letter on the keyboard). Your explorer jumps to that stepping stone.

<img src="docs/screenshots/07-question.jpg" alt="A question with three answers" width="720">

Stuck? Tap **Hint**. Bill the hornbill shows the first step. A right answer after a hint still counts, but gives fewer coins.

<img src="docs/screenshots/08-hint.jpg" alt="The hint from Bill the hornbill" width="720">

A right answer gives you coins. Answer a few in a row for a streak bonus.

<img src="docs/screenshots/09-right-answer.jpg" alt="A right answer with coins" width="720">

A wrong answer costs one life, and the crocodile snaps. Then the game shows you how to do it, step by step. Read it, then press **Next**.

<img src="docs/screenshots/10-wrong-answer.jpg" alt="The crocodile after a wrong answer" width="720">

<img src="docs/screenshots/11-explanation.jpg" alt="The explanation after a wrong answer" width="720">

If you lose all 3 lives, you go back to the last checkpoint and get new questions. Your lives fill up again at every checkpoint.

### 5. Bonus round and rewards

After 25 questions comes the **bonus round**: 3 quick questions in 60 seconds.

<img src="docs/screenshots/12-bonus-round.jpg" alt="Bonus round start card" width="720">

Then you see your stars, coins and time. 90% right gives 3 stars, 70% gives 2, and 50% gives 1. You may win **trophies** too.

<img src="docs/screenshots/13-island-cleared.jpg" alt="Island cleared card with stars and trophies" width="720">

Open your **treasure chest** for coins and sometimes new clothes. More stars give a better chest. If you don't open it now, it waits in your **Inventory**.

<img src="docs/screenshots/14-treasure-chest.jpg" alt="Treasure chest" width="720">

### 6. Inventory, house and progress

The buttons at the top open your **Inventory** (chests, trophies and items), **My house** and **My progress**.

<img src="docs/screenshots/15-trophies.jpg" alt="Trophies in the inventory" width="720">

In **My house** you can place your trophies and furniture, move them and turn them. Press **Save my room** when you're done.

<img src="docs/screenshots/16-my-house.jpg" alt="My house with a trophy placed" width="720">

**My progress** shows how well you do on each day's topic, so you know what to practise next.

<img src="docs/screenshots/17-my-progress.jpg" alt="My progress with topic strengths" width="720">

### 7. Exam Volcano

Exam Volcano mixes questions from every day, like the exam. Here a wrong answer brings a little dragon instead of the crocodile.

<img src="docs/screenshots/18-exam-volcano.jpg" alt="Exam Volcano lava ride with the mini dragon" width="720">

## For lecturers: the dashboard

Open `lecturer.html` and sign in with your lecturer email. The dashboard shows the whole class's strengths on each topic, the topics to reteach first, and every student's results. The pictures below use made-up sample students.

<img src="docs/screenshots/19-lecturer-dashboard.jpg" alt="Lecturer dashboard with classes and class strengths" width="720">

**Classes:** each class has its own class code. Students type their class's code when they create their account, and that puts them in the class.

- Add a class with **Add class** (a name and a code).
- Use **Rename or change code** to change a class's name or code. Change the code after everyone has joined, so strangers can't join.
- **Delete** removes an empty class. Move its students to another class first.
- Use **Show** to see one class at a time, or all classes together. The numbers, the reteach list, the student table and **Copy table for Excel** all follow it.
- To move a student, click them in the table, then use **Move this student to another class**.

<img src="docs/screenshots/20-class-filter.jpg" alt="Class filter showing one class" width="720">

Students who signed up before classes existed are all in **Main class**, which uses the old class code.

## What's inside

| Day | Island | Topics |
|---|---|---|
| 1 | BODMAS Bay | BODMAS (with negatives and brackets), fractions (+, −, ×, ÷, mixed numbers), decimals |
| 2 | Percent Peaks | Percentages (increase, decrease, reverse), simple interest, rounding and significant figures, estimation, ratio, direct and inverse proportion, best buys, currency |
| 3 | Equation Falls | Linear equations (brackets, fractions, unknowns on both sides), changing the subject, word problems |
| 4 | Gradient Ridge | Straight-line graphs (gradient, intercepts, parallel lines), inequalities and number lines |
| 5 | Pattern Pier | Arithmetic progressions: terms, nth term formula, sums |
| 6 | Average Atoll | Mean, median, mode and range, including frequency tables |
| 7 | Logic Lighthouse | Sets and Venn diagrams, truth tables and De Morgan’s laws, probability (and, or, without replacement) |
| All | Exam Volcano | Mixed questions from every day |

There are 140 kinds of question, from 15 to 27 on each day's island. Numbers are random every game, and no question repeats within a game.

**How a game works**

- **25 questions per island**, planned as 10 easy, 8 medium and 7 hard. Three right in a row moves the student up a level, two wrong in a row moves them down, and it never goes below easy. After 10 or more answers on a topic, a student who gets 85% or more right starts a level higher, and one under 45% starts a level lower.
- **Three answers to choose from**, each a stepping stone. A right answer is a jump to the next stone. After a wrong answer, the stone sinks and a crocodile snaps (on Exam Volcano, a mini dragon). Either way the game shows the method.
- **Hints from the hornbill:** the first step of the method for that exact question, never the answer. A right answer after a hint earns half the coins.
- **3 lives and a checkpoint every 5 questions.** A wrong answer costs a life. Losing all three sends the student back to the last checkpoint with new questions, so guessing doesn't get them through. Lives refill at each checkpoint.
- **Stars:** 3 stars for 90% right, 2 for 70%, 1 for 50%.
- **A timer for each island.** Finishing with at least half right earns a gold, silver or bronze medal for speed (gold under 11:40, silver under 17:55, bronze under 26:15).
- **A bonus round** of 3 quick questions in 60 seconds, worth 15 coins each.
- **A treasure chest** after every game, by stars. A chest that isn't opened straight away waits in the **Inventory** to open later. The database picks what's inside only when it's opened, once, and the item is always something the student doesn't have yet.

  | Chest | Stars | Coins | Item |
  |---|---|---|---|
  | Wooden | 0 | 25 to 50 | none |
  | Bronze | 1 | 50 to 100 | 1 in 4 chance, worth up to 300 |
  | Silver | 2 | 100 to 175 | 1 in 2 chance, worth up to 600 |
  | Gold | 3 | 175 to 300 | always, worth up to 1,250 |

- **Coins** are the only currency. A right answer earns 10 coins (5 with a hint) plus up to 10 more for a streak, a speed medal adds 75, 40 or 15, and chests add more. Coins buy things in the shop for 100 to 1,250 coins: hair styles, eyes, a mouth, outfits, bottoms, shoes, hats, accessories and furniture for the house.
- **Character builder:** students choose skin, body, face shape, hair, eyebrows, eyes, mouth and cheeks for free, and dress their character from the wardrobe.
- **Characters:** every student starts as the Island Explorer. Getting all 25 right on an island without losing a life wins that island's character (a turtle, crab, frog, parrot, monkey, bear, robot and dragon).
- **Trophies (44):** for each island, one for finishing it, one for a gold time, one for keeping all lives, one for all 25 right and one for a perfect bonus round, plus four big goals (10 and 20 right in a row, finishing every island, gold on every island). Later islands give silver and gold trophies, and Exam Volcano's glow with lava. Only the database gives them out.
- **My house:** each student has a room to decorate with their trophies and furniture (7 free things, 8 more in the shop or in chests). They walk around it (tap the floor, or use the arrow keys), tap to pick something, drag to move it and turn it. Leaving the house saves any changes. The database checks every saved room: only trophies they've won, only things they own, everything inside the walls.
- **Exam Volcano** is a lava ride instead of a lagoon, and a wrong answer brings a mini dragon that breathes fire and leaves the hero cartoon-sooty for a moment.
- **Review:** after each game, students can step through every question they got wrong: their answer, the right answer, the method and a fresh worked example. It changes nothing in their score.

**My progress** shows each student their stars (out of 24), coins, characters (out of 9), trophies (out of 44), questions answered and percent right overall, a chart of their strengths on each day's topic, their results on each island, the skills to practise next and their recent games.

**The lecturer dashboard** shows the whole class's strengths on each day's topic, the topics to reteach first, a list of students, and each student's weakest skills and recent games. From there the lecturer can add classes, each with its own class code, show one class at a time, move a student to another class, copy the table for Excel and delete one student's results.

**Settings** are the round buttons at the top right: music on or off, graphics (Auto, High, Medium or Low; Auto lowers the quality by itself on slow lab computers), full screen and log out. The game also moves less when the computer is set to reduce motion.

## One-time setup (about 15 minutes)

### 1. Create the Supabase project

1. Sign up at [supabase.com](https://supabase.com) and create a new project. Any name and region is fine (Singapore is closest to Malaysia).
2. Go to **Authentication → Sign In / Providers → Email** and turn **Confirm email** off. Students sign in with their student ID; behind the scenes their account is `ID@eduvoacademy.edu.my` (set by `STUDENT_EMAIL_DOMAIN` in `config.example.js`), and with this off no email is sent to them.
3. Go to **SQL Editor → New query**, paste everything in `supabase/setup.sql`, and press **Run**.

### 2. Connect the game

1. In Supabase, open **Project Settings**. Copy the **Project URL** and the **anon public** (publishable) key. They are under **API**, or under **Data API** and **API Keys** in newer versions of the dashboard.
2. On GitHub, open the repository's **Settings → Secrets and variables → Actions** and add two repository secrets: `SUPABASE_URL` with the Project URL and `SUPABASE_ANON_KEY` with the anon key. Don't put them in any file in the repository: the deploy builds `config.js` from these secrets (see [Supabase settings and deploying](#supabase-settings-and-deploying)).
3. In **Settings → Pages**, set Source to **GitHub Actions**, then push to `main` or run the **Deploy to GitHub Pages** workflow.

   The anon key is meant to be public: the rules in `setup.sql` decide what each person can see. **Never use the `service_role` key**; the deploy refuses it.

### 3. Make your lecturer account

1. Open `lecturer.html` on the site and choose **Create the lecturer account**, using your own email.
2. The page then shows one line of SQL with your email in it. Run that line in the Supabase SQL Editor and press **Check again**:
   ```sql
   insert into public.lecturers (user_id)
   select id from auth.users where lower(email) = lower('you@example.com')
   on conflict do nothing;
   ```
3. Make yourself **superadmin** too, so you can manage lecturers from the dashboard instead of SQL. Run this once in the SQL Editor, with your email:
   ```sql
   insert into public.user_roles (user_id, role)
   select id, r from auth.users, unnest(array['superadmin', 'lecturer']) r
   where lower(email) = lower('you@example.com')
   on conflict do nothing;
   ```
4. In the dashboard, under **Classes**, set the code for **Main class** (or add a class for each group) and give each class its code. After everyone has joined, change it so nobody else can join.
5. To play the game yourself, sign in on the game page with your **email** (instead of a student ID) and the same password. Your games are saved, but the dashboard keeps them out of the class results.

### 4. Students

Students open the game, choose **Create your account**, and type their name, student ID, a password (8 or more characters) and the class code. After that they sign in with their student ID and password. The sign-in lasts until the browser tab closes, which keeps shared lab computers safe.

If a student forgets their password, delete their user in Supabase (**Authentication → Users**) and ask them to sign up again. This also deletes their saved results.

## If something goes wrong

- **"Email signups are disabled"** when a student or you create an account: in Supabase go to **Authentication → Sign In / Providers → Email**. Turn on the Email provider and **Allow new users to sign up**, and keep **Confirm email** off.
- **"Email not confirmed"**, or an account that can't sign in after it was made: turn **Confirm email** off as above. For an account made before that, open **Authentication → Users**, then either confirm the user from its menu or delete it and sign up again.
- **Nothing seems to happen, or "Too many tries" (error 429 in the browser console)**: Supabase limits how often people on one network can sign up and sign in, and a whole lab shares one network. Go to **Authentication → Rate Limits** and raise the limit for sign-ups and sign-ins (for example to 300 per 5 minutes). If **Confirm email** is on, every new account also tries to send an email, and the built-in email sender only allows a few an hour, so keep it off.
- **"The class database needs an update"** in the game: run the whole of `supabase/setup.sql` again in the SQL Editor. It keeps all existing data.
- **"permission denied for table …"** on the dashboard or in the game: run `supabase/setup.sql` again in the SQL Editor. It is safe to run more than once, and it gives signed-in users the table rights that some projects don't give by default.

## Account roles

Every account has one or more roles:

- **Student**: plays the game and sees only their own results. Everyone who joins with a class code is a student.
- **Lecturer**: opens the dashboard and sees the whole class. A lecturer can also play the game (sign in with your email); those games are kept out of the class results.
- **Superadmin**: a lecturer who can also give and take away the lecturer and superadmin roles, in **Accounts and roles** on the dashboard. A superadmin can't remove their own superadmin role, so the class always has one.

To add a lecturer: they choose **Create the lecturer account** on `lecturer.html`, then a superadmin presses **Make lecturer** next to their email.

Superadmins can also fix or remove student accounts in **Accounts and roles**:

- **Edit**: change a student's name or student ID, or give them a new password. A new student ID also changes what they sign in with. An account that never finished joining the class (roles shows "none") gets its profile here.
- **Delete account**: removes the account with all its games, coins, trophies and house. Click twice to confirm.

Both work only on accounts that are not lecturers or superadmins, and the database checks this (`admin_update_account`, `admin_delete_account`). Sign-up now refuses a student ID with anything other than letters, numbers, dots, dashes and underscores, so an ID like `name@student` can't leave a half-made account again.

## Who can see what

- Students see only their own results. The database rules enforce this, not the game.
- Only accounts listed in the `lecturers` table can see the whole class.
- Anyone with the address can open the game itself, because GitHub Pages sites are public. Without a class code, they can't save anything.
- Coins, medals, chests, unlocks and purchases are worked out in the database (`finish_run`, `open_chest`, `buy_item`, `save_avatar`), not trusted from the game. The database checks that a game was started first, took a believable time, has 25 main answers that match the island, and can be saved only once. Students can't write to the score, coin or wardrobe tables directly.
- What the database can't check is whether each answer was really right, because the questions are made in the browser. A determined student who reads the game's code could still claim right answers. Treat the dashboard as practice data, not as a formal assessment.
- Names are shown as plain text everywhere, and the database strips `<` and `>` from them. When you copy the table to Excel, names that start with `=`, `+`, `-` or `@` get a `'` in front so they can't run as formulas.

## Supabase settings and deploying

The Supabase Project URL and publishable key are kept in two GitHub repository secrets, `SUPABASE_URL` and `SUPABASE_ANON_KEY`, not in the code. On every push to `main`, the workflow `.github/workflows/pages.yml` runs `tools/write-config.js`, which builds `config.js` from `config.example.js` and those secrets, and publishes the site. The workflow refuses a secret (service_role) key, so it can't be published by mistake. In Settings > Pages, Source must be **GitHub Actions**.

These two values are meant to be public: the live game still sends them to every browser. The database rules in `supabase/setup.sql` are what protect the data. To play on your own computer, copy `config.example.js` to `config.js` and fill in the values.

## Releasing an update

Run `node tools/set-version.js` before you push to `main`. It gives the release a new version in `version.json` and on every script and style link. When a page opens, it checks `version.json` and, if a newer version is out, opens itself again once at a fresh address, so a browser never mixes old and new files.

## Files

- `index.html`, `css/style.css`, `js/game.js`: the game and its 3D world (three.js r128)
- `js/questions.js`: question generators, hints, difficulty levels and the adaptive game plan
- `js/avatar.js`: the wardrobe catalogue and the 3D characters (keep the item list in step with `supabase/setup.sql`)
- `js/house.js`: the trophies and the furniture for each student's house (keep the furniture list in step with `supabase/setup.sql`)
- `js/music.js`: the original beach tune and sound effects (Web Audio)
- `js/progress.js`: progress pages and dashboard charts
- `js/backend.js`: Supabase sign-in and saving
- `lecturer.html`, `js/lecturer.js`: lecturer dashboard
- `supabase/setup.sql`: tables, rules and functions for Supabase
- `config.example.js`: the template for `config.js`, which is built at deploy and never committed
- `tools/write-config.js`: builds `config.js` from the GitHub secrets (used by the deploy)
- `tools/set-version.js`: gives a release its new version
- `.github/workflows/pages.yml`: the deploy to GitHub Pages
- `version.json`: the current release's version
