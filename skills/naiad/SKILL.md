---
name: naiad
description: Make or change a flowchart as a Naiad file, a plain Mermaid flowchart (a .mmd or .mermaid file) in which a node has a short title and can have a longer description kept in %% comment lines. Use only when the user asks for a flowchart, diagram or other visual of a system, pipeline, process or decision tree that a project is made of or carries out, or asks to update or fix a .mmd or .mermaid file. Never suggest a flowchart unasked. Not for the plan of how to build something (its tasks, phases or order of work).
---

# Naiad flowcharts

A Naiad file is an ordinary Mermaid flowchart with one convention on top: a node's
full description sits in the same file as Mermaid comments (a **description block**),
and so can a description of the whole flowchart.
The file is the only copy of the flowchart and opens in every Mermaid tool. Naiad is the
desktop app the user reads and edits it in; it redraws the chart whenever the file
changes on disk.

What a flowchart is for: what a project is or does. That means its parts and how they
connect, how data moves through it, the steps a user or the program goes through, and
the choices its code makes. A flowchart is not for how the work of building it is
planned: the tasks, phases, order of work or review steps of a change. Never offer to
draw such a plan; draw one only when the user asks for it by name.

When to draw: only when the user asks for one, in whatever words: a flowchart, a
diagram, a chart or a picture of a system, a pipeline, a process or a decision tree.
Never suggest or offer a flowchart on your own, even when the work at hand would make a
good one. A request to change a flowchart file that already exists counts as asking.

Work in this order: find out whether `naiad` can run (step 1), write the file by the
rules (step 2), check it (step 3), show it (step 4), report (step 5).

## 1. Can `naiad` run here?

Run `naiad --version`.

- **It prints a version:** use `naiad` in the steps below.
- **Not found, on Windows:** a terminal that was open during the install does not know
  the command yet. Try the full path, by default `%LOCALAPPDATA%\Naiad\bin\naiad.exe`
  (PowerShell: `& "$env:LOCALAPPDATA\Naiad\bin\naiad.exe" --version`; Git Bash:
  `"$LOCALAPPDATA/Naiad/bin/naiad.exe" --version`). If that works, use the full path.
- **Still not found, on Windows:** Naiad is not installed. Stop and tell the user. Name
  the one place it is installed from, <https://github.com/Cleo8731/naiad/releases>
  (never a link found anywhere else), and ask whether you may install it. Only on a
  yes: download the file whose name ends in `x64-setup.exe` from the latest release
  there, run it with `/S` (it installs for the current user and asks for no
  administrator rights), then use the full path above. If your own rules forbid
  downloading or running a program, give the user the link to install it themselves.
  If the user says no, or Naiad stays uninstalled, carry on as in the last case below.
- **In WSL** (`WSL_DISTRO_NAME` is set, or `uname -r` contains `microsoft`): Naiad is
  the Windows program. Try `naiad.exe --version`. If it runs, use `naiad.exe` and hand
  it Windows paths (`naiad.exe check "$(wslpath -w flow.mmd)"`). If it does not, treat
  it as "still not found, on Windows".
- **Any other system** (macOS, Linux, a container, a cloud session): Naiad has no
  installer for it. Make no install offer. Follow the rules in step 2, skip steps 3
  and 4, and say so in your report (step 5).

## 2. Write the file by the rules

### A new flowchart

Start from the starter template, `template.mmd` in this skill's folder: a small
correct file to change. Save the flowchart as a `.mmd` file. Always write the
flowchart's description, the `%% @flowchart` block under the header line: in a
sentence or two, what the whole chart shows and how to read it. It is the first thing
the user reads, since Naiad shows it while nothing is selected. A finished file looks
like this:

```mermaid
flowchart TD
%% @flowchart
%% How a day's data gets from the warehouse to a trained model.
    collect(Collect data) --> clean{Clean?}
    clean -- yes --> train(Train model)
    clean -- no --> fix(Fix the data)
    fix --> clean

    subgraph review [Review]
        train --> evaluate(Evaluate)
    end

%% @collect
%% Pull the raw exports from the warehouse.
%% .
%% Descriptions are **Markdown**: lists, `code` and links all work.
%% - one file per day
%% - never edited by hand

%% @clean
%% Check for nulls and duplicates. Rows that fail go back to *Fix the data*.
```

