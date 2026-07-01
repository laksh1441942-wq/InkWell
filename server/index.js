import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import session from 'express-session';
import { ensureDataFiles, readJson, updateJson } from './store.js';

const app = express();
const port = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === 'production';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

await ensureDataFiles();

app.use(express.json({ limit: '1mb' }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'inkwell-local-development-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction && process.env.SECURE_COOKIES === 'true',
    maxAge: 1000 * 60 * 60 * 24 * 7,
  },
}));

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function requireUser(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ message: 'Please log in to continue.' });
  }
  next();
}

app.post('/api/auth/register', async (req, res, next) => {
  try {
    const username = cleanText(req.body.username);
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (username.length < 3 || username.length > 30) {
      return res.status(400).json({ message: 'Username must be 3–30 characters.' });
    }
    if (!/^[a-zA-Z0-9_.-]+$/.test(username)) {
      return res.status(400).json({ message: 'Username may only use letters, numbers, dots, dashes, and underscores.' });
    }
    if (password.length < 4 || password.length > 100) {
      return res.status(400).json({ message: 'Password must be 4–100 characters.' });
    }

    const user = await updateJson('Users.json', (users) => {
      if (users.some((item) => item.username.toLowerCase() === username.toLowerCase())) {
        const error = new Error('That username is already taken.');
        error.status = 409;
        throw error;
      }
      const newUser = {
        id: crypto.randomUUID(),
        username,
        password,
        createdAt: new Date().toISOString(),
      };
      users.push(newUser);
      return newUser;
    });

    req.session.userId = user.id;
    res.status(201).json({ user: { id: user.id, username: user.username } });
  } catch (error) {
    next(error);
  }
});

app.post('/api/auth/login', async (req, res) => {
  const username = cleanText(req.body.username);
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const users = await readJson('Users.json');
  const user = users.find(
    (item) => item.username.toLowerCase() === username.toLowerCase() && item.password === password,
  );

  if (!user) return res.status(401).json({ message: 'Incorrect username or password.' });
  req.session.userId = user.id;
  res.json({ user: { id: user.id, username: user.username } });
});

app.get('/api/auth/me', async (req, res) => {
  if (!req.session.userId) return res.status(401).json({ message: 'Not logged in.' });
  const users = await readJson('Users.json');
  const user = users.find((item) => item.id === req.session.userId);
  if (!user) {
    req.session.destroy(() => undefined);
    return res.status(401).json({ message: 'User no longer exists.' });
  }
  res.json({ user: { id: user.id, username: user.username } });
});

app.post('/api/auth/logout', (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie('connect.sid');
    res.status(204).end();
  });
});

app.get('/api/entries', requireUser, async (req, res) => {
  const entries = await readJson('diary.json');
  const mine = entries
    .filter((entry) => entry.userId === req.session.userId)
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  res.json({ entries: mine });
});

app.post('/api/entries', requireUser, async (req, res, next) => {
  try {
    const title = cleanText(req.body.title);
    const content = cleanText(req.body.content);
    const mood = cleanText(req.body.mood) || 'reflective';
    if (!title || !content) return res.status(400).json({ message: 'A title and some thoughts are required.' });
    if (title.length > 120 || content.length > 20000) {
      return res.status(400).json({ message: 'This entry is a little too long.' });
    }

    const entry = await updateJson('diary.json', (entries) => {
      const now = new Date().toISOString();
      const newEntry = {
        id: crypto.randomUUID(),
        userId: req.session.userId,
        title,
        content,
        mood,
        createdAt: now,
        updatedAt: now,
      };
      entries.push(newEntry);
      return newEntry;
    });
    res.status(201).json({ entry });
  } catch (error) {
    next(error);
  }
});

app.put('/api/entries/:id', requireUser, async (req, res, next) => {
  try {
    const title = cleanText(req.body.title);
    const content = cleanText(req.body.content);
    const mood = cleanText(req.body.mood) || 'reflective';
    if (!title || !content) return res.status(400).json({ message: 'A title and some thoughts are required.' });
    if (title.length > 120 || content.length > 20000) {
      return res.status(400).json({ message: 'This entry is a little too long.' });
    }

    const entry = await updateJson('diary.json', (entries) => {
      const found = entries.find(
        (item) => item.id === req.params.id && item.userId === req.session.userId,
      );
      if (!found) {
        const error = new Error('Diary entry not found.');
        error.status = 404;
        throw error;
      }
      Object.assign(found, { title, content, mood, updatedAt: new Date().toISOString() });
      return found;
    });
    res.json({ entry });
  } catch (error) {
    next(error);
  }
});

app.delete('/api/entries/:id', requireUser, async (req, res, next) => {
  try {
    await updateJson('diary.json', (entries) => {
      const index = entries.findIndex(
        (item) => item.id === req.params.id && item.userId === req.session.userId,
      );
      if (index === -1) {
        const error = new Error('Diary entry not found.');
        error.status = 404;
        throw error;
      }
      entries.splice(index, 1);
    });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

if (isProduction) {
  const distPath = path.resolve(__dirname, '..', 'dist');
  app.use(express.static(distPath));
  app.get('*splat', (req, res) => res.sendFile(path.join(distPath, 'index.html')));
} else {
  // Vite runs inside Express during development. Keeping the page and API on
  // one server prevents the UI from running while the API is accidentally off.
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
}

app.use((error, req, res, next) => {
  console.error(error);
  res.status(error.status || 500).json({ message: error.message || 'Something went wrong.' });
});

app.listen(port, () => {
  console.log(`Inkwell server listening on http://localhost:${port}`);
});
