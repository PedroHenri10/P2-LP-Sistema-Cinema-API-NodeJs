import mongoose from 'mongoose';
import Venda from '../models/Venda.js';
import Sessao from '../models/Sessao.js'; 
import AssentoVendido from '../models/AssentoVendido.js';
 
export default {
    async search(req, res) {
        try {
            const busca = req.query.busca?.trim();
            const filtro = {};
            if (busca) {
                const textoSeguro = busca.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                filtro.$or = [{ comprador: { $regex: textoSeguro, $options: 'i' } }];
                if (mongoose.isValidObjectId(busca)) filtro.$or.push({ _id: busca });
            }

            const vendas = await Venda.find(filtro).populate({path: 'sessao',
                populate: {path: 'filme sala'}
        });
            res.json(vendas);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    },
 
    async store(req, res) {
        try {
            const { sessao, assentos } = req.body;
            if (!mongoose.isValidObjectId(sessao)) {
                return res.status(400).json({ error: 'Sessão inválida' });
            }
            if (!Array.isArray(assentos) || assentos.length === 0) {
                return res.status(400).json({ error: 'Informe ao menos um assento' });
            }
            if (new Set(assentos).size !== assentos.length) {
                return res.status(400).json({ error: 'Assentos repetidos' });
            }

            const sessaoAtual = await Sessao.findById(sessao).populate('sala');
            if (!sessaoAtual) {
                return res.status(404).json({ error: 'Sessão não encontrada' });
            }
            if (!sessaoAtual.sala) {
                return res.status(409).json({ error: 'A sala da sessão não está disponível' });
            }
            const inicioSessao = new Date(`${sessaoAtual.data}T${sessaoAtual.horario}`);
            if (Number.isNaN(inicioSessao.getTime())) {
                return res.status(400).json({ error: 'Data ou horário da sessão inválido' });
            }
            if (inicioSessao < new Date()) {
                return res.status(400).json({ error: 'Não é possível vender uma sessão passada' });
            }
            if (assentos.some(assento =>
                !Number.isInteger(assento) ||
                assento < 1 ||
                assento > sessaoAtual.sala.capacidade
            )) {
                return res.status(400).json({ error: 'Assento fora da capacidade da sala' });
            }
            
            const session = await mongoose.startSession();
            try {
                let novaVenda;
                await session.withTransaction(async () => {
                    await AssentoVendido.insertMany(
                        assentos.map(assento => ({ sessao, assento })),
                        { session, ordered: true }
                    );
                    [novaVenda] = await Venda.create([{
                        ...req.body,
                        assentos,
                        valorTotal: Number(sessaoAtual.preco) * assentos.length
                    }], { session });
                });
                res.status(201).json(novaVenda);
            } catch (err) {
                if (err?.code === 11000) {
                    return res.status(409).json({ error: 'Assento já ocupado' });
                }
                throw err;
            } finally {
                await session.endSession();
            }
        } catch (err) {
            res.status(400).json({ error: err.message });
        }
    },
 
    async show(req, res) {
        try {
if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({ error: 'ID inválido' });
            }
const venda = await Venda.findById(req.params.id)
                .populate({
                    path: 'sessao',
                    populate: { path: 'filme sala' }
                });
            if (!venda) {
                return res.status(404).json({ error: 'Venda não encontrada' });
            }
            res.json(venda);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    },
 
    async destroy(req, res) {
        try {
if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({ error: 'ID inválido' });
            }
            const session = await mongoose.startSession();
            let venda;
            try {
                await session.withTransaction(async () => {
                    venda = await Venda.findByIdAndDelete(req.params.id, { session });
                    if (!venda) return;

                    await AssentoVendido.deleteMany({
                        sessao: venda.sessao,
                        assento: { $in: venda.assentos }
                    }, { session });
                });
            } finally {
                await session.endSession();
            }

            if (!venda) return res.status(404).json({ error: 'Venda não encontrada' });
            res.json({ ok: true });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    },
 
    async listOcupados(req, res) {
        try {
            const { sessaoId } = req.params;
            if (!mongoose.isValidObjectId(sessaoId)) {
                return res.status(400).json({ error: 'sessaoId inválido' });
            }
            const reservas = await AssentoVendido.find({ sessao: sessaoId }).select('assento -_id');
            const ocupados = reservas.map(reserva => reserva.assento);
            res.json(ocupados);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    }
};