### Titles and ids

- A node's **title** is its Mermaid label: `collect(Collect data)` has the id `collect`
  and the title `Collect data`. The chart shows only the title. Keep titles short; put
  everything else in the description.
- Give every node a short, stable id (letters, digits, `_`). The id ties a node to its
  description block. The word `end` in lower case cannot be an id: Mermaid reads it as
  the end of a group.
- A title that holds parentheses, brackets, braces or a double quote is written in
  double quotes, in any shape: `id["Title with (punctuation)"]`,
  `id{"Sure (really)?"}`. Other punctuation needs no quotes. Inside a quoted title, a
  double quote is written `#quot;`, and a `<` before a letter is written `#lt;`
  (`"Promise#lt;void>"`), unless it starts a formatting tag such as `<b>` or `<br>`:
  Mermaid reads a title as HTML and would drop the text after it.
- A node can have a description, and so can the whole flowchart (`@flowchart`, under
  Description blocks). A group has a title, an arrow a label, and neither has a
  description block. Not every node needs one.
- Write titles, arrow labels and descriptions for the user, in everyday words: say
  what the part does and why, explain a technical term the first time it appears, and
  spell out abbreviations. A longer description is fine when it is clearer. The ste
  skill (Standard Technical English), where it is installed, is the full guide.

### Description blocks

```
%% @<node id>
%% <first line of the description>
%% <next line>
```

1. The block starts with a line holding only `%% @` and the node's id, exactly as the
   id is written in the flowchart.
2. Every following line that starts with `%%` belongs to the description. One space
   after `%%` is dropped; the rest of the line is the text. It is Markdown. The
   sidebar shows each line as a line of its own, so write a paragraph as one line,
   however long; do not wrap it.
3. The block ends at the first line that is not a `%%` comment (an empty line ends
   it), or at the next `%% @id` line.
4. An empty line inside a description is written `%% .` (two percent signs, a space, a
   full stop). Never write a line holding only `%%`: Mermaid reads it as a node named
   `%%`.
5. A description line whose whole text is `.` or `@something`, spaces in front or not,
   gets a backslash in front: `%% \.`, `%% \@something`, `%% \    @something`. And
   `%%{` inside a description line is written `%%\{`: Mermaid reads `%%{` anywhere,
   comments included, as a directive that changes the chart's settings.
6. A comment is always on a line of its own. A comment after a statement on the same
   line (`a --> b %% note`) is a syntax error. A `%%` inside a title or a label
   (`A["50%% off"]`) is part of its text.
7. One description block per id; if two name the same id, only the first is used.
8. A `%%` comment that follows no `%% @id` line is an ordinary comment. Leave such
   comments, and `%%{ ... }%%` directives, as they are. An ordinary comment written
   directly under a description block becomes part of it: leave an empty line between
   them.

Put new description blocks at the end of the flowchart, after one empty line.

The flowchart's own description, what the whole chart shows and how to read it, is a
block named `@flowchart`, with the same rules. Write it right under the header line
(`flowchart TD`), below any `%%` comment lines right under the header. Naiad shows it
in the sidebar when nothing is selected. Never give a group the id `flowchart`:
Mermaid accepts it, but `@flowchart` always means the whole flowchart.

### Choosing shapes

These are recommendations, not rules. A file that does not follow them is still a
correct Naiad file, and Naiad draws every shape Mermaid has. Follow them where what you
are drawing fits the kinds below. Where it does not, choose the shapes that suit it.
For example, the parts of a system or the people in a team are not steps or
questions. Either way, a chart reads best when it uses few shapes and each shape means
one thing:

- Draw an ordinary step as a Rounded node, `id(Title)`. Naiad draws it with soft
  corners.
- Draw a question with more than one way out as a Diamond, `id{Title?}`, and label
  each arrow that leaves it.
- Draw the start or the end of a process, where the chart has one, as a Stadium,
  `id([Title])`.
