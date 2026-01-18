import express, { type Request, type Response } from 'express';
import path from 'path';

const app = express();
const PORT = 5500;

app.use(express.static(path.join('.', 'public')));

app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});
