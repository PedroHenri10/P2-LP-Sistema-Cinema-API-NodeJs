import 'dotenv/config'; 
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
 
import filmesRoutes from './src/routes/filmesRoutes.js';
import salasRoutes from './src/routes/salasRoutes.js';
import sessoesRoutes from './src/routes/sessoesRoutes.js';
import vendasRoutes from './src/routes/vendasRoutes.js';
import Venda from './src/models/Venda.js';
import AssentoVendido from './src/models/AssentoVendido.js';
 
const app = express();
 
app.use(cors({
    origin: process.env.CORS_ORIGIN || '*'
}));
app.use(express.json({ limit: '100kb' }));
 
const mongoUri = process.env.MONGO_URI;
 
app.use('/filmes', filmesRoutes);
app.use('/salas', salasRoutes);
app.use('/sessoes', sessoesRoutes);
app.use('/vendas', vendasRoutes);
 
app.get('/', (req, res) => {
    res.json({ msg: 'API Cinema Rodando!' });
});
 
const PORT = process.env.PORT || 3000;

mongoose.connect(mongoUri)
    .then(() => {
        return Venda.find({}, { sessao: 1, assentos: 1 }).lean();
    })
    .then(async (vendas) => {
        const reservas = vendas.flatMap(venda =>
            venda.assentos.map(assento => ({
                updateOne: {
                    filter: { sessao: venda.sessao, assento },
                    update: { $setOnInsert: { sessao: venda.sessao, assento } },
                    upsert: true
                }
            }))
        );
        if (reservas.length > 0) await AssentoVendido.bulkWrite(reservas, { ordered: false });
        console.log('Conectado ao MongoDB com sucesso!');
        app.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));
    })
    .catch((err) => {
        console.error('Erro na conexão com o Banco:', err);
        process.exitCode = 1;
    });