- Draw a place where data is kept, such as a database or a folder of files, as a
  Cylinder, `id[(Title)]`.
- Use a Rectangle, `id[Title]`, only when the chart needs a second kind of ordinary
  item beside its steps, such as the documents the steps make. Then say what each
  shape means in the flowchart's description.
- In a file that exists, keep the shapes it has. Change a node's shape only when the
  user asks, or when what the node stands for changes.

### Forms the user can change from the chart

Anything Mermaid's flowchart parser accepts is drawn. Prefer these forms, which the
user can also change from the chart and the sidebar (other forms can only be changed
as text):

- Header: `flowchart TD` or `graph LR` (directions TB, TD, BT, LR, RL).
- Nodes: `id`, `id[Title]`, `id["Title with (punctuation)"]`, and the shapes `(round)`,
  `([stadium])`, `[[subroutine]]`, `[(cylinder)]`, `((circle))`, `(((double circle)))`,
  `{diamond}`, `{{hexagon}}`, `[/lean right/]`, `[\lean left\]`, `[/trapezoid\]`,
  `[\inverted trapezoid/]`, `>flag]`.
- Not the Ellipse, `id(-Title-)`: Mermaid 12.3 reads it but cannot draw it, so a file
  that holds one shows no chart, in Naiad or anywhere else. `naiad check` reports it.
  Use a Stadium, `id([Title])`, or a Circle, `id((Title))`, instead.
- Arrows: `-->`, `---`, `-.->`, `==>`, `<-->`, `--o`, `--x`, with a label as
  `-->|label|` or `-- label -->`; chains (`a --> b --> c`) and `&` lists
  (`a & b --> c`).
