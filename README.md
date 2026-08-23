# ui-ichallengeyou

React frontend for the **I Challenge You** backend API.

## Features

- **Register** — creates a `User`, `Player`, and `GameCharacter`
- **Create challenge** — generates a shareable challenge link
- **Accept challenge** — a friend joins and the fight runs
- **View report** — retrieves and displays a persisted `CombatReport`

## Tech

- React 18
- Vite
- Plain CSS

## Setup

1. Make sure **Node.js** and **npm** are installed.
2. Install dependencies:

```bash
npm install
```

3. Start the dev server:

```bash
npm run dev
```

The frontend will run on `http://localhost:5173` and proxy `/api` calls to the backend at `http://localhost:8080`.

## Backend

Run the Spring Boot backend first so the API is available at `http://localhost:8080`.

## GitHub repo setup

Create the GitHub repository and push the local code:

```bash
gh auth login
gh repo create ui-ichallengeyou --public --source=. --push
```
