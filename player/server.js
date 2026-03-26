const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');

const app = express();

// --- MIDDLEWARE ---
app.use(cors()); 
app.use(bodyParser.json());
app.use(express.json());

// --- DATABASE CONNECTION (With Reconnect Fix for ECONNRESET) ---
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '', 
    database: 'vibes_db'
};

let db;

function handleDisconnect() {
    db = mysql.createConnection(dbConfig);

    db.connect(err => {
        if (err) {
            console.error('Database connection failed: ' + err.stack);
            setTimeout(handleDisconnect, 2000); // Agar fail ho toh 2 sec baad fir try karega
        } else {
            console.log('Connected to MySQL Database: vibes_db');
        }
    });

    db.on('error', err => {
        if (err.code === 'PROTOCOL_CONNECTION_LOST' || err.code === 'ECONNRESET') {
            console.log('Database connection lost. Reconnecting...');
            handleDisconnect(); // Auto-reconnect logic
        } else {
            throw err;
        }
    });
}

handleDisconnect();

// --- NEW ROUTE: Get All Users (For Admin Stats) ---
app.get('/users', (req, res) => {
    const sql = 'SELECT id FROM users';
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// --- AUTH ROUTES (Login & Signup) ---

// 1. User Registration
app.post('/register', async (req, res) => {
    const { username, email, password } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const sql = 'INSERT INTO users (username, email, password) VALUES (?, ?, ?)';
        db.query(sql, [username, email, hashedPassword], (err, result) => {
            if (err) return res.status(500).json({ error: err.message });
            res.status(200).json({ message: "User Registered!" });
        });
    } catch (e) {
        res.status(500).json({ error: "Server Error" });
    }
});

// 2. User Login
app.post('/login', (req, res) => {
    const { email, password } = req.body;
    const sql = 'SELECT * FROM users WHERE email = ?';
    db.query(sql, [email], async (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(404).json({ message: "User not found" });

        const isMatch = await bcrypt.compare(password, results[0].password);
        if (isMatch) {
            res.json({ success: true, username: results[0].username });
        } else {
            res.status(401).json({ message: "Incorrect Password" });
        }
    });
});


// --- MUSIC MANAGEMENT ROUTES (Admin & Player) ---

// 3. Get All Songs
app.get('/songs', (req, res) => {
    const sql = 'SELECT * FROM songs ORDER BY id DESC';
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// 4. Add New Song
app.post('/add-song', (req, res) => {
    const { title, artist, file_path, image_path } = req.body;
    const sql = 'INSERT INTO songs (title, artist, file_path, image_path) VALUES (?, ?, ?, ?)';
    db.query(sql, [title, artist, file_path, image_path], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.status(200).json({ message: "Song added successfully!" });
    });
});

// 5. Delete Song
app.delete('/delete-song/:id', (req, res) => {
    const sql = 'DELETE FROM songs WHERE id = ?';
    db.query(sql, [req.params.id], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.status(200).json({ message: "Song deleted!" });
    });
});

// --- SERVER START ---
const PORT = 5000;
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});