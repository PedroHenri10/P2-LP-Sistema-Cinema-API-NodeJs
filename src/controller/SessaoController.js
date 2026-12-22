import mongoose from 'mongoose';
import Sessao from '../models/Sessao.js';
import Venda from '../models/Venda.js';
 
export default {
    async search(req, res) {
        try {
            const { filmeId, salaId, data } = req.query;
            const filtro = {};
            if (filmeId) {
                if (!mongoose.isValidObjectId(filmeId)) {
                    return res.status(400).json({ error: 'filmeId inválido' });
                }
                filtro.filme = filmeId;
            }
            if (salaId) {
                if (!mongoose.isValidObjectId(salaId)) {
                    return res.status(400).json({ error: 'salaId inválido' });
                }
                filtro.sala = salaId;
            }
            if (data) filtro.data = data;
 
            const sessoes = await Sessao.find(filtro)
                .populate('filme')
                .populate('sala');
            res.json(sessoes);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    },
 
    async store(req, res) {
        try {
            const sessao = await Sessao.create(req.body);
            res.status(201).json(sessao);
        } catch (err) {
            res.status(400).json({ error: err.message });
        }
    },
 
    async update(req, res) {
        try {
if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({ error: 'ID inválido' });
            }
const sessao = await Sessao.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
);
            if (!sessao) return res.status(404).json({ error: 'Sessão não encontrada' });
            res.json(sessao);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    },
 
    async destroy(req, res) { 
        try {
if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({ error: 'ID inválido' });
            }
            const vendas = await Venda.exists({ sessao: req.params.id });
            if (vendas) {
                return res.status(409).json({
                    error: 'Não é possível excluir uma sessão com vendas'
                });
            }

            const sessao = await Sessao.findByIdAndDelete(req.params.id);
            if (!sessao) return res.status(404).json({ error: 'Sessão não encontrada' });

            res.json({ ok: true });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    }
};