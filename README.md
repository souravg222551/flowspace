# FlowSpace – AI-Powered Project Management Platform

FlowSpace is a full-stack project management platform designed to help teams organize, manage, and track their work efficiently.

It provides workspace management, task organization, Kanban boards, and AI-powered task breakdown to improve productivity.

## Features

- User authentication and authorization using JWT
- Workspace and project management
- Task creation and management
- Kanban board with drag-and-drop functionality
- AI-powered task breakdown using Groq
- Notes and rich-text editing
- MongoDB database integration
- Cloudinary integration for media storage

## Tech Stack

**Frontend**
- React
- Tailwind CSS
- Vite

**Backend**
- Node.js
- Express.js
- MongoDB
- JWT Authentication

**AI & Services**
- Groq API
- Cloudinary

## Project Structure

```text
flowspace-main/
├── backend/
│   ├── src/
│   └── package.json
├── frontend/
│   ├── src/
│   └── package.json
└── README.md
```

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/souravg222551/flowspace.git
cd flowspace
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Install frontend dependencies

Open another terminal:

```bash
cd frontend
npm install
```

### 4. Configure environment variables

Create a `.env` file inside the backend folder and add the required configuration.

Never upload API keys, database passwords, or secret credentials to GitHub.

### 5. Run the application

Start the backend:

```bash
cd backend
npm run dev
```

Start the frontend in another terminal:

```bash
cd frontend
npm run dev
```

## Future Improvements

- Production deployment
- More team collaboration features
- Improved task analytics

## Author

**SOURAV GUPTA**