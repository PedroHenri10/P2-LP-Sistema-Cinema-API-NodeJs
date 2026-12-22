import mongoose from 'mongoose';

const AssentoVendidoSchema = new mongoose.Schema({
    sessao: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Sessao',
        required: true
    },
    assento: {
        type: Number,
        required: true
    }
}, { collection: 'assentos_vendidos' });

AssentoVendidoSchema.index({ sessao: 1, assento: 1 }, { unique: true });

export default mongoose.model('AssentoVendido', AssentoVendidoSchema);
