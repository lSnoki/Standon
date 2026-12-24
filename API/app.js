import express from 'express';
import cors from 'cors'; 
import publique from "./routes/public.js";
import admin from "./routes/admin.js";
import user from "./routes/user.js";
import auth from "./routes/auth.js";

const app = express();

app.use(express.json());
app.use(cors());

app.use('/api', publique);
app.use('/api', admin);
app.use('/api', user);
app.use('/api', auth);

app.use((req, res) => {
  res.status(404).json({ erreurs: ['Ressource introuvable.'] });
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ erreurs: ["Le corps de la requête n'est pas du JSON valide."] });
  }
  console.error(err);
  res.status(500).json({ erreurs: ['Erreur interne du serveur.'] });
});

export default app;
