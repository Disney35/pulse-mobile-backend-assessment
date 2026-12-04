import { app } from './app';
import { env } from './config/env';
import './database/db';
app.listen(env.port,'0.0.0.0',()=>console.log(`Pulse API listening on http://localhost:${env.port}`));
