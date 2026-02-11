const express = require('express');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3010;

// In-memory storage (use PostgreSQL in production)
const snippets = new Map();
const users = new Map();
const collections = new Map();

// Demo data
const demoSnippets = [
    { id: '1', title: 'React useDebounce Hook', lang: 'javascript', code: 'function useDebounce(value, delay) {\n  const [debouncedValue, setDebouncedValue] = useState(value);\n  \n  useEffect(() => {\n    const handler = setTimeout(() => {\n      setDebouncedValue(value);\n    }, delay);\n    \n    return () => clearTimeout(handler);\n  }, [value, delay]);\n  \n  return debouncedValue;\n}', tags: ['react', 'hook', 'debounce'], public: true },
    { id: '2', title: 'Python FastAPI Endpoint', lang: 'python', code: 'from fastapi import FastAPI\nfrom pydantic import BaseModel\n\napp = FastAPI()\n\nclass Item(BaseModel):\n    name: str\n    description: str | None = None\n    price: float\n\n@app.post("/items/")\nasync def create_item(item: Item):\n    return item', tags: ['python', 'fastapi', 'api'], public: true },
];

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// ============= API ROUTES =============

app.get('/api/snippets', (req, res) => {
    const { search, lang, public: isPublic } = req.query;
    let results = demoSnippets;
    
    if (search) {
        const q = search.toLowerCase();
        results = results.filter(s => 
            s.title.toLowerCase().includes(q) ||
            s.tags.some(t => t.includes(q))
        );
    }
    
    if (lang) {
        results = results.filter(s => s.lang === lang);
    }
    
    res.json({ snippets: results });
});

app.get('/api/snippets/:id', (req, res) => {
    const snippet = demoSnippets.find(s => s.id === req.params.id) || snippets.get(req.params.id);
    if (!snippet) return res.status(404).json({ error: 'Snippet not found' });
    res.json(snippet);
});

app.post('/api/snippets', (req, res) => {
    const { title, code, lang, tags, userId, collectionId } = req.body;
    
    const snippet = {
        id: crypto.randomUUID(),
        title,
        code,
        lang,
        tags: tags || [],
        userId,
        collectionId,
        createdAt: new Date().toISOString(),
        public: false
    };
    
    snippets.set(snippet.id, snippet);
    res.json(snippet);
});

// ============= AUTH ROUTES =============

app.post('/api/auth/register', (req, res) => {
    const { email, password, name } = req.body;
    
    if (users.has(email)) {
        return res.status(400).json({ error: 'Email exists' });
    }
    
    const user = {
        id: crypto.randomUUID(),
        email,
        password: crypto.createHash('md5').update(password).digest('hex'),
        name,
        plan: 'free',
        createdAt: new Date().toISOString()
    };
    
    users.set(email, user);
    res.json({ success: true, user: { id: user.id, email: user.email, name: user.name, plan: user.plan } });
});

app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    const user = users.get(email);
    
    if (!user || user.password !== crypto.createHash('md5').update(password).digest('hex')) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    res.json({ success: true, user: { id: user.id, email: user.email, name: user.name, plan: user.plan } });
});

// ============= COLLECTIONS =============

app.get('/api/collections/:userId', (req, res) => {
    const userCollections = Array.from(collections.values())
        .filter(c => c.userId === req.params.userId);
    res.json({ collections: userCollections });
});

app.post('/api/collections', (req, res) => {
    const { name, userId, description } = req.body;
    
    const collection = {
        id: crypto.randomUUID(),
        name,
        description,
        userId,
        createdAt: new Date().toISOString()
    };
    
    collections.set(collection.id, collection);
    res.json(collection);
});

// ============= HEALTH =============

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', venture: 'snippetvault', uptime: process.uptime() });
});

// Start server
app.listen(PORT, () => {
    console.log(`💎 SnippetVault running on http://localhost:${PORT}`);
});
