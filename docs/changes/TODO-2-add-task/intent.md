# Intent: Add a task

Jira: TODO-2 · Status: Accepted · Owner: Bhagwantsingh Rupera · Date: 2026-12-16
Builds on: docs/changes/TODO-1-auth-starter-scaffold

## Problem
After signing in, users have nowhere to write down their tasks. The home page shows only a welcome message and a Logout button.

## Outcome
A signed-in user can add a task by entering a title, and can see a list of all the tasks they have added.

Success signal: a user adds a task, signs out and signs in again, and the task is still in their list.

## Affected users and systems
- Users: people who are signed in to the to-do app
- Systems: Frontend (Angular), Backend (Express API), MongoDB

## Constraints
- A task has a title only: no due date, priority or done checkbox.
- Only signed-in users can add or see tasks, and each user sees only their own.
- The security-baseline skill applies.
- The new screens follow the existing theme and work in light and dark mode, from mobile to desktop, and by keyboard.
- Sign up, sign in, the welcome message and logout keep working as they do today.

## Out of scope
- Editing, deleting or completing tasks
- Searching, filtering or choosing the order of tasks
- Sharing tasks with other users

## Open questions
- [x] What is the longest title allowed? **Decided 2026-12-16:** 200 characters.
- [x] Should the newest task appear at the top or the bottom of the list? **Decided 2026-12-16:** at the top.
- [x] Can a user add two tasks with the same title? **Decided 2026-12-16:** yes.