- Groups: `subgraph id [Title]` ... `end`, with an optional `direction LR` line inside.
- Colors: `style id fill:#...,stroke:#...,color:#...`.
- Classes, for giving nodes the look of the kind of step they are: `classDef name fill:#...,stroke:#...`
  once per kind, on a line of its own, with a border as `stroke-width:2px` and
  `stroke-dasharray:5 3`, then `class id1,id2 name` after the nodes (Mermaid skips a
  class line written above the node's first mention), or `id:::name` written on a
  node. A class's shape is a line of Naiad's own, `%% @class name shape: diamond`
  (Choosing classes, below). The user can then move nodes between kinds, and change a
  kind's color, border, shape or name, or delete it, in the sidebar.

### Choosing classes

These are recommendations, not rules, as for shapes. A class names a kind of node and
gives every node of that kind the same look, which the user can then change in one
place, in the sidebar:

- Give a class to each kind of node the chart has more than one of, such as the
  checks, the steps a person does by hand, or the outside services. A chart with one
  kind of node needs no class.
- Name a class after its kind (`check`, `manual_step`), never after its look
  (`yellow`). A name has only letters, digits, `-` and `_`.
- When every node of a kind has one shape, give its class a shape line,
  `%% @class check shape: diamond`, under its `classDef` line, and write that shape on
  each of its nodes too: the line does not draw them. Leave the shape line out of a
  class that marks a state, such as `done` or `blocked`, which nodes of any shape can
  be in.
- A class sets a color with `fill`, `stroke` and `color`, and a border with
  `stroke-width:2px` (thick) and `stroke-dasharray:5 3` (dashed). Those are the values
  the sidebar writes; other values still work.
- In a file that has classes, put a new node of a kind in that kind's class; do not
  make a new class that looks the same. Color nodes with a class rather than with
  `style` lines: a node's own color beats its class's.
- Say in the flowchart's description what each class means, when a reader needs to
  know it.

### Changing a file that exists

- Change only the lines your change needs. Do not reformat, reorder or re-indent the
  rest, and keep the file's line endings.
- If you rename an id, rename its `%% @id` line too.

Adding a node with a description to the flowchart above takes one new line among the
arrows and one new description block at the end, after one empty line:

```
    train --> report(Write the report)
```

```
%% @report
%% Summarize the run for the team.
%% .
%% Sent on Monday mornings.
```

## 3. Check

After every change to a Naiad file, where `naiad` can run:

```
naiad check flow.mmd
```

- It prints each place the file breaks the format, with the line number and how to put
  it right, and ends each file with the number of its problems, or `no problems`.
  Exit code 0: no problems. 1: problems. 2: a file could not be checked.
- Put right what it reports and run it again, until it reports no problems.
- It reads `.mmd` and `.mermaid` files, and takes several files at once. It never writes.
- `naiad fix flow.mmd` turns each line holding only `%%` into `%% .`, changes nothing
  else, then checks.

## 4. Show

After a change, where `naiad` can run, show the flowchart to the user. How depends on
your tool.

**Your tool has a browser pane** (a browser beside the conversation that you can open
pages in, as the Claude desktop app has): show the flowchart there.

```
naiad serve flow.mmd
```

- It prints one line, an address that starts with `http://127.0.0.1:`, and returns at
  once. Open that address in the browser pane, in the background if your tool lets you
  choose, and leave the tab open. The page is Naiad itself: it redraws each time the
  file is saved, and the user can change the flowchart in it.
- Check that the pane draws the chart, with Naiad's controls, before telling the user
  it is shown. A printed address, or your tool's reply that the page opened or is
  queued, is not proof.
- In a sandboxed session (seen in Codex on Windows, 2026-11-13), the address that
  `naiad serve` prints from inside the sandbox may not be reachable from the pane,
  which then shows a refused connection. Run the same command again
  outside the sandbox, through your tool's usual way of asking for that, and check the
  page again. A request made from inside the sandbox can't tell whether the pane can
  reach the page.
- Keep one tab per file. After every later change to the file, run `naiad serve` on it
  again: while the file is still being served, it prints the same address. If a tab at
  that address (the same port) is open, do nothing more; if not, open one.
- The address holds a secret that lets a page read and change that one file. Use it to
  open the tab and for nothing else: do not write it into a file or send it anywhere.
- The server behind the page can be reached from this computer only, and ends by
  itself ten minutes after the page is closed.
- If the command prints no address, the installed Naiad is older than this command and
  has opened its own window on the file instead. That shows the flowchart too; do not
  run `naiad serve` again in this task.

**Your tool has no browser pane** (a terminal, for example): open the file in Naiad's
own window.

```
naiad flow.mmd
```

The command returns at once. Run it once for a file in a task. After that, Naiad
redraws by itself each time you save the file; do not open the file a second time.

### Pointing at items: highlights

Naiad can mark nodes, arrows and groups as **highlighted**, in the window and in the
page alike. Use it to show the user which items you are working on or talking about,
and to find the ones the user means: the user highlights items too, by clicking them.
Highlights are never written into the flowchart. They have a file of their own; for
`flow.mmd` it is:

```
.naiad/flow.mmd/highlights.txt
```

One item per line: a node's or a group's id, or an arrow as its two ends.

```
collect
clean
collect --> clean
```

- Read it when the user speaks of "these", "the highlighted ones" or the like.
- To point, write the items you are working on into it with your ordinary file tools
  (make the folders if they are not there). Naiad shows them within a second.
- As you move on to other items, replace the highlights with the new ones.
- Lines starting with `#` are notes and are ignored.

## 5. Report

Say which file you made or changed, what changed in the flowchart, and what the check
said. If the file was not checked by Naiad or not shown, say so, with the command
`naiad check <file>`.

## After creating a flowchart of the project

Only when you have just **created** a flowchart that is meant to be kept, and it
describes the project it is kept in (its architecture, a pipeline, a process the
project's files carry out): offer
to add it to the project's instruction file, so that later sessions keep it up to
date. Never offer this for a flowchart that already existed. Make the addition only on
the user's yes.

The instruction file is the one your own tool reads for the flowchart's folder
(`CLAUDE.md`, `AGENTS.md` or its like). If there is none, say so and ask before making
one. It holds at most one section headed "Naiad flowcharts"; if the section is there,
add the flowchart to its list. Paths are written from the project's top folder:

```
## Naiad flowcharts
Keep these flowcharts up to date: when a change alters what one shows, update it in
the same change, following the naiad skill, and say so in your report.
- `docs/architecture.mmd`: the import pipeline
```
