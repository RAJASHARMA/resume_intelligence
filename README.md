# resume_intelligence

Resume Parser and Insight Dashboard

Recruiters and hiring platforms receive thousands of resumes in varied formats (PDF, DOCX, etc.), making it difficult to:

- Quickly parse relevant information (skills, experience, education, etc.)
- Understand candidate fit for different roles
- Generate team-wide candidate analytics
- Integrate with existing hiring workflows

Manual screening is time-consuming, inconsistent, and error-prone. There’s a strong need for an automated, scalable resume intelligence solution.

## Getting Started

### Prerequisites

- Node.js 20 or later
- npm
- Docker and Docker Compose (for PostgreSQL)

### Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file in the project root:

   ```env
   POSTGRES_USER=postgres
   POSTGRES_PASSWORD=postgres
   POSTGRES_DB=resume_intelligence
   POSTGRES_PORT=5432
   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/resume_intelligence
   JWT_SECRET=replace-with-a-long-random-secret
   PORT=5000
   VITE_API_URL=http://localhost:5000
   ```

3. Start PostgreSQL:

   ```bash
   npm run db:up
   ```

4. Generate the Prisma client and run the database migrations:

   ```bash
   npm run db:generate
   npm run db:migrate
   ```

5. Start the API and web application:

   ```bash
   npm run dev
   ```

The web application is available at `http://localhost:5173`, the API at `http://localhost:5000`, and the API documentation at `http://localhost:5000/docs`.

Start the OCR and parser workers with:

```bash
docker compose up -d --build ocr-worker parser-worker
```

To stop the database container, run:

```bash
npm run db:down
```
