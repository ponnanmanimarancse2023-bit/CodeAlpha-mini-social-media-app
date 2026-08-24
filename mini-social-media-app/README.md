# Mini Social Media Platform

A full-stack mini social media web app built with **Express.js**, **MongoDB**, and vanilla **HTML/CSS/JavaScript** (no frontend frameworks).

## Features

- **User accounts** — register, log in (JWT-based auth), edit your profile (name, bio, profile picture URL)
- **Posts** — create, edit, delete your own posts; view everyone's posts in a feed
- **Comments** — add comments to any post, delete your own comments
- **Likes** — like/unlike posts, with duplicate likes prevented per user
- **Follow system** — follow/unfollow other users, view follower/following counts, can't follow yourself
- Fully responsive, mobile-friendly UI

## Tech Stack

| Layer    | Technology                                   |
|----------|-----------------------------------------------|
| Frontend | HTML, CSS, vanilla JavaScript (fetch API)     |
| Backend  | Node.js, Express.js                           |
| Database | MongoDB (via Mongoose)                        |
| Auth     | JSON Web Tokens (JWT) + bcrypt password hashing |

## Project Structure

```
mini-social-media-app/
├── backend/
│   ├── config/db.js              # MongoDB connection
│   ├── controllers/              # Route handler logic
│   ├── models/                   # Mongoose schemas (User, Post, Comment, Follow)
│   ├── routes/                   # Express route definitions
│   ├── middleware/authMiddleware.js  # JWT auth guard
│   ├── .env.example              # Environment variable template
│   ├── server.js                 # App entry point
│   └── package.json
├── frontend/
│   ├── index.html                # Home feed
│   ├── profile.html              # User profile page
│   ├── post.html                 # Single post + comments view
│   ├── css/
│   └── js/
└── README.md
```

## Prerequisites

- **Node.js** v18 or newer ([download](https://nodejs.org))
- **MongoDB** running locally, or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

## Setup Instructions

### 1. Install and start MongoDB (skip if using Atlas)

**macOS (Homebrew):**
```bash
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community
```

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install -y mongodb
sudo systemctl start mongodb
```

**Windows:** Download and install from the [official MongoDB site](https://www.mongodb.com/try/download/community), then start the "MongoDB" service.

**Or use MongoDB Atlas (cloud, no local install):**
1. Create a free cluster at https://www.mongodb.com/atlas
2. Click "Connect" → "Connect your application" and copy the connection string
3. Use that string as `MONGO_URI` in the next step

### 2. Configure environment variables

```bash
cd backend
cp .env.example .env
```

Open `backend/.env` and set:
```
MONGO_URI=mongodb://127.0.0.1:27017/mini-social-media-app
JWT_SECRET=replace_this_with_a_long_random_secret
PORT=5000
```
(A working `.env` is already included for a local MongoDB setup — just change `JWT_SECRET` to your own random string before any real/production use.)

### 3. Install backend dependencies

```bash
cd backend
npm install
```

### 4. Start the backend server

```bash
npm start
```
or, for auto-restart during development:
```bash
npm run dev
```

You should see:
```
MongoDB Connected: 127.0.0.1
Server running on port 5000
```

### 5. Run the frontend

The Express server already serves the `frontend/` folder as static files, so once the backend is running, simply open:

```
http://localhost:5000
```

in your browser — no separate frontend server is needed.

**Alternative:** you can also open `frontend/index.html` directly in the browser or serve it with any static file server (e.g. VS Code's "Live Server" extension). The frontend calls the API at `http://localhost:5000/api`, so the backend must still be running for it to work. If you serve the frontend from a different port, make sure CORS is allowed (it already is, for all origins, via the `cors` package).

## API Reference

**Base URL:** `http://localhost:5000/api`

### Users
| Method | Endpoint             | Auth | Description                     |
|--------|-----------------------|------|----------------------------------|
| POST   | `/users/register`     | No   | Register a new user             |
| POST   | `/users/login`        | No   | Log in, returns a JWT           |
| GET    | `/users`              | No   | List/search users (`?search=`)  |
| GET    | `/users/:id`          | No   | Get a user's profile + posts    |
| GET    | `/users/profile/me`   | Yes  | Get the logged-in user's profile|
| PUT    | `/users/profile`      | Yes  | Update your profile             |

### Posts
| Method | Endpoint                | Auth | Description                |
|--------|--------------------------|------|------------------------------|
| POST   | `/posts`                 | Yes  | Create a post               |
| GET    | `/posts`                 | No   | Get the full feed           |
| GET    | `/posts/user/:userId`    | No   | Get a user's posts          |
| GET    | `/posts/:id`             | No   | Get a single post           |
| PUT    | `/posts/:id`             | Yes  | Edit your own post          |
| DELETE | `/posts/:id`             | Yes  | Delete your own post        |
| PUT    | `/posts/:id/like`        | Yes  | Toggle like/unlike          |

### Comments
| Method | Endpoint                | Auth | Description                |
|--------|--------------------------|------|------------------------------|
| POST   | `/comments/:postId`      | Yes  | Add a comment to a post     |
| GET    | `/comments/:postId`      | No   | Get comments for a post     |
| DELETE | `/comments/:id`          | Yes  | Delete your own comment     |

### Follow
| Method | Endpoint                    | Auth | Description                     |
|--------|------------------------------|------|-----------------------------------|
| POST   | `/follow/:id`                | Yes  | Follow a user                    |
| DELETE | `/follow/:id`                | Yes  | Unfollow a user                  |
| GET    | `/follow/:id/followers`      | No   | Get a user's followers           |
| GET    | `/follow/:id/following`      | No   | Get who a user is following      |
| GET    | `/follow/:id/status`         | Yes  | Check if you follow a user       |

Authenticated requests must include:
```
Authorization: Bearer <token>
```

## Notes

- Profile pictures and post images are stored as **URLs** (paste a link to an image), not file uploads — this keeps the app dependency-free and simple to run.
- Passwords are hashed with bcrypt before being stored; JWTs expire after 30 days.
- All destructive actions (delete post/comment, follow/unfollow) are protected — you can only edit or delete your own content.

## Troubleshooting

- **"Could not reach the server"** in the browser → make sure the backend is running on port 5000 (`npm start` inside `backend/`).
- **MongoDB connection errors** → confirm `mongod` is running locally, or that your Atlas `MONGO_URI` (with username/password) is correct and your IP is allow-listed in Atlas.
- **Port already in use** → change `PORT` in `backend/.env` and restart.
