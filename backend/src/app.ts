import express from 'express';
import cors from 'cors';
import { router } from './routes';
export const app=express();
app.use(cors()); app.use(express.json());
app.get('/health',(_req,res)=>res.json({status:'ok',service:'pulse-api'}));
app.use('/api',router);
