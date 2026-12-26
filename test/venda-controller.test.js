import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Venda from '../src/models/Venda.js';
import AssentoVendido from '../src/models/AssentoVendido.js';
import VendaController from '../src/controller/VendaController.js';

function mockMethod(t, target, method, implementation) {
    const original = target[method];
    target[method] = implementation;
    t.after(() => {
        target[method] = original;
    });
}

function createResponse() {
    return {
        statusCode: 200,
        body: undefined,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };
}

test('sale deletion and seat release use the same transaction', async (t) => {
    const saleId = '64c8b6f5a3d4e13b8a000001';
    const sale = {
        sessao: '84c8b6f5a3d4e13b8c000001',
        assentos: [2, 3]
    };
    let saleDeleteOptions;
    let seatDeleteOptions;

    mockMethod(t, Venda, 'findByIdAndDelete', async (id, options) => {
        assert.equal(id, saleId);
        saleDeleteOptions = options;
        return sale;
    });
    mockMethod(t, AssentoVendido, 'deleteMany', async (filter, options) => {
        assert.deepEqual(filter, {
            sessao: sale.sessao,
            assento: { $in: sale.assentos }
        });
        seatDeleteOptions = options;
    });

    const response = createResponse();
    const transactionSession = {
        withTransaction: async (operation) => operation(),
        endSession: async () => {}
    };
    mockMethod(t, mongoose, 'startSession', async () => transactionSession);

    await VendaController.destroy({ params: { id: saleId } }, response);

    assert.deepEqual(saleDeleteOptions, { session: transactionSession });
    assert.deepEqual(seatDeleteOptions, { session: transactionSession });
    assert.deepEqual(response.body, { ok: true });
});

test('sale deletion does not report success when seat release fails', async (t) => {
    const saleId = '64c8b6f5a3d4e13b8a000001';
    const transactionError = new Error('Falha ao liberar assentos');
    let rolledBack = false;

    const transactionSession = {
        withTransaction: async (operation) => {
            try {
                await operation();
            } catch (error) {
                rolledBack = true;
                throw error;
            }
        },
        endSession: async () => {}
    };

    mockMethod(t, mongoose, 'startSession', async () => transactionSession);
    mockMethod(t, Venda, 'findByIdAndDelete', async () => ({
        sessao: '84c8b6f5a3d4e13b8c000001',
        assentos: [2, 3]
    }));
    mockMethod(t, AssentoVendido, 'deleteMany', async () => {
        throw transactionError;
    });

    const response = createResponse();
    await VendaController.destroy({ params: { id: saleId } }, response);

    assert.equal(rolledBack, true);
    assert.equal(response.statusCode, 500);
    assert.equal(response.body.error, transactionError.message);
